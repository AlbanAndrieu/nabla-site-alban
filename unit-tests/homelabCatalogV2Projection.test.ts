import assert from "node:assert/strict";
import test from "node:test";
import { buildDeclaredServiceTopology } from "../app/components/homelab/declaredServiceTopology";
import { parseHomelabCatalogV2 } from "../lib/homelabCatalogV2";
import { projectHomelabCatalogV2 } from "../lib/homelabCatalogV2Projection";

function entity(
	kind: "Component" | "Resource" | "API",
	namespace: string,
	name: string,
	spec: Record<string, unknown> = {},
) {
	return {
		apiVersion: "backstage.io/v1alpha1",
		kind,
		entityRef: `${kind.toLowerCase()}:${namespace}/${name}`,
		sourcePath: `apps/${name}/catalog-info.yaml`,
		metadata: { name },
		spec,
	};
}

function project(entities: ReturnType<typeof entity>[]) {
	const catalog = parseHomelabCatalogV2({
		schemaVersion: 2,
		model: "backstage",
		catalogRevision: `sha256:${"a".repeat(64)}`,
		entities,
	});
	assert.ok(catalog);
	return projectHomelabCatalogV2(catalog);
}

function idsByRef(output: ReturnType<typeof project>) {
	return new Map(
		output.services.services.map((service) => [service.entityRef, service.id]),
	);
}

test("service, node and edge identities are full entity refs, never slugs", () => {
	const output = project([
		entity("Component", "default", "nexus", {
			dependsOn: ["resource:default/postgres"],
		}),
		entity("Resource", "default", "postgres"),
	]);
	assert.deepEqual(
		output.services.services.map((service) => service.id).sort(),
		["component:default/nexus", "resource:default/postgres"],
	);
	assert.deepEqual(output.topology.nodes.map((node) => node.id).sort(), [
		"component:default/nexus",
		"resource:default/postgres",
	]);
	assert.deepEqual(
		output.topology.relations.map(({ source, target }) => [source, target]),
		[["component:default/nexus", "resource:default/postgres"]],
	);
	// Icons stay a local presentation mapping keyed by the entity name.
	assert.match(
		String(output.services.services[1]?.iconSrc),
		/^assets\/selfh-icons\//,
	);
});

test("duplicate names across namespaces are invalid catalog data", () => {
	const entities = [
		entity("Component", "default", "api"),
		entity("Component", "edge", "api"),
	];
	assert.equal(
		parseHomelabCatalogV2({
			schemaVersion: 2,
			model: "backstage",
			catalogRevision: `sha256:${"a".repeat(64)}`,
			entities,
		}),
		null,
	);
});

test("duplicate service names across Backstage kinds are rejected", () => {
	const entities = [
		entity("Component", "default", "foo"),
		entity("Resource", "default", "foo"),
	];
	assert.equal(
		parseHomelabCatalogV2({
			schemaVersion: 2,
			model: "backstage",
			catalogRevision: `sha256:${"a".repeat(64)}`,
			entities,
		}),
		null,
	);
});

test("service IDs and graph relations are independent of source entity order", () => {
	const entities = [
		entity("Component", "default", "frontend", {
			dependsOn: ["resource:default/postgres"],
		}),
		entity("Resource", "default", "postgres"),
		entity("API", "default", "service-api"),
	];
	const one = project(entities);
	const two = project([...entities].reverse());
	assert.deepEqual(idsByRef(one), idsByRef(two));
	assert.deepEqual(one.topology.relations, two.topology.relations);
});

test("scalar subcomponentOf builds the parent partOf graph edge", () => {
	const output = project([
		entity("Component", "default", "frontend", {
			subcomponentOf: "component:default/backend",
		}),
		entity("Component", "default", "backend"),
	]);
	assert.deepEqual(output.topology.relations, [
		{
			source: "component:default/frontend",
			target: "component:default/backend",
			type: "partOf",
			strength: "required",
			evidence: [],
		},
	]);
});

test("relation order remains stable when upstream changes entity order", () => {
	const entries = [
		entity("Component", "default", "frontend", {
			dependsOn: ["resource:default/cache", "resource:default/postgres"],
		}),
		entity("Resource", "default", "cache"),
		entity("Resource", "default", "postgres"),
		entity("Component", "default", "backend", {
			dependsOn: ["resource:default/postgres"],
		}),
	];
	const normal = project(entries);
	const reversed = project([...entries].reverse());
	assert.deepEqual(normal.topology.relations, reversed.topology.relations);
	assert.deepEqual(
		normal.topology.relations.map((relation) => relation.source),
		[
			"component:default/backend",
			"component:default/frontend",
			"component:default/frontend",
		],
	);
});

test("different names that normalize to the same service-card slug are rejected", () => {
	const entities = [
		entity("Component", "default", "a.b"),
		entity("Resource", "default", "a_b"),
	];
	assert.equal(
		parseHomelabCatalogV2({
			schemaVersion: 2,
			model: "backstage",
			catalogRevision: `sha256:${"a".repeat(64)}`,
			entities,
		}),
		null,
	);
});

test("Backstage v2 card projection retains reviewed lifecycle and criticality without endpoints", () => {
	const component = {
		...entity("Component", "default", "auth", {
			type: "service",
			lifecycle: "production",
		}),
		metadata: {
			name: "auth",
			title: "Authentication",
			tags: ["security", "nist-protect"],
			labels: {
				"albandrieu.com/operational-criticality": "high",
				"albandrieu.com/business-criticality": "critical",
			},
		},
	};
	const output = project([component]);
	const card = output.services.services[0];
	assert.equal(card?.entityRef, "component:default/auth");
	assert.equal(card?.catalogEntityKind, "Component");
	assert.equal(card?.lifecycle, "production");
	assert.equal(card?.criticality, "high");
	assert.equal(card?.businessCriticality, "critical");
	assert.equal(card?.endpointEnabled, false);
	assert.equal(card?.endpointUrl, undefined);
	assert.equal(card?.internalHost, undefined);
	assert.equal(output.topology.nodes[0]?.id, card?.entityRef);
});

test("declared-only fallback retains identity and revision without invented edges", () => {
	const { services, topology } = project([
		entity("Component", "default", "api", {
			dependsOn: ["resource:default/postgres"],
		}),
		entity("Resource", "default", "postgres"),
	]);
	assert.equal(topology.relations.length, 1);
	const fallback = buildDeclaredServiceTopology(services);
	assert.equal(fallback.version, 2);
	assert.equal(fallback.catalogRevision, services.catalogRevision);
	assert.equal(fallback.name, "Backstage v2 — declared services only");
	assert.deepEqual(fallback.relations, []);
	assert.deepEqual(
		fallback.nodes.map((node) => node.id),
		services.services.map((service) => service.entityRef),
	);
	assert.ok(
		fallback.nodes.every(
			(node) => !("url" in node) && !("internalUrl" in node),
		),
	);
});

test("declared-only fallback is conservative for missing optional metadata", () => {
	const fallback = buildDeclaredServiceTopology({
		catalogRevision: "v2-sha",
		services: [
			{
				name: "Private API",
				entityRef: "api:default/private",
				endpointUrl: "https://private.example.invalid",
			},
		],
	});
	assert.equal(fallback.catalogRevision, "v2-sha");
	assert.deepEqual(fallback.nodes[0], {
		id: "api:default/private",
		name: "Private API",
		kind: "service",
		category: "other",
		criticality: undefined,
	});
	assert.deepEqual(fallback.relations, []);
});

test("the declared operational state reaches the projected service, for coverage", () => {
	const off = entity("Component", "default", "garage");
	(off.metadata as Record<string, unknown>).labels = {
		"albandrieu.com/operational-state": "disabled",
	};
	const output = project([off, entity("Component", "default", "nexus")]);
	const state = new Map(
		output.services.services.map((s) => [s.entityRef, s.operationalState]),
	);
	assert.equal(state.get("component:default/garage"), "disabled");
	assert.equal(state.get("component:default/nexus"), undefined);
});
