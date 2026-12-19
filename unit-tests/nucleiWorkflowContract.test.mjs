import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const workflow = readFileSync(
	new URL("../.github/workflows/nuclei-public.yml", import.meta.url),
	"utf8",
);
const documentation = readFileSync(
	new URL("../docs/nuclei-security-scan.md", import.meta.url),
	"utf8",
);

test("Nuclei production scan is scheduled or manually dispatched, never on push/PR", () => {
	const triggers = workflow.split(/^permissions:/m)[0];
	assert.match(triggers, /^ {2}workflow_dispatch:$/m);
	assert.match(triggers, /^ {2}schedule:$/m);
	assert.doesNotMatch(
		triggers,
		/^ {2}(?:push|pull_request|pull_request_target):$/m,
	);
	assert.match(workflow, /timeout-minutes: 90/);
	assert.match(workflow, /-rl 3 -c 1 -timeout 5 -retries 0/);
	assert.match(workflow, /-tags cve,misconfig,exposure/);
	assert.match(workflow, /-severity medium,high,critical/);
	assert.match(workflow, /-etags dos,fuzz,bruteforce,intrusive/);
	assert.match(workflow, /-pt http -ni/);
});

test("DefectDojo is never pushed to the internal LAN from public GitHub runners", () => {
	assert.doesNotMatch(workflow, /DEFECTDOJO_API_TOKEN|CF_ACCESS_CLIENT_SECRET/);
	assert.doesNotMatch(workflow, /reimport-scan|\/api\/v2\/findings/);
	assert.match(workflow, /read-only TrueNAS collector pulls approved master/);
	assert.match(workflow, /INCOMPLETE \/ NOT_RUN/);
	assert.match(workflow, /retention-days: 7/);
});

test("Documentation describes actual scan cadence and incomplete result semantics", () => {
	assert.match(documentation, /chaque lundi à 04:19 UTC/);
	assert.match(documentation, /INCOMPLETE \/ NOT_RUN/);
	assert.match(
		documentation,
		/aucun scan sur push|n'entraînent pas de scan sur push/,
	);
});

test("Nuclei template corpus is SHA-pinned, validated before production scanning", () => {
	assert.ok(workflow.includes("repository: projectdiscovery/nuclei-templates"));
	assert.ok(workflow.includes("ref: 573b82acea30711be3ecfbbb472ec8ad7734c895"));
	assert.ok(workflow.includes("NUCLEI_TEMPLATES_REVISION_MISMATCH"));
	assert.ok(workflow.includes("NUCLEI_TEMPLATES_UNAVAILABLE"));
	assert.ok(workflow.includes("count < 1000"));
	assert.ok(workflow.includes('-t "$NUCLEI_TEMPLATE_DIR"'));
	assert.ok(!workflow.includes(" -ut"));
	assert.ok(!workflow.includes("GITHUB_TOKEN:"));
	assert.match(workflow, /-rl 3 -c 1 -timeout 5 -retries 0/);
	// Plafond de charge production : 3 req/s et une concurrence, décision propriétaire du 17/12.
	assert.doesNotMatch(workflow, /-rl (?:[4-9]|\d{2,})|-c [2-9]/);
});

test("Nuclei goes through the Vercel bypass and stops on a challenge before scanning", () => {
	assert.match(workflow, /BASE_URL: "https:\/\/www\.albanandrieu\.com"/);
	assert.match(workflow, /-u "\$BASE_URL"/);
	assert.match(
		workflow,
		/-H "x-vercel-protection-bypass: \$VERCEL_AUTOMATION_BYPASS_SECRET"/,
	);
	assert.match(workflow, /NUCLEI_WAF_PREFLIGHT_BLOCK/);
	const preflight = workflow.indexOf("Verify Nuclei can reach the application");
	assert.ok(
		preflight > 0 && preflight < workflow.indexOf("Scan public website"),
	);
});

test("Nuclei delegates HTTP validation to the immutable shared Compose CLI", () => {
	assert.match(workflow, /repository: AlbanAndrieu\/nabla-compose/);
	assert.ok(workflow.includes("ref: 60862754a5ffa5050e20cabc88151a323df199f6"));
	assert.match(workflow, /scan-contract\.py" http-preflight/);
	assert.match(workflow, /--mode exact200/);
	assert.doesNotMatch(
		workflow,
		/node scripts\/security\/http-scan-preflight\.mjs/,
	);
});

test("The scanner cap leaves room for setup and cleanup inside the job timeout", () => {
	const jobMinutes = Number(workflow.match(/timeout-minutes: (\d+)/)?.[1]);
	const scanSeconds = Number(workflow.match(/kill-after=15s (\d+)s/)?.[1]);
	assert.ok(
		scanSeconds / 60 + 5 <= jobMinutes,
		"scan cap must end 5 min before the job cap",
	);
	// Le run du 07/12 a duré 4 146 s au débit de 2 req/s : le plafond ne doit pas repasser dessous.
	assert.ok(scanSeconds >= 4146, "scan cap below the measured 07/12 duration");
});
