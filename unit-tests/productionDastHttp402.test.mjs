import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const workflow = readFileSync(
	new URL("../.github/workflows/master-dast.yml", import.meta.url),
	"utf8",
);

test("Vercel 402 blocks DAST before ZAP and keeps the security gate failed", () => {
	assert.match(workflow, /if \[\[ "\$status" == "402" \]\]; then/);
	assert.match(workflow, /DAST_BLOCKER=vercel-http-402/);
	assert.match(workflow, /VERCEL_DAST_HTTP_402/);
	assert.match(
		workflow,
		/if \[\[ "\$DAST_BLOCKER" == "vercel-http-402" \]\]; then\s+STATE=failure/,
	);
	assert.match(
		workflow,
		/DESCRIPTION='Production DAST blocked: Vercel HTTP 402'/,
	);
	assert.match(workflow, /echo "::error::VERCEL_DAST_HTTP_402/);
	assert.match(workflow, /exit 1/);
	assert.match(workflow, /zap-baseline\.py/);
});

test("Production ZAP shares the bounded HTTP and SARIF evidence gates", () => {
	const preflight = workflow.split("Verify production DAST")[1];
	assert.match(preflight, /curl --disable --silent --connect-timeout 7/);
	assert.match(preflight, /--max-time 25/);
	assert.match(preflight, /--max-redirs 0 --proto '=https' --retry 0/);
	assert.match(preflight, /ZAP_PREFLIGHT_POLICY_MISSING/);
	assert.match(preflight, /ZAP_PREFLIGHT_REJECTED/);
	assert.match(
		preflight,
		/node scripts\/security\/http-scan-preflight\.mjs "\$status" "\$response_headers" exact200/,
	);
	assert.match(
		preflight,
		/X-Nabla-Scan: nabla-site-alban\/zap\/\$\{GITHUB_RUN_ID\}/,
	);
	assert.match(
		workflow,
		/node scripts\/security\/sarif-scan-evidence\.mjs zap-production-safe\/report\.sarif/,
	);
});
