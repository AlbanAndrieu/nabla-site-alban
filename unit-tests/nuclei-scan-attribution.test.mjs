import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const workflow = readFileSync(
	new URL("../.github/workflows/nuclei-public.yml", import.meta.url),
	"utf8",
);

test("Alban Nuclei HTTP probes identify the same GitHub run as the WAF preflight", () => {
	const marker = "X-Nabla-Scan: nabla-site-alban/nuclei/${GITHUB_RUN_ID}";
	const agent =
		"User-Agent: Nabla-Security-Scan/1.0 (nabla-site-alban; nuclei)";
	assert.equal(workflow.split(marker).length - 1, 2);
	assert.equal(workflow.split(agent).length - 1, 2);
	assert.match(
		workflow,
		/--header "X-Nabla-Scan: nabla-site-alban\/nuclei\/\$\{GITHUB_RUN_ID\}"/,
	);
	assert.match(
		workflow,
		/-H "X-Nabla-Scan: nabla-site-alban\/nuclei\/\$\{GITHUB_RUN_ID\}"/,
	);
	assert.match(workflow, /-rl 3 -c 1 -timeout 5 -retries 0/);
	assert.match(workflow, /-ni/);
	assert.doesNotMatch(
		workflow,
		/echo [^\n]*\$\{?VERCEL_AUTOMATION_BYPASS_SECRET/,
	);
});
