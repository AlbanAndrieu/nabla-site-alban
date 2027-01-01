import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const source = (path) =>
	readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("remote service cards use v2 health without requesting OWNER probes", () => {
	const gate = source("app/components/homelab/HomelabPrivateServices.tsx");
	const block = source("app/components/homelab/HomelabServicesBlock.tsx");
	const hook = source("app/components/homelab/useHomelabHealth.ts");
	assert.match(gate, /<HomelabServicesBlock readOnly\s*\/>/);
	assert.match(block, /useHomelabHealth\(readOnly\)/);
	assert.match(block, /!readOnly && \(\s*<>\s*<HomelabObservationCoverage/);
	assert.match(block, /!readOnly && \(\s*<HomelabStatusOverview/);
	assert.match(hook, /if \(readOnly\) \{/);
	assert.match(hook, /fetch\("\/api\/homelab-health-v2"/);
	const readonlyBranch = hook.indexOf("if (readOnly) {");
	const ownerProbes = hook.indexOf(
		"const probesPromise = fetchProbeHealth(signal)",
	);
	assert.ok(readonlyBranch > 0 && ownerProbes > readonlyBranch);
	assert.match(hook.slice(readonlyBranch, ownerProbes), /return;\s*}/);
});

test("remote architecture uses the v2 read model and never polls OWNER runtime", () => {
	const view = source("app/[locale]/architecture/ArchitecturePrivateViews.tsx");
	const graph = source(
		"app/[locale]/architecture/ArchitectureTopologyView.tsx",
	);
	const poll = source(
		"app/[locale]/architecture/useArchitectureHealthPolling.ts",
	);
	const runtime = source(
		"app/[locale]/architecture/useArchitectureRuntimeStatus.ts",
	);
	assert.match(view, /<ArchitectureTopologyView\s+readOnly/);
	assert.match(graph, /useArchitectureHealthPolling\(readOnly\)/);
	assert.match(
		graph,
		/<HierarchicalArchitectureExplorer[^>]*healthStatus=\{health\}[^>]*siteHealth=\{siteHealth\}[^>]*readOnly=\{readOnly\}/,
	);
	assert.match(
		poll,
		/const owner = readOnly\s*\? Promise\.resolve\(null\)\s*:\s*fetch\("\/api\/homelab-health"/,
	);
	assert.match(poll, /parseSiteHealthV2\(await response.json\(\)\)/);
	assert.match(runtime, /if \(readOnly\) \{/);
	assert.match(runtime, /if \(readOnly\) \{[\s\S]*?return;/);
	assert.match(runtime, /runtimeStatus: readOnly \? null : runtimeStatus/);
});

test("owner-only status is not published via v2 read-only response", () => {
	const access = source("lib/remoteHomelabReadOnly.ts");
	assert.match(access, /PUBLIC_READONLY_PATHS/);
	for (const blocked of [
		"homelab-probes",
		"homelab-observability",
		"runtime-topology",
	]) {
		assert.doesNotMatch(access, new RegExp(`"\\/api\\/${blocked}"`));
	}
	const view = source("app/[locale]/architecture/ArchitecturePrivateViews.tsx");
	assert.match(view, /access === "readonly"/);
	assert.match(view, /<ArchitectureTopologyView/);
});

test("architecture public and OWNER views bind the correct readOnly flag", () => {
	const view = source("app/[locale]/architecture/ArchitecturePrivateViews.tsx");
	const publicStart = view.indexOf('if (access === "readonly")');
	const ownerStart = view.indexOf(
		"<div data-homelab-private-view>",
		publicStart,
	);
	assert.ok(publicStart >= 0 && ownerStart > publicStart);
	const publicView = view.slice(publicStart, ownerStart);
	const ownerView = view.slice(ownerStart);
	assert.match(publicView, /<ArchitectureTopologyView\s+readOnly\b/);
	assert.doesNotMatch(ownerView, /<ArchitectureTopologyView\s+readOnly\b/);
	assert.equal(
		(publicView.match(/<ArchitectureTopologyView\b/g) ?? []).length,
		1,
	);
	assert.equal(
		(ownerView.match(/<ArchitectureTopologyView\b/g) ?? []).length,
		1,
	);
});

test("mode transitions mask previously fetched OWNER snapshots synchronously", () => {
	const architecture = source(
		"app/[locale]/architecture/useArchitectureHealthPolling.ts",
	);
	assert.match(
		architecture,
		/const visibleHealth = readOnly \? null : health;/,
	);
	assert.match(
		architecture,
		/const visibleSiteHealth = siteHealth;/,
	);
	assert.match(architecture, /health: visibleHealth,/);
	assert.match(architecture, /siteHealth: visibleSiteHealth,/);

	const truenas = source("app/components/homelab/useHomelabHealth.ts");
	const publicResult = truenas.slice(truenas.lastIndexOf("if (readOnly) {"));
	assert.match(publicResult, /snapshot: null,/);
	assert.match(publicResult, /ownerBoundary: false,/);
	assert.match(publicResult, /healthStatus: null,/);
});

test("long-hidden SERVICE tab invalidates old health without more polling", () => {
	const hook = source("app/components/homelab/useHomelabHealth.ts");
	assert.match(
		hook,
		/let hiddenSince: number \| null = document\.hidden \? Date\.now\(\) : null/,
	);
	assert.match(hook, /hiddenSince = Date\.now\(\);\s*return;/);
	assert.match(
		hook,
		/readOnly &&[\s\S]*?hiddenSince !== null &&[\s\S]*?Date\.now\(\) - hiddenSince >= PUBLIC_HEALTH_REFRESH_MS/,
	);
	assert.match(hook, /markSiteHealthStale\(current\.siteHealth\)/);
	assert.match(hook, /healthUnavailable: true/);
	assert.match(
		hook,
		/hiddenSince = null;\s*refreshHealth\(\);\s*refreshCatalogIfDue\(\);/,
	);
	assert.equal((hook.match(/window\.setInterval\(/g) ?? []).length, 2);
});

test("Architecture downgrades old SERVICE evidence on return", () => {
	const hook = source(
		"app/[locale]/architecture/useArchitectureHealthPolling.ts",
	);
	assert.match(hook, /fetch\("\/api\/homelab-health-v2"/);
	assert.match(hook, /hiddenSince = Date\.now\(\)/);
	assert.match(hook, /Date\.now\(\) - hiddenSince >= PUBLIC_EVIDENCE_STALE_AFTER_MS/);
	assert.match(hook, /current \? markSiteHealthStale\(current\) : null/);
	assert.match(hook, /setHealthUnavailable\(true\)/);
	assert.match(hook, /hiddenSince = null;\s*void loadHealth\(\)/);
	assert.match(hook, /controller\?\.abort\(\)/);
	assert.match(hook, /if \(!active \|\| requestController\.signal\.aborted\) return;/);
	assert.match(
		hook,
		/current \? markSiteHealthStale\(current\) : null/,
	);
	assert.equal((hook.match(/window\.setTimeout\(/g) ?? []).length, 1);
});
