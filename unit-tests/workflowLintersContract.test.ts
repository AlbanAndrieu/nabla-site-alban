import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";

const read = (path: string) =>
	readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("pre-commit runs pinned actionlint and offline zizmor on GitHub Actions files", async () => {
	const config = await read(".pre-commit-config.yaml");

	assert.match(
		config,
		/repo: https:\/\/github\.com\/rhysd\/actionlint\n\s+rev: v\d+\.\d+\.\d+\n\s+hooks:\n\s+-\s+id: actionlint\n/,
	);
	assert.match(
		config,
		/repo: https:\/\/github\.com\/zizmorcore\/zizmor-pre-commit\n\s+rev: v\d+\.\d+\.\d+\n\s+hooks:\n\s+-\s+id: zizmor\n/,
	);
	assert.match(config, /id: zizmor[\s\S]*?args: \["--offline"\]/);
	assert.match(config, /id: zizmor[\s\S]*?files: \^\\\.github\/\(workflows/);
});

test("CI audits every workflow with actionlint and zizmor and fails closed", async () => {
	const ci = await read(".github/workflows/ci.yml");

	assert.match(ci, /pre-commit run actionlint --all-files/);
	assert.match(ci, /pre-commit run zizmor --all-files/);
	assert.match(ci, /id: workflow-audit/);
	assert.match(
		ci,
		/if: steps\.workflow-audit\.outcome != 'success'\n\s+run: exit 1/,
	);
	// The audit runs before the cache save so its hook environments are cached.
	assert.ok(
		ci.indexOf("id: workflow-audit") <
			ci.indexOf("name: Save pre-commit environments"),
	);
});

test("intentional zizmor exceptions carry an adjacent justification", async () => {
	for (const workflow of [
		"ci-policy.yml",
		"post-merge-quality-remediation.yml",
		"release.yml",
		"ci.yml",
		"vercel-preview.yml",
	]) {
		const source = await read(`.github/workflows/${workflow}`);
		const lines = source.split("\n");
		const ignores = lines.flatMap((line, index) =>
			/# zizmor: ignore\[/.test(line) ? [index] : [],
		);
		assert.ok(ignores.length > 0, `${workflow} lost its reviewed exception`);
		for (const index of ignores) {
			assert.match(
				lines[index - 1] ?? "",
				/^\s*# \S/,
				`${workflow}:${index + 1} zizmor ignore needs a justification comment`,
			);
		}
	}
});

test("read-only MegaLinter needs no zizmor exception", async () => {
	// Its former artipacked exception covered persisted push credentials.
	const source = await read(".github/workflows/mega-linter.yml");
	assert.match(source, /persist-credentials: false/);
	assert.doesNotMatch(source, /# zizmor: ignore\[/);
});

// Sans délai propre, un job bloqué consomme jusqu'à 6 h de minutes GitHub.
test("every workflow job sets its own timeout", async () => {
	const directory = new URL("../.github/workflows/", import.meta.url);
	for (const name of (await readdir(directory)).filter((file) =>
		/\.ya?ml$/.test(file),
	)) {
		const source = await readFile(new URL(name, directory), "utf8");
		const jobs = (source.split(/^jobs:\n/m)[1] ?? "")
			.split(/^ {2}(?=[\w-]+:\s*$)/m)
			.slice(1);
		assert.ok(jobs.length > 0, `${name} has no readable job`);
		for (const job of jobs) {
			if (/^ {4}uses:/m.test(job)) continue;
			assert.match(
				job,
				/^ {4}timeout-minutes: \d+$/m,
				`${name}: ${job.split(":")[0]} has no timeout`,
			);
		}
	}
});
