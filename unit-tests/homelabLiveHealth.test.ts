import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function source(path: string) {
	return readFile(new URL(`../${path}`, import.meta.url), "utf8");
}

// The block delegates health polling to useHomelabHealth.ts and service
// filtering/grouping to homelabServiceHierarchy.ts.
async function blockSource() {
	const [block, filters, health, hierarchy] = await Promise.all([
		source("app/components/homelab/HomelabServicesBlock.tsx"),
		source("app/components/homelab/HomelabServiceFilters.tsx"),
		source("app/components/homelab/useHomelabHealth.ts"),
		source("app/components/homelab/homelabServiceHierarchy.ts"),
	]);
	return `${block}\n${filters}\n${health}\n${hierarchy}`;
}

// The grid delegates pure health/presentation helpers to homelabGridPresentation.ts,
// each service card to HomelabServiceCard.tsx and legends to
// HomelabServiceGridLegends.tsx.
async function gridSource() {
	const [grid, presentation, card, legends, warnings] = await Promise.all([
		source("app/components/homelab/HomelabServiceGrid.tsx"),
		source("app/components/homelab/homelabGridPresentation.ts"),
		source("app/components/homelab/HomelabServiceCard.tsx"),
		source("app/components/homelab/HomelabServiceGridLegends.tsx"),
		source("app/components/homelab/HomelabRuntimeWarnings.tsx"),
	]);
	return `${grid}\n${presentation}\n${card}\n${legends}\n${warnings}`;
}

// The endpoint action delegates pure health helpers to endpointHealth.ts and
// the browser probe to useEndpointProbe.ts.
async function endpointSource() {
	const [endpoint, health, probe] = await Promise.all([
		source("app/components/homelab/EndpointAction.tsx"),
		source("app/components/homelab/endpointHealth.ts"),
		source("app/components/homelab/useEndpointProbe.ts"),
	]);
	return `${endpoint}\n${health}\n${probe}`;
}

test("homelab service grid keeps endpoints clickable and matches FastAPI health by stable identity", async () => {
	const page = await gridSource();
	assert.match(page, /observedOwnerServiceNavigation\(\s*svc,/);
	assert.match(page, /const endpointUrl =\s*!readOnly/);
	assert.match(
		page,
		/const endpointEnabled = !readOnly && svc\.endpointEnabled !== false/,
	);
	// Canonical id only: never match probes by display name or URL (#258).
	assert.match(page, /const serviceId = homelabServiceId\(service\);/);
	assert.match(page, /canonicalHomelabEvidence\(index, serviceId\)/);
	assert.doesNotMatch(page, /index\.byName\.get\(/);
	assert.match(
		page,
		/serviceHealthEvidence\(serviceHealth, svc, endpointUrl, snapshot\)/,
	);
	assert.doesNotMatch(page, /isExternal \|\| isInternalEndpointUrl/);
	assert.match(page, /tunnelSecure=\{svc\.tunnelSecure === true\}/);
	assert.match(page, /snapshotCheckedAt=\{snapshot\?\.checked_at\}/);
});

test("schema-v4 service state remains authoritative and older snapshots keep local reconciliation fallback", async () => {
	const page = await gridSource();
	assert.match(page, /if \(\(schemaVersion \?\? 0\) >= 4\) return entry/);
	assert.match(page, /snapshot\?\.schema_version/);
	assert.match(page, /reconcileHomelabHealth\(entry, \{/);
	assert.match(page, /external: service\.external === true/);
	assert.match(page, /tunnelExpected: service\.tunnelSecure === true/);
	assert.match(page, /state: reconciliation\.state/);
});

test("TrueNAS card uses only the dedicated public port-7000 probe for link color", async () => {
	const page = await gridSource();
	assert.match(page, /function serviceHealthEvidence/);
	assert.match(page, /catalogEntitySlug\(serviceId\) !== "truenas"/);
	assert.match(page, /snapshot\?\.truenas\?\.public/);
	assert.match(page, /const publicHealth = snapshot\.truenas\.public/);
	assert.match(page, /state: publicHealth\.state/);
	assert.match(page, /direct_state: publicHealth\.state/);
	assert.doesNotMatch(page, /state: snapshot\.truenas\.state/);
	assert.match(
		page,
		/generic\?\.internal_state \?\? snapshot\.truenas\.internal\?\.state \?\? null/,
	);
});

test("TrueNAS runtime/API failures are explicit even when the public UI remains reachable", async () => {
	const page = await gridSource();
	const block = await blockSource();
	const health = await source("lib/homelabHealth.ts");
	const healthValidation = await source("lib/homelabHealthValidation.ts");
	assert.match(page, /healthUnavailable \|\|/);
	assert.match(page, /truenasApi\?\.reachable === false/);
	assert.match(page, /snapshot\?\.truenas_runtime_reachable === false/);
	assert.match(page, /snapshot\?\.truenas_runtime_stale === true/);
	assert.match(page, /data-truenas-runtime-warning/);
	assert.match(
		block,
		/healthUnavailable:\s*aggregate\.snapshot === null && probes\.snapshot === null/,
	);
	assert.match(block, /healthStatus: aggregate\.status \?\? probes\.status/);
	assert.match(
		block,
		/mergeHomelabProbeDiagnostics\(aggregate\.snapshot,\s*probes\.snapshot\)/,
	);
	assert.match(
		block,
		/probes\.snapshot\s*\?\s*retainBoardProbeStates\(probes\.snapshot, current\.snapshot\)\s*:\s*current\.snapshot/,
	);
	assert.match(health, /export \* from "\.\/homelabHealthTypes"/);
	assert.match(healthValidation, /validTrueNasApiHealth/);
});

test("TrueNAS application cards show runtime icons and a legend", async () => {
	const page = await gridSource();
	assert.match(page, /function runtimePresentationState/);
	assert.match(
		page,
		/runtimeHealthState\(entry\?\.runtime_state\) \?\? "unknown"/,
	);
	assert.match(page, /"fas fa-circle-check"/);
	assert.match(page, /"fas fa-triangle-exclamation"/);
	assert.match(page, /"fas fa-circle-xmark"/);
	assert.match(page, /"fas fa-skull-crossbones"/);
	assert.match(page, /data-truenas-runtime-state=\{runtimeState\}/);
	assert.match(page, /data-truenas-runtime-legend/);
	assert.match(page, /t\("runtime\.legendMissing"\)/);
});

test("service cards promote effective health above runtime and troubleshooting details", async () => {
	const page = await gridSource();
	const css = await source(
		"app/components/homelab/HomelabServicesBlock.module.css",
	);

	assert.match(page, /EFFECTIVE_HEALTH_LABEL_KEY/);
	assert.match(page, /data-effective-health=\{presentationState\}/);
	assert.match(page, /className=\{styles\.serviceHealthBadge\}/);
	assert.match(page, /data-health-state=\{presentationState\}/);
	assert.match(page, /data-health-stale/);
	assert.match(css, /\.serviceHealthBadge\[data-health-state="fail"\]/);
	assert.match(css, /\.serviceCard\[data-effective-health="warn"\]/);
});

test("TrueNAS dependency failures only affect services hosted on TrueNAS", async () => {
	const page = await gridSource();
	assert.match(page, /const dependsOnTrueNas =/);
	assert.doesNotMatch(page, /172\.17\.0\.24/);
	assert.match(page, /initialHealth\?\.runtime_app != null/);
	assert.match(page, /truenasDown=\{truenasDown && dependsOnTrueNas\}/);
});

test("internal links inherit FastAPI or TrueNAS runtime colors", async () => {
	const page = await gridSource();
	assert.match(page, /internalPresentationState\(/);
	assert.match(page, /truenasRuntimeUnavailable \|\|/);
	assert.match(page, /entry\?\.runtime_stale === true/);
	assert.match(page, /entry\?\.runtime_reachable === false/);
	assert.match(page, /runtimeHealthState\(entry\?\.runtime_state\)/);
	assert.match(page, /INTERNAL_HEALTH_CLASS\[internalState\]/);
	assert.match(
		page,
		/style=\{\{\s*color:\s*internalColor,\s*borderColor:\s*internalColor,\s*\}\}/,
	);
	assert.match(page, /data-health-state=\{internalState\}/);
});

test("endpoint action treats FastAPI runtime evidence as authoritative", async () => {
	const page = await endpointSource();
	assert.match(page, /function hasAuthoritativeEvidence/);
	assert.match(page, /entry\.direct_state != null/);
	assert.match(page, /entry\.internal_state != null/);
	assert.match(page, /entry\.runtime_state != null/);
	assert.match(page, /entry\.tunnel_status\?\.trim\(\)/);
	assert.match(page, /entry\.state !== "unknown"/);
	assert.match(
		page,
		/const authoritativeSnapshot = hasAuthoritativeEvidence\(initialHealth\)/,
	);
	assert.match(page, /configured && !external && !authoritativeSnapshot/);
	assert.match(page, /authoritativeSnapshot && snapshotState/);
	assert.match(page, /privateProbeIsAuthoritative/);
	assert.match(
		page,
		/style=\{\{ color: healthColor, borderColor: healthColor \}\}/,
	);
	assert.match(page, /data-health-state=\{health\}/);
});

test("health evidence shows HTTP, TrueNAS, Cloudflare and snapshot age", async () => {
	const page = await endpointSource();
	assert.match(page, /snapshotAgeSeconds/);
	assert.match(page, /HTTP \$\{initialHealth\.http_status\}/);
	assert.match(page, /TrueNAS \$\{initialHealth\.runtime_state\}/);
	assert.match(page, /Cloudflare \$\{initialHealth\.tunnel_status\}/);
	assert.match(page, /data-health-evidence/);
	assert.match(page, /t\("snapshotAge", \{ seconds: ageSeconds \}\)/);
});

test("Cloudflare indicator requires tunnel intent and observed API evidence", async () => {
	const page = await endpointSource();
	const presentation = await source("lib/homelabHealthPresentation.ts");
	assert.match(
		page,
		/showCloudflare =\s*hydrated && tunnelSecure && hasCloudflareEvidence\(initialHealth\)/,
	);
	assert.match(page, /\{showCloudflare && \(/);
	assert.match(page, /cloudflareIndicatorColor\(initialHealth\)/);
	assert.match(
		presentation,
		/entry\?\.tunnel_status\?\.trim\(\) \|\| entry\?\.tunnel_name\?\.trim\(\)/,
	);
	assert.match(
		presentation,
		/\["healthy", "active", "up", "ok"\]\.includes\(status\)/,
	);
	assert.match(
		presentation,
		/status === "degraded" \? HEALTH_COLORS\.warn : HEALTH_COLORS\.fail/,
	);
});

test("TLS indicator is shown for HTTPS and follows API trust evidence", async () => {
	const page = await endpointSource();
	const presentation = await source("lib/homelabHealthPresentation.ts");
	assert.match(page, /const https = isHttpsEndpoint\(url\)/);
	assert.match(page, /className="fas fa-lock"/);
	assert.match(page, /tlsIndicatorColor\(tlsTrusted\)/);
	assert.match(presentation, /trusted === true\) return HEALTH_COLORS\.ok/);
	assert.match(presentation, /trusted === false\) return HEALTH_COLORS\.fail/);
});

test("pending endpoint state is explicit, announced and stable without blinking", async () => {
	const page = await endpointSource();
	const css = await source("app/components/homelab/EndpointAction.module.css");
	assert.match(page, /health === "pending"/);
	assert.match(page, /className=\{styles\.pending\} aria-live="polite"/);
	assert.match(page, /t\("pending"\)/);
	assert.match(
		css,
		/\.pending \{[^}]*display: inline-block;[^}]*font-weight: 700;/,
	);
	// A6: no flashing status, including when reduced motion is not requested.
	assert.doesNotMatch(css, /@keyframes|\banimation(?:-[a-z-]+)?\s*:/);
});

test("OWNER homelab refresh stays at 30s while public SERVICE refresh is throttled", async () => {
	const page = await blockSource();
	assert.match(page, /HEALTH_REFRESH_MS = 60_000/);
	assert.match(page, /PUBLIC_HEALTH_REFRESH_MS = 120_000/);
	assert.match(
		page,
		/readOnly \? PUBLIC_HEALTH_REFRESH_MS : HEALTH_REFRESH_MS/,
	);
	assert.match(page, /setInterval/);
	assert.match(page, /visibilitychange/);
	assert.match(
		page,
		/mergeHomelabProbeDiagnostics\(aggregate\.snapshot,\s*probes\.snapshot\)/,
	);
	assert.match(
		page,
		/probes\.snapshot\s*\?\s*retainBoardProbeStates\(probes\.snapshot, current\.snapshot\)\s*:\s*current\.snapshot/,
	);
	assert.match(
		page,
		/healthUnavailable:\s*aggregate\.snapshot === null && probes\.snapshot === null/,
	);
	assert.match(page, /healthHttpStatus=\{state\.healthStatus\}/);
});

test("internal badge uses semantic tokens instead of the low-contrast legacy bg-info", async () => {
	const page = await gridSource();
	const css = await source(
		"app/components/homelab/HomelabServicesBlock.module.css",
	);
	// Bootstrap's forced .bg-info cyan fails with light text (axe color-contrast).
	assert.match(page, /className=\{`badge \$\{styles\.internalBadge\}`\}/);
	assert.doesNotMatch(page, /bg-info/);
	assert.match(
		css,
		/:global\(\.badge\)\.internalBadge \{[^}]*background: var\(--ui-surface-muted\);[^}]*color: var\(--ui-text-primary\);/,
	);
});

test("stale TrueNAS evidence never implies missing runtime", async () => {
	const presentation = await source(
		"app/components/homelab/homelabGridPresentation.ts",
	);
	assert.match(presentation, /entry\?\.observation_stale === true/);
	assert.match(
		presentation,
		/if \(entry\?\.runtime_missing === true\) return "missing"/,
	);
	assert.match(presentation, /return "unknown"/);
	const page = await gridSource();
	assert.match(page, /t\("runtime\.unknown"\)/);
	assert.match(page, /t\("runtime\.legendUnknown"\)/);
});
