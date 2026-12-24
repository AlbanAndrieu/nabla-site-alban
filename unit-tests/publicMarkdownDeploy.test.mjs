import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const path = (file) => fileURLToPath(new URL("../" + file, import.meta.url));
const read = (file) => readFileSync(path(file), "utf8");

// Le Markdown de public/ est servi tel quel : le modifier, ou le déplacer vers
// docs/, change le site et ne doit jamais passer pour de la maintenance.
for (const [name, change] of [
	[
		"modifié",
		(root) => writeFileSync(join(root, "public/page.md"), "nouveau\n"),
	],
	[
		"déplacé vers docs/",
		(root) =>
			execFileSync("git", ["mv", "public/page.md", "docs/page.md"], {
				cwd: root,
			}),
	],
]) {
	test(`un Markdown public ${name} déclenche Preview et déploiement`, (t) => {
		const root = mkdtempSync(join(tmpdir(), "site-public-md-"));
		t.after(() => rmSync(root, { recursive: true, force: true }));
		const git = (...args) =>
			execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
		git("init", "-q", "-b", "feature");
		git("config", "user.name", "Agent Test");
		git("config", "user.email", "agent@example.test");
		mkdirSync(join(root, "public"));
		mkdirSync(join(root, "docs"));
		writeFileSync(join(root, "public/page.md"), "contenu servi en ligne\n");
		writeFileSync(join(root, "docs/note.md"), "note\n");
		git("add", ".");
		git("commit", "-qm", "base");
		const base = git("rev-parse", "HEAD");
		change(root);
		git("add", ".");
		git("commit", "-qm", "change");

		const scope = spawnSync(
			"bash",
			[path("scripts/ci-scope.sh"), base, "HEAD"],
			{
				cwd: root,
				encoding: "utf8",
				env: { ...process.env, GITHUB_OUTPUT: "" },
			},
		);
		assert.match(scope.stdout, /^maintenance_only=false$/m);
		assert.match(scope.stdout, /^preview_required=true$/m);

		const ignore = spawnSync("bash", [path("scripts/vercel-ignore-build.sh")], {
			cwd: root,
			encoding: "utf8",
			env: {
				...process.env,
				VERCEL_GIT_PREVIOUS_SHA: base,
				VERCEL_GIT_COMMIT_REF: "master",
			},
		});
		assert.equal(ignore.status, 1, ignore.stdout + ignore.stderr);

		const hop = spawnSync(
			"bash",
			[
				"-c",
				'source "$1"; maintenance_only_hop "$2" HEAD',
				"_",
				path("scripts/lib/baseline-classification.sh"),
				base,
			],
			{ cwd: root, encoding: "utf8" },
		);
		assert.equal(hop.status, 1);
		assert.match(hop.stderr, /PROD_BASE_MAINTENANCE_SCOPE/);
	});
}

test("le Preview à la demande suit la même règle, renommages compris", () => {
	const workflow = read(".github/workflows/vercel-preview.yml");
	assert.ok(
		workflow.includes(
			"(filename.endsWith('.md') && !/^(public|app)\\//.test(filename))",
		),
	);
	assert.match(workflow, /file\.status === 'renamed'/);
	assert.match(workflow, /file\.previous_filename/);
});

test("la publication du Preview ne laisse pas le jeton dans le dépôt cloné", () => {
	for (const file of ["ci.yml", "vercel-preview.yml"]) {
		const workflow = read(".github/workflows/" + file);
		assert.doesNotMatch(workflow, /zizmor: ignore\[artipacked\]/);
		const checkouts = workflow.match(/uses: actions\/checkout@/g) ?? [];
		const cleaned = workflow.match(/persist-credentials: false/g) ?? [];
		assert.equal(cleaned.length, checkouts.length, file);
		assert.match(
			workflow,
			/gh auth setup-git\n\s+bash scripts\/publish-vercel-preview-checkpoint\.sh \\\n\s+"\$\{CHECKPOINT_BRANCH\}" "\$\{PR_BASE_SHA\}"/,
		);
	}
});
