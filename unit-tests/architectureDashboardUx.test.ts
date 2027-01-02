import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function source(path: string) {
	return readFile(new URL(`../${path}`, import.meta.url), "utf8");
}

// The topology view is split into cohesive sibling modules; source contracts
// apply to the whole view implementation (original file first).
const TOPOLOGY_VIEW_SOURCE_FILES = [
	"ArchitectureTopologyView.tsx",
	"ArchitectureHealthDashboard.tsx",
	"architectureTopologyFilters.ts",
	"useArchitectureLiveData.ts",
];

async function topologyViewSource() {
	const parts = await Promise.all(
		TOPOLOGY_VIEW_SOURCE_FILES.map((file) =>
			source(`app/[locale]/architecture/${file}`),
		),
	);
	return parts.join("\n");
}

test("architecture exposes stable anchors for every major section", async () => {
	const page = await source("app/[locale]/architecture/page.tsx");
	const nav = await source(
		"app/[locale]/architecture/ArchitectureSectionNav.tsx",
	);
	const privateViews = await source(
		"app/[locale]/architecture/ArchitecturePrivateViews.tsx",
	);
	const evidence = await source(
		"app/components/homelab/HomelabOperationalEvidence.tsx",
	);
	const inspector = await source(
		"app/[locale]/architecture/ArchitectureImpactInspector.tsx",
	);
	const topology = await topologyViewSource();
	const hierarchy = await source(
		"app/[locale]/architecture/ArchitectureServiceHierarchy.tsx",
	);
	const explorer = await source(
		"app/[locale]/architecture/HierarchicalArchitectureExplorer.tsx",
	);
	const criticality = await source(
		"app/components/homelab/CriticalDependencyHierarchy.tsx",
	);
	const rendered = [
		page,
		privateViews,
		evidence,
		inspector,
		topology,
		hierarchy,
		explorer,
		criticality,
	].join("\n");

	// Every navigation target must exist in a rendered section, not only in
	// the navigation itself.
	const targets = [...nav.matchAll(/\["([a-z-]+)", "/g)].map((m) => m[1]);
	assert.ok(targets.length >= 9);
	for (const anchor of new Set(targets)) {
		// Exact literal (id="…" or an id constant), not a "-title" suffix.
		assert.match(rendered, new RegExp(`["'\`]${anchor}["'\`]`), anchor);
	}
	assert.match(page, /id="declared-observed-architecture"/);
	// Owner-only views are mounted through the access gate, never directly.
	assert.match(page, /<ArchitecturePrivateViews locale=\{locale\} \/>/);
	assert.doesNotMatch(
		page,
		/<ArchitectureTopologyView|<HomelabOperationalEvidence/,
	);
	assert.match(privateViews, /id="homelab-network-architecture"/);
	assert.match(hierarchy, /id="service-directory"/);
});

test("service directory owns the health and presentation filters", async () => {
	const topology = await source(
		"app/[locale]/architecture/ArchitectureTopologyView.tsx",
	);
	const block = await source("app/components/homelab/HomelabServicesBlock.tsx");
	const filters = await source(
		"app/components/homelab/HomelabServiceFilters.tsx",
	);
	assert.doesNotMatch(
		topology,
		/<ArchitectureHealthDashboard|<ArchitectureServiceHierarchy/,
	);
	assert.match(block, /<HomelabServiceFilters/);
	assert.match(filters, /data-homelab-health-filter/);
	assert.match(filters, /data-homelab-presentation-filter/);
	assert.match(filters, /data-homelab-service-search/);
});

test("architecture retains the critical hierarchy and diagrams without service cards", async () => {
	const topology = await source(
		"app/[locale]/architecture/ArchitectureTopologyView.tsx",
	);
	const criticality = await source(
		"app/components/homelab/CriticalDependencyHierarchy.tsx",
	);
	assert.match(topology, /<CriticalDependencyHierarchy/);
	assert.match(topology, /<C4ArchitectureView/);
	assert.match(topology, /<HierarchicalArchitectureExplorer/);
	assert.doesNotMatch(
		topology,
		/<ArchitectureServiceHierarchy|<HomelabServiceGrid/,
	);
	assert.match(criticality, /<details/);
	assert.match(criticality, /data-criticality-toggle/);
	assert.doesNotMatch(criticality, /defaultOpen|open=\{true\}/);
});
