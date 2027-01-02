import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function source(path: string) {
	return readFile(new URL(`../${path}`, import.meta.url), "utf8");
}

// The block delegates health polling to useHomelabHealth.ts and service
// filtering/grouping to homelabServiceHierarchy.ts.
async function blockSource() {
	const [block, filters, health, fetchers, hierarchy] = await Promise.all([
		source("app/components/homelab/HomelabServicesBlock.tsx"),
		source("app/components/homelab/HomelabServiceFilters.tsx"),
		source("app/components/homelab/useHomelabHealth.ts"),
		source("app/components/homelab/homelabHealthFetchers.ts"),
		source("app/components/homelab/homelabServiceHierarchy.ts"),
	]);
	return `${block}\n${filters}\n${health}\n${fetchers}\n${hierarchy}`;
}

test("TrueNAS is a compact summary; editorial hardware and diagrams move to Architecture", async () => {
	const page = await source("app/[locale]/truenas/page.tsx");
	const architecture = await source("app/[locale]/architecture/page.tsx");
	assert.match(page, /<HomelabServicesSection[^>]*summary/);
	assert.doesNotMatch(
		page,
		/<HomeLabSection|<ToolsSection|<NablaProjectSection|<HardwareSection/,
	);
	assert.match(architecture, /<HomeLabSection showNetwork=\{false\}/);
	assert.match(architecture, /<HardwareSection/);
	assert.match(architecture, /<ToolsSection/);
	assert.match(architecture, /<NablaProjectSection/);
});

test("public TrueNAS no longer renders network exposure details", async () => {
	const section = await source("app/components/truenas/HomeLabSection.tsx");
	assert.doesNotMatch(
		section,
		/HomeLabNetworkFlow|network\.tcp|networkDetails/,
	);
	assert.match(section, /projectDetails/);
});

test("service views are searchable and collapsible while technical criticality stays opt-in", async () => {
	const block = await blockSource();
	const hierarchy = await source(
		"app/components/homelab/CriticalDependencyHierarchy.tsx",
	);

	assert.match(block, /data-homelab-presentation-filter/);
	assert.match(block, /data-homelab-service-search/);
	assert.match(block, /data-homelab-health-filter/);
	assert.match(block, /data-homelab-environment-filter/);
	assert.match(block, /non-dev/);
	assert.match(block, /resolveHomelabServiceEnvironments/);
	assert.match(block, /homelabServiceMatchesEnvironment/);
	assert.match(block, /defaulted/);
	assert.match(
		await source("lib/homelabEnvironments.ts"),
		/node\?\.environments/,
	);
	assert.match(block, /setEnvironmentFilter\("all"\)/);
	assert.doesNotMatch(
		await source("lib/homelabServices.ts"),
		/DEV_NAME_SUFFIX_RE/,
	);
	assert.match(block, /data-service-presentation-group/);
	assert.match(block, /setExpandedGroups/);
	assert.match(block, /useState\(false\)/);
	assert.match(block, /<CriticalDependencyHierarchy/);
	assert.match(hierarchy, /data-criticality-toggle/);
	assert.match(hierarchy, /critical-dependency-hierarchy/);

	const hierarchyIndex = block.indexOf("data-homelab-service-hierarchy");
	const criticalityIndex = block.indexOf("<CriticalDependencyHierarchy");
	assert.ok(hierarchyIndex >= 0);
	assert.ok(criticalityIndex > hierarchyIndex);
});

test("critical dependency hierarchy keeps the disclosure arrow next to its label", async () => {
	const hierarchy = await source(
		"app/components/homelab/CriticalDependencyHierarchy.tsx",
	);
	const css = await source(
		"app/components/homelab/CriticalDependencyHierarchy.module.css",
	);

	assert.match(hierarchy, /ServiceCriticalityOverview/);
	assert.match(hierarchy, /criticality\.showHierarchy/);
	assert.match(hierarchy, /criticality\.hideHierarchy/);
	assert.match(hierarchy, /styles\.chevron/);
	assert.match(css, /justify-content:\s*flex-start/);
	assert.match(css, /\.chevron/);
	assert.match(css, /\.details\[open\] \.chevron/);
	assert.doesNotMatch(css, /\.summary::after/);
	assert.doesNotMatch(css, /\.summary[\s\S]*justify-content:\s*space-between/);
});

test("runtime legend is promoted before service groups and links to criticality details", async () => {
	const block = await blockSource();
	const overview = await source(
		"app/components/homelab/HomelabStatusOverview.tsx",
	);

	assert.ok(
		block.indexOf("<HomelabStatusOverview") <
			block.indexOf("data-homelab-service-hierarchy"),
	);
	assert.match(overview, /data-truenas-runtime-legend/);
	assert.match(overview, /data-dependency-health-legend/);
	assert.match(overview, /href="#critical-dependency-hierarchy"/);
});

test("health refresh has a transient status distinct from unavailable runtime evidence", async () => {
	const block = await blockSource();
	const overview = await source(
		"app/components/homelab/HomelabStatusOverview.tsx",
	);

	assert.match(block, /healthRefreshing: true/);
	assert.match(block, /healthRefreshing: false/);
	assert.match(overview, /data-homelab-health-refreshing/);
	assert.match(overview, /runtimeObservationIncomplete/);
});

test("DNS posture remains sanitized while Operations owns the active presentation", async () => {
	const posture = await source("app/components/homelab/PfSenseDnsPosture.tsx");
	const block = await blockSource();
	const operations = await source(
		"app/components/homelab/HomelabOperationalEvidence.tsx",
	);
	const pfsenseDetails = await source(
		"app/components/homelab/HomelabOperationalPfSenseDetails.tsx",
	);

	assert.match(posture, /data-pfsense-dns-evidence/);
	assert.doesNotMatch(block, /PfSenseDnsPosture/);
	assert.match(operations, /HomelabOperationalPfSenseDetails/);
	assert.match(pfsenseDetails, /evidence\.pfsense\.reason/);
	assert.match(pfsenseDetails, /data-pfsense-security-evidence/);
});

test("TrueNAS exposes runtime observation and internal probe coverage", async () => {
	const block = await blockSource();
	const coverage = await source(
		"app/components/homelab/HomelabObservationCoverage.tsx",
	);

	assert.match(block, /HomelabObservationCoverage/);
	assert.match(block, /catalogServiceCount={state\.catalog\.services\.length}/);
	assert.match(coverage, /data-homelab-observer-summary/);
	assert.match(coverage, /data-internal-probe-count/);
	assert.match(coverage, /internal_services\?\.length/);
	assert.match(coverage, /probe_summary/);
	assert.match(coverage, /sampled/);
	assert.match(coverage, /eligible/);
	assert.match(coverage, /rotating_sample/);
	assert.match(coverage, /scheduled/);
	assert.match(coverage, /completed/);
	assert.match(coverage, /timed_out/);
	assert.match(coverage, /max_concurrency/);
	assert.match(coverage, /budget_seconds/);
	assert.match(coverage, /data-public-probe-count/);
	assert.match(coverage, /data-probe-cache-freshness/);
	assert.match(coverage, /data-health-board-freshness/);
	assert.match(coverage, /data-reconciliation-provenance/);
	assert.match(coverage, /cloudflare_tunnels_observed/);
	assert.match(coverage, /refresh_elapsed_ms/);
	assert.match(coverage, /dependency_evidence/);
});

test("homelab renders bounded probes before aggregate enrichment", async () => {
	const block = await blockSource();
	const probeProxy = await source("app/api/homelab-probes/route.ts");

	const probeStart = block.indexOf(
		"const probesPromise = fetchProbeHealth(signal)",
	);
	const probeRender = block.indexOf("const probes = await probesPromise");
	const aggregateRender = block.indexOf(
		"const aggregate = await aggregatePromise",
	);
	assert.ok(probeStart >= 0);
	assert.ok(probeRender > probeStart);
	assert.ok(aggregateRender > probeRender);
	assert.match(
		block,
		/fetchHealthEndpoint\("\/api\/homelab-probes", signal, true\)/,
	);
	assert.match(block, /"Cache-Control": "no-cache"/);
	assert.match(probeProxy, /gatedHomelabResponse\(request, \w+Response\)/);
});

test("homelab exposes rolling probe evidence coverage from FastAPI", async () => {
	const coverage = await source(
		"app/components/homelab/HomelabObservationCoverage.tsx",
	);
	assert.match(coverage, /data-internal-probe-evidence/);
	assert.match(coverage, /data-public-probe-evidence/);
	assert.match(coverage, /coverage_percent/);
	assert.match(coverage, /evidence_ttl_seconds/);
	assert.match(coverage, /fresh/);
	assert.match(coverage, /cached/);
});

test("probe diagnostics explain bounded sampling and independent TrueNAS evidence layers", async () => {
	const diagnostics = await source(
		"app/components/homelab/HomelabProbeDiagnostics.tsx",
	);

	assert.match(diagnostics, /data-probe-sampling-semantics/);
	assert.match(
		diagnostics,
		/not sampled in the current cycle is not considered unreachable/,
	);
	assert.match(diagnostics, /independent evidence layers/);
	assert.match(diagnostics, /data-truenas-evidence-layer-semantics/);
	assert.match(diagnostics, /HTTPS listener reachability/);
	assert.match(diagnostics, /authenticated API health/);
	assert.match(
		diagnostics,
		/implementation or freshness note is not a platform error/,
	);
});
