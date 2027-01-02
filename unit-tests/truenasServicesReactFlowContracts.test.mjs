import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const source = (path) =>
	readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("ReactFlow belongs to Architecture, not the service directory or summary", () => {
	const block = source("app/components/homelab/HomelabServicesBlock.tsx");
	const summary = source("app/components/homelab/HomelabServiceSummary.tsx");
	const architecture = source(
		"app/[locale]/architecture/ArchitectureTopologyView.tsx",
	);
	assert.doesNotMatch(block, /HierarchicalArchitectureExplorer/);
	assert.doesNotMatch(summary, /HierarchicalArchitectureExplorer/);
	assert.match(architecture, /HierarchicalArchitectureExplorer/);
	assert.match(architecture, /readOnly=\{readOnly\}/);
});

test("ReactFlow does not start raw OWNER runtime polling in read-only mode", () => {
	const explorer = source(
		"app/[locale]/architecture/HierarchicalArchitectureExplorer.tsx",
	);
	const graph = source(
		"app/[locale]/architecture/useHierarchicalArchitectureGraph.ts",
	);
	const runtime = source(
		"app/[locale]/architecture/useArchitectureRuntimeStatus.ts",
	);
	assert.match(explorer, /readOnly,/);
	assert.match(explorer, /initialMode,/);
	assert.match(graph, /useArchitectureRuntimeStatus\(readOnly\)/);
	assert.match(graph, /useState<GraphMode>\(initialMode\)/);
	assert.match(runtime, /if \(readOnly\) \{/);
});

test("canonical Backstage entity references are typed rather than unknown", () => {
	const types = source("lib/homelabServices.ts");
	assert.match(types, /entityRef\?: string;/);
	assert.match(types, /catalogRevision\?: string;/);
});

test("Architecture graph retains independent scope selection", () => {
	const block = source("app/components/homelab/HomelabServicesBlock.tsx");
	const graph = source(
		"app/[locale]/architecture/useHierarchicalArchitectureGraph.ts",
	);
	assert.doesNotMatch(block, /initialMode="services"/);
	assert.match(graph, /initialMode === "services" \? "all" : "critical"/);
	assert.match(
		graph,
		/if \(mode !== "services" \|\| scope === "all" \|\| query\.trim\(\)\)/,
	);
});
