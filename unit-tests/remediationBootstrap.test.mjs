import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const workflow = readFileSync(
	new URL(
		"../.github/workflows/post-merge-quality-remediation.yml",
		import.meta.url,
	),
	"utf8",
);

test("remediation installs lockfile tools before auto-fix in read-only job", () => {
	const prepare = workflow.split("\n  publish:\n")[0];
	const setup = prepare.indexOf(
		"Install locked JavaScript dependencies before remediation",
	);
	const fix = prepare.indexOf("bash scripts/agent-quality-gate.sh --fix");
	assert.ok(setup >= 0 && fix > setup);
	assert.match(prepare, /npm ci --no-audit --no-fund/);
	assert.match(prepare, /test -x \.\/node_modules\/\.bin\/eslint/);
	assert.match(prepare, /test -x \.\/node_modules\/\.bin\/stylelint/);
	assert.doesNotMatch(
		prepare,
		/\bnpx\b|(?:contents|actions|issues|pull-requests): write/,
	);
	assert.match(workflow, /permissions:\n {2}contents: read/);
});
