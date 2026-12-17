import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const workflow = readFileSync(
	new URL("../.github/workflows/nuclei-public.yml", import.meta.url),
	"utf8",
);

test("Nuclei requires a real scanner report before conversion and upload", () => {
	assert.match(workflow, /timeout --signal=TERM --kill-after=15s 4800s/);
	assert.match(workflow, /NUCLEI_COVERAGE_UNVERIFIED/);
	assert.match(workflow, /NUCLEI_REPORT_MISSING/);
	assert.match(
		workflow,
		/test -f "\$scan_dir\/nuclei\.raw\.jsonl" && test ! -L/,
	);
	assert.doesNotMatch(workflow, /:\s*>[^\n]*nuclei\.raw\.jsonl/);
	assert.match(
		workflow,
		/steps\.nuclei\.outcome == 'success' && steps\.cleanup\.outcome == 'success'/,
	);
	assert.match(workflow, /-rl 3 -c 1 -timeout 5 -retries 0/);
});
