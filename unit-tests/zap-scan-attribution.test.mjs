import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const root = new URL("../", import.meta.url);
const read = (file) => readFileSync(new URL(file, root), "utf8");

test("Production and Preview ZAP pass the exact run to a fail-closed Replacer hook", () => {
	const hook = read("scripts/security/zap-rate-limit-hook.py");
	assert.match(hook, /zap\.network\.add_rate_limit_rule/);
	assert.match(hook, /requestspersecond=MAX_RPS/);
	assert.match(hook, /zap\.replacer\.add_rule/);
	assert.match(hook, /ZAP_SCAN_ID_REQUIRED/);
	assert.match(hook, /ZAP_SCAN_MARKER_NOT_ENABLED/);
	for (const name of ["master-dast.yml", "zap-preview.yml"]) {
		const source = read(".github/workflows/" + name);
		assert.ok(
			source.includes(
				'--env GITHUB_REPOSITORY --env ZAP_SCAN_RUN_ID="${GITHUB_RUN_ID}"',
			),
		);
		assert.match(source, /--hook=\/zap\/wrk\/rate-limit-hook\.py/);
		assert.match(source, /ZAP_WAF_RATE_LIMIT_OR_CHALLENGE/);
	}
});
