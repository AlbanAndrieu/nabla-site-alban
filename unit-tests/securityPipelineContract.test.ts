import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (path: string) =>
	readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("quality gate checks production health before build and runs diff-scoped SAST", async () => {
	const [ci, baseline, baselineClassification] = await Promise.all([
		read(".github/workflows/ci.yml"),
		read("scripts/verify-master-baseline.sh"),
		read("scripts/lib/baseline-classification.sh"),
	]);

	const checkout = ci.indexOf("- name: Checkout");
	const productionGate = ci.indexOf(
		"- name: Verify current production baseline before PR build",
	);
	const liveProductionSmoke = ci.indexOf(
		"- name: Revalidate canonical production smoke before PR build",
	);
	const semgrep = ci.indexOf("- name: Run Semgrep SAST on changed source");
	const semgrepEnforcement = ci.indexOf("- name: Enforce Semgrep SAST");
	const install = ci.indexOf("- name: Install dependencies");
	const restoreNextCache = ci.indexOf("- name: Restore Next.js build cache");
	const build = ci.indexOf("- name: Build Next.js production bundle");
	const saveNextCache = ci.indexOf("- name: Save Next.js build cache");

	assert.ok(checkout >= 0 && checkout < productionGate);
	assert.ok(productionGate > checkout && productionGate < liveProductionSmoke);
	assert.ok(semgrep > liveProductionSmoke && semgrep < install);
	assert.ok(semgrepEnforcement > semgrep && semgrepEnforcement < install);
	assert.ok(install < restoreNextCache && restoreNextCache < build);
	assert.ok(saveNextCache > build);

	assert.match(ci, /statuses:\s*read/);
	assert.match(ci, /bash scripts\/verify-master-baseline\.sh/);
	assert.match(ci, /QUALITY_BASELINE_RELEASE_HOPS:\s*"3"/);
	assert.match(ci, /QUALITY_BASELINE_MAINTENANCE_HOPS:\s*"5"/);
	assert.match(
		ci,
		/steps\.verified-production-baseline\.outputs\.baseline_sha/,
	);
	assert.match(baseline, /Production Post-deploy Smoke/);
	assert.match(baseline, /Production DAST/);
	assert.match(
		baseline,
		/source "\$\{SCRIPT_DIR\}\/lib\/baseline-classification\.sh"/,
	);
	assert.match(baseline, /maintenance_only_hop/);
	assert.match(baselineClassification, /--diff-filter=ACMRD/);
	assert.match(baselineClassification, /semantic-release metadata hop/);
	assert.doesNotMatch(
		ci,
		/Bootstrap production DAST before first DAST-enabled merge/,
	);
	assert.doesNotMatch(
		ci,
		/steps\.production-baseline\.outputs\.bootstrap-dast/,
	);
	assert.match(
		ci,
		/semgrep\/semgrep@sha256:2e45517a85e13a9cca14a2a00df6bb48affd66b8ebfae1b0991cd57578362fb0/,
	);
	assert.match(ci, /--config p\/ci/);
	assert.match(ci, /--metrics=off/);
	assert.match(ci, /--sarif/);
	assert.match(ci, /--output \/src\/semgrep\.sarif/);
	assert.match(
		ci,
		/github\/codeql-action\/upload-sarif@536ab0cf61cdc964bbc218ac93b5274e7c297b2c # v4/,
	);
	assert.match(ci, /category:\s*"semgrep-pr"/);
	assert.match(ci, /name:\s*semgrep-sast-report/);
	assert.match(ci, /Clean Semgrep SAST workspace/);
	assert.match(ci, /run: rm -f semgrep\.sarif/);
	assert.match(ci, /security-events:\s*write/);
	assert.match(ci, /steps\.semgrep-sast\.outcome != 'success'/);
	assert.match(ci, /git diff --name-only --diff-filter=ACMR/);
	assert.match(ci, /\.github\/workflows\/\.\*\\\.ya\?ml/);
	assert.match(
		ci,
		/git show "\$\{PRODUCTION_SHA\}:scripts\/post-deploy-smoke\.mjs"/,
	);
	assert.match(ci, /baseline_status="\$\{PIPESTATUS\[0\]\}"/);
	assert.match(
		ci,
		/Production post-deploy smoke failed: Error: \/api\/homelab-status returned HTTP 503/,
	);
	assert.ok(ci.includes("PASS /api/deployment ${PRODUCTION_SHA}"));
	assert.ok(ci.includes("PASS page /fr/contact"));
	assert.ok(ci.includes("PASS sitemap.xml"));
	assert.ok(ci.includes("PASS robots.txt"));
	assert.match(
		ci,
		/git diff --quiet "\$PRODUCTION_SHA" "\$HEAD_SHA" -- scripts\/post-deploy-smoke\.mjs/,
	);
	assert.match(ci, /Candidate smoke checkout does not match the exact PR HEAD/);
	assert.match(
		ci,
		/Candidate smoke must require the private 404 homelab contract/,
	);
	assert.doesNotMatch(
		ci,
		/DEPLOYED_SHA="\$PRODUCTION_SHA" node "\$candidate_smoke"/,
	);
	assert.match(
		ci,
		/candidate private 404 requires Preview and post-deploy validation/,
	);
	assert.doesNotMatch(
		ci,
		/continue-on-error:\s*true[\s\S]{0,300}Revalidate canonical production smoke before PR build/,
	);
	assert.match(ci, /path: \.next\/cache/);
	assert.match(ci, /steps\.next-cache\.outputs\.cache-hit != 'true'/);
});

test("Preview and production DAST share a reviewed passive ZAP policy", async () => {
	const [playwright, zapPreview, production, rules, smoke, checkpoint] =
		await Promise.all([
			read(".github/workflows/playwright.yml"),
			read(".github/workflows/zap-preview.yml"),
			read(".github/workflows/master-dast.yml"),
			read(".zap/rules.tsv"),
			read(".github/workflows/master-smoke.yml"),
			read(".github/workflows/vercel-preview.yml"),
		]);

	for (const workflow of [zapPreview, production]) {
		assert.doesNotMatch(workflow, /uses:\s*zaproxy\/action-baseline/);
		assert.match(workflow, /ghcr\.io\/zaproxy\/zaproxy:2\.17\.1/);
		assert.match(workflow, /zap-baseline\.py --autooff -t/);
		assert.match(workflow, /-c rules\.tsv/);
		assert.match(workflow, /-J report_json\.json/);
		assert.match(workflow, /--env ZAP_AUTH_HEADER/);
		assert.match(workflow, /console\.log" 2>&1/);
		// The image's native unprivileged zap account keeps a valid home;
		// group-scoped runner access avoids world-readable raw scan evidence.
		assert.match(workflow, /--user 1000:1000/);
		assert.match(workflow, /--group-add "\$\(id -g\)"/);
		assert.match(workflow, /chmod 2770 "\$scan_dir"/);
		assert.doesNotMatch(workflow, /JAVA_TOOL_OPTIONS=-Duser\.home/);
	}
	assert.doesNotMatch(zapPreview, /actions\/upload-artifact/);
	assert.match(production, /minimize-zap-report\.mjs/);
	assert.match(production, /retention-days:\s*7/);

	assert.doesNotMatch(playwright, /zaproxy\/action-baseline/);
	assert.match(playwright, /context 'Playwright Preview E2E'/);
	assert.match(playwright, /id-token:\s*write/);
	assert.match(playwright, /x-vercel-protection-bypass/);
	assert.match(playwright, /x-vercel-trusted-oidc-idp-token/);

	assert.match(zapPreview, /ZAP_AUTH_HEADER=/);
	assert.match(zapPreview, /ZAP_AUTH_HEADER_VALUE=/);
	assert.match(zapPreview, /ZAP_AUTH_HEADER_SITE=/);
	assert.match(zapPreview, /Clean ZAP Preview workspace/);
	assert.doesNotMatch(zapPreview, /zap-preview-report/);
	assert.match(zapPreview, /OWASP ZAP Preview/);
	assert.match(zapPreview, /report_json\.json/);
	assert.match(zapPreview, /context 'OWASP ZAP Preview'/);

	assert.match(production, /https:\/\/www\.albanandrieu\.com/);
	assert.match(production, /schedule:/);
	assert.match(production, /workflow_dispatch:/);
	assert.doesNotMatch(production, /vercel\.deployment\.success/);
	assert.match(production, /-I -T 5 -m 2 -a -s/);
	assert.match(production, /github\.ref == 'refs\/heads\/master'/);
	assert.match(production, /Production DAST/);
	assert.match(production, /ZAP_AUTH_HEADER:\s*x-vercel-protection-bypass/);
	assert.match(production, /ZAP_AUTH_HEADER_VALUE/);
	assert.match(production, /ZAP_AUTH_HEADER_SITE:\s*www\.albanandrieu\.com/);
	// Préflight partagé (H13) : la sortie est un code constant, jamais les en-têtes.
	assert.match(
		production,
		/http-scan-preflight\.mjs "\$status" "\$response_headers" exact200/,
	);
	assert.match(production, /ZAP_WAF_PREFLIGHT_BLOCK: incomplete coverage/);
	assert.match(production, /ZAP_PREFLIGHT_REJECTED/);
	assert.doesNotMatch(production, /HTTP \$status, x-vercel-mitigated/);
	assert.match(production, /Clean ZAP production workspace/);
	assert.match(production, /zap-production-report/);
	assert.match(smoke, /Production Post-deploy Smoke/);

	for (const rule of ["10020", "10021", "10033", "10035"]) {
		assert.match(rules, new RegExp(`^${rule}\\tFAIL\\t`, "m"));
	}
	assert.match(rules, /^10038\tWARN\t/m);
	assert.match(checkpoint, /filename\.startsWith\('\.github\/'\)/);
	assert.match(checkpoint, /workflow_dispatch:/);
	assert.doesNotMatch(checkpoint, /workflow_run:/);
	assert.match(checkpoint, /CI \(Quality and Security\)/);
	assert.match(checkpoint, /qualityRun\.conclusion !== 'success'/);
	assert.match(checkpoint, /publish-vercel-preview-checkpoint\.sh/);
	assert.doesNotMatch(checkpoint, /github\.rest\.git\.(?:createRef|updateRef)/);

	const securityWorkflows = [
		ciWorkflowPinContract(await read(".github/workflows/ci.yml")),
		ciWorkflowPinContract(playwright),
		ciWorkflowPinContract(zapPreview),
		ciWorkflowPinContract(smoke),
		ciWorkflowPinContract(production),
		ciWorkflowPinContract(checkpoint),
	];
	assert.equal(securityWorkflows.length, 6);
});

function ciWorkflowPinContract(workflow: string) {
	assert.doesNotMatch(
		workflow,
		/^\s*uses:\s+[^\s#]+@v\d+(?:\.\d+\.\d+)?\s*$/m,
		"security workflows must not use mutable action version tags",
	);
	assert.match(
		workflow,
		/^\s*uses:\s+[^\s#]+@[0-9a-f]{40}\s+#\s+v/m,
		"security workflows must pin actions to immutable commit SHAs",
	);
	return true;
}
