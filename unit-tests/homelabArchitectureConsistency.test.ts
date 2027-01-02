import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("TrueNAS summary links to dedicated Services; Architecture retains diagrams", async () => {
	const source = (path: string) =>
		readFile(new URL(`../${path}`, import.meta.url), "utf8");
	const [truenas, services, summary, topology] = await Promise.all([
		source("app/[locale]/truenas/page.tsx"),
		source("app/[locale]/services/page.tsx"),
		source("app/components/homelab/HomelabServiceSummary.tsx"),
		source("app/[locale]/architecture/ArchitectureTopologyView.tsx"),
	]);
	assert.match(truenas, /<HomelabServicesSection[^>]*summary/);
	assert.match(services, /<HomelabServicesSection/);
	assert.doesNotMatch(services, /<HomelabServicesSection[^>]*summary/);
	assert.match(summary, /data-homelab-service-summary/);
	assert.match(summary, /\/services#homelab-service-/);
	assert.match(topology, /<HierarchicalArchitectureExplorer/);
	assert.doesNotMatch(
		topology,
		/<ArchitectureServiceHierarchy|<HomelabServiceGrid/,
	);
});

test("Services provides health and service-presentation filters without a standalone DNS panel", async () => {
	const [block, filters] = await Promise.all([
		readFile(
			new URL(
				"../app/components/homelab/HomelabServicesBlock.tsx",
				import.meta.url,
			),
			"utf8",
		),
		readFile(
			new URL(
				"../app/components/homelab/HomelabServiceFilters.tsx",
				import.meta.url,
			),
			"utf8",
		),
	]);
	const source = `${block}\n${filters}`;
	assert.match(source, /data-homelab-health-filter/);
	assert.match(source, /data-homelab-health-select/);
	assert.match(source, /data-homelab-presentation-filter/);
	assert.match(source, /data-homelab-service-search/);
	assert.match(source, /effectiveState/);
	assert.doesNotMatch(source, /PfSenseDnsPosture/);
});

test("critical dependency hierarchy uses one shared render and keeps chevron beside its label", async () => {
	const component = await readFile(
		new URL(
			"../app/components/homelab/CriticalDependencyHierarchy.tsx",
			import.meta.url,
		),
		"utf8",
	);
	const architecture = await readFile(
		new URL(
			"../app/[locale]/architecture/ArchitectureTopologyView.tsx",
			import.meta.url,
		),
		"utf8",
	);
	const truenas = await readFile(
		new URL(
			"../app/components/homelab/HomelabServicesBlock.tsx",
			import.meta.url,
		),
		"utf8",
	);
	assert.match(component, /ServiceCriticalityOverview/);
	assert.match(component, /styles\.chevron/);
	assert.match(
		architecture,
		/<CriticalDependencyHierarchy\s+topology={topology}/,
	);
	assert.match(
		truenas,
		/<CriticalDependencyHierarchy\s+topology={state\.topology}/,
	);
});
