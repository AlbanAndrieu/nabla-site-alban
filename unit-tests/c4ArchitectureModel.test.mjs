import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
	c4NodeRelations,
	projectC4Topology,
} from "../app/[locale]/architecture/c4ArchitectureModel.ts";

const sample = {
	catalogRevision: "sha:test",
	nodes: [
		{
			id: "component:default/fastapi",
			name: "FastAPI",
			kind: "API",
			criticality: "critical",
			category: "app",
			url: "http://172.17.0.24",
			description: "secret",
		},
		{
			id: "resource:default/truenas",
			name: "TrueNAS",
			kind: "storage",
			criticality: "critical",
			category: "platform",
			internalUrl: "http://172.17.0.24",
		},
		// A display slug is not a graph identity.
		{ id: "truenas", name: "Slug only", kind: "invalid", category: "test" },
		{
			id: "component:default/bad_ID",
			name: "Invalid",
			kind: "invalid",
			category: "test",
		},
	],
	relations: [
		{
			source: "component:default/fastapi",
			target: "resource:default/truenas",
			type: "consumesApi",
		},
	],
};

test("C4 L1 shows actors and external systems, not health probes", () => {
	const view = projectC4Topology(sample, "context");
	assert.ok(view.nodes.some((n) => n.role === "person"));
	assert.ok(view.nodes.some((n) => n.role === "system"));
	assert.ok(view.nodes.some((n) => n.role === "external"));
	assert.equal(view.revision, "sha:test");
});

test("C4 L2 uses only validated canonical topology identities and real relations", () => {
	const view = projectC4Topology(sample, "containers");
	assert.deepEqual(
		view.nodes.map((x) => x.id),
		["component:default/fastapi", "resource:default/truenas"],
	);
	assert.deepEqual(
		view.links.map((x) => [x.source, x.target]),
		[["component:default/fastapi", "resource:default/truenas"]],
	);
});

for (const [variant, name] of [
	["identical", "FastAPI"],
	["conflicting", "Other API"],
	["unsafe", "http://172.17.0.24"],
]) {
	for (const reversed of [false, true]) {
		test(`C4 L2 rejects ${variant} duplicate identities (${reversed ? "reversed" : "original"} order)`, () => {
			const duplicate = { ...sample.nodes[0], name };
			const nodes = [...sample.nodes, sample.nodes[0], duplicate];
			const topology = {
				...sample,
				nodes: reversed ? nodes.toReversed() : nodes,
				relations: [
					...sample.relations,
					{
						source: "resource:default/truenas",
						target: "component:default/fastapi",
						type: "dependsOn",
					},
				],
			};
			const before = structuredClone(topology);
			const view = projectC4Topology(topology, "containers");
			assert.deepEqual(
				view.nodes.map((node) => node.id),
				["resource:default/truenas"],
			);
			assert.deepEqual(view.links, []);
			assert.deepEqual(c4NodeRelations(view, duplicate.id), []);
			assert.equal(view.omitted, 0);
			assert.equal(view.revision, sample.catalogRevision);
			assert.deepEqual(topology, before);
		});
	}
}

test("C4 L2 keeps same-name services with distinct full entity refs", () => {
	const other = { ...sample.nodes[0], id: "component:other/fastapi" };
	const view = projectC4Topology(
		{
			...sample,
			nodes: [...sample.nodes, other],
			relations: [
				...sample.relations,
				{
					source: other.id,
					target: "resource:default/truenas",
					type: "dependsOn",
				},
			],
		},
		"containers",
	);
	assert.equal(view.nodes.length, 3);
	assert.equal(view.links.length, 2);
	assert.equal(c4NodeRelations(view, other.id).length, 1);
	assert.equal(c4NodeRelations(view, sample.nodes[0].id).length, 1);
});

test("C4 cannot copy private origins or arbitrary evidence into its diagram", () => {
	const result = JSON.stringify(projectC4Topology(sample, "containers"));
	assert.ok(!result.includes("172.17."));
	assert.ok(!result.includes("secret"));
});

test("C4 L2 has a strict size bound and deterministic order", () => {
	const topology = {
		nodes: Array.from({ length: 60 }, (_, i) => ({
			id: "component:default/app-" + i,
			name: "App " + i,
			kind: "app",
			criticality: "critical",
			category: "app",
		})),
		relations: [],
	};
	const result = projectC4Topology(topology, "containers");
	assert.equal(result.nodes.length, 16);
	assert.equal(result.omitted, 44);
	assert.deepEqual(result, projectC4Topology(topology, "containers"));
});

test("C4 view reuses React Flow with keyboard switches and accessible text", () => {
	const component = readFileSync(
		new URL(
			"../app/[locale]/architecture/C4ArchitectureView.tsx",
			import.meta.url,
		),
		"utf8",
	);
	const page = readFileSync(
		new URL(
			"../app/[locale]/architecture/ArchitectureTopologyView.tsx",
			import.meta.url,
		),
		"utf8",
	);
	assert.match(component, /from "@xyflow\/react"/);
	assert.match(component, /aria-pressed=\{level === "context"\}/);
	assert.match(component, /<details className=\{styles\.alternative\}>/);
	assert.doesNotMatch(component, /<iframe|dangerouslySetInnerHTML/);
	assert.match(
		page,
		/<C4ArchitectureView\s+locale=\{locale\}\s+topology=\{topology\}\s+catalog=\{catalog\}\s+readOnly=\{readOnly\}/,
	);
});

test("C4 node drilldown lists only declared adjacent relationships", async () => {
	const { c4NodeRelations } = await import(
		"../app/[locale]/architecture/c4ArchitectureModel.ts"
	);
	const view = projectC4Topology(sample, "containers");
	assert.equal(c4NodeRelations(view, "component:default/fastapi").length, 1);
	assert.equal(c4NodeRelations(view, "resource:default/truenas").length, 1);
	assert.deepEqual(c4NodeRelations(view, "unknown"), []);
});

test("C4 focus/selection and dependent navigation are keyboard-accessible", () => {
	const component = readFileSync(
		new URL(
			"../app/[locale]/architecture/C4ArchitectureView.tsx",
			import.meta.url,
		),
		"utf8",
	);
	assert.match(
		component,
		/onNodeClick=\{\(_, node\) => setSelectedId\(node\.id\)\}/,
	);
	assert.match(component, /aria-live="polite"/);
	assert.match(component, /setSelectedId\(other\)/);
	assert.match(component, /role="region"/);
});

test("C4 excludes noncritical applications and retired components", () => {
	const result = projectC4Topology(
		{
			...sample,
			nodes: [
				...sample.nodes,
				{
					...sample.nodes[0],
					id: "component:default/chat",
					criticality: "low",
				},
				{
					...sample.nodes[0],
					id: "component:default/old",
					operationalState: "retired",
				},
				{
					...sample.nodes[1],
					id: "resource:default/router",
					criticality: "low",
					kind: "router",
				},
			],
		},
		"containers",
	);
	assert.deepEqual(
		result.nodes.map((node) => node.id),
		[
			"component:default/fastapi",
			"resource:default/truenas",
			"resource:default/router",
		],
	);
});
