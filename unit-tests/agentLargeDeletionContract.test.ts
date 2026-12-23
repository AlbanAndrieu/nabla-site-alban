import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const execute = promisify(execFile);
const project = fileURLToPath(new URL("../", import.meta.url));
const retirement = "c3af22f59c3a5443e8e9630821e92ae959a48d42";
const wireframe = "public/wireframe.css";

test("reviewed privacy and module splits keep large deletion exceptions path-scoped", async () => {
	const [gate, ci] = await Promise.all([
		readFile(
			new URL("../scripts/lib/agent-quality-guards.sh", import.meta.url),
			"utf8",
		),
		readFile(new URL("../.github/workflows/ci.yml", import.meta.url), "utf8"),
	]);
	assert.match(gate, /Reviewed module splits/);
	assert.match(gate, /scripts\/verify-master-baseline\.sh/);
	assert.match(gate, /lib\/homelabObservability\.ts/);
	assert.match(gate, /lib\/homelabHealthBase\.ts/);
	for (const path of [
		"public/freenas.html",
		"public/locales/fr/freenas.html",
	]) {
		assert.ok(gate.includes(path), `missing reviewed P0 exception: ${path}`);
	}
	assert.match(
		gate,
		/security\/yubikey\/content\.ts\)\s*if grep -Fq 'from "\.\/content\.fr"'/,
		"YubiKey locale split exception must stay conditional",
	);
	assert.match(gate, /QUALITY_ALLOW_LARGE_DELETION:-0/);
	assert.doesNotMatch(ci, /QUALITY_ALLOW_LARGE_DELETION:\s*["']?1["']?/);
});

async function git(cwd: string, ...args: string[]) {
	const { stdout } = await execute("git", args, { cwd });
	return stdout.trim();
}

async function commit(cwd: string) {
	await git(cwd, "add", "-A");
	await git(cwd, "commit", "-qm", "test: deletion fixture");
	return git(cwd, "rev-parse", "HEAD");
}

async function guard(cwd: string, base: string) {
	return execute(
		"bash",
		[
			"-c",
			`source "$1/scripts/lib/agent-quality-support.sh"
source "$1/scripts/lib/agent-quality-guards.sh"
BASE_REF="$2"
unset QUALITY_ALLOW_LARGE_DELETION
mapfile -t CHANGED_FILES < <(collect_changed_files)
mapfile -t DELETED_FILES < <(collect_deleted_files)
check_large_deletions`,
			"guard-test",
			project,
			base,
		],
		{ cwd },
	);
}

async function rejectsDeletion(cwd: string, base: string, file: string) {
	await assert.rejects(guard(cwd, base), (error: unknown) => {
		const failure = error as { code: number; stderr: string };
		assert.equal(failure.code, 1);
		assert.ok(failure.stderr.includes(`QG_LARGE_DELETION: ${file}`));
		return true;
	});
}

test("only the exact wireframe retirement reviewed in PR #434 is acknowledged", async (t) => {
	const cwd = await mkdtemp(path.join(os.tmpdir(), "nabla-deletion-"));
	t.after(() => rm(cwd, { recursive: true, force: true }));
	// Use the reviewed Git objects, not a fabricated CSS blob or mocked Git.
	// Template vide : le dépôt jetable n'hérite pas des hooks d'un init.templatedir local.
	await git(
		project,
		"clone",
		"--shared",
		"--no-checkout",
		"--template=",
		project,
		cwd,
	);
	await git(cwd, "config", "user.name", "Deletion Test");
	await git(cwd, "config", "user.email", "test@example.invalid");
	await git(cwd, "checkout", "--detach", retirement);

	await t.test(
		"reviewed historical diff passes without a global override",
		async () => {
			const result = await guard(cwd, `${retirement}^`);
			assert.equal(result.stderr, "");
		},
	);

	await t.test(
		"an unrelated deletion still fails beside the reviewed one",
		async () => {
			await rm(path.join(cwd, "public/theme.css"));
			await rejectsDeletion(cwd, `${retirement}^`, "public/theme.css");
			await git(cwd, "restore", "public/theme.css");
		},
	);

	const original = await execute(
		"git",
		["show", `${retirement}^:${wireframe}`],
		{ cwd },
	);
	await writeFile(path.join(cwd, wireframe), original.stdout);
	const restoredBase = await commit(cwd);

	await t.test(
		"a later deletion of the identical blob is not preapproved",
		async () => {
			await rm(path.join(cwd, wireframe));
			await commit(cwd);
			await rejectsDeletion(cwd, restoredBase, wireframe);
			await rejectsDeletion(cwd, `${retirement}^`, wireframe);
		},
	);

	await t.test(
		"an unreviewed branch cannot reuse the historical approval",
		async () => {
			await git(cwd, "checkout", "--detach", `${retirement}^`);
			await rm(path.join(cwd, wireframe));
			await commit(cwd);
			await rejectsDeletion(cwd, `${retirement}^`, wireframe);
		},
	);

	await t.test("truncation at the same path remains blocked", async () => {
		await git(cwd, "checkout", "--detach", `${retirement}^`);
		await writeFile(path.join(cwd, wireframe), "body { color: black; }\n");
		await rejectsDeletion(cwd, `${retirement}^`, wireframe);
		await git(cwd, "restore", wireframe);
	});

	await t.test(
		"different content at the same path remains blocked",
		async () => {
			await writeFile(
				path.join(cwd, wireframe),
				`${original.stdout}\n/* not reviewed */\n`,
			);
			const changedBase = await commit(cwd);
			await assert.rejects(git(cwd, "merge", "--no-commit", retirement));
			await git(cwd, "rm", "-f", wireframe);
			await commit(cwd);
			assert.equal(
				await git(cwd, "merge-base", retirement, "HEAD"),
				retirement,
			);
			await rejectsDeletion(cwd, changedBase, wireframe);
		},
	);
});
