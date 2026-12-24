import assert from "node:assert/strict";
import test from "node:test";
import {
	parsePublicHomelabCatalogPayload,
	readPublicCatalogCache,
	writePublicCatalogCache,
} from "../lib/homelabPublicBrowserCache.ts";

const REVISION = `sha256:${"a".repeat(64)}`;

function fixture() {
	const services = [
		{
			id: "component:default/grafana",
			entityRef: "component:default/grafana",
			name: "Grafana",
			kind: "service",
			category: "monitoring",
			criticality: "high",
			endpointEnabled: false,
		},
		{
			id: "resource:metrics/prometheus",
			entityRef: "resource:metrics/prometheus",
			name: "Prometheus",
			kind: "database",
			category: "monitoring",
			endpointEnabled: false,
		},
	];
	const catalog = { version: 2, catalogRevision: REVISION, services };
	const topology = {
		version: 2,
		catalogRevision: REVISION,
		name: "Declared services",
		nodes: services
			.map(({ id, name, kind, category, criticality }) => ({
				id,
				name,
				kind,
				category,
				...(criticality ? { criticality } : {}),
			}))
			.reverse(),
		relations: [
			{
				source: services[0].id,
				target: services[1].id,
				type: "dependsOn",
				strength: "required",
				evidence: [],
			},
		],
	};
	const values = new Map();
	const storage = {
		values,
		getItem: (key) => values.get(key) ?? null,
		setItem: (key, value) => values.set(key, value),
		removeItem: (key) => values.delete(key),
	};
	return { catalog, topology, storage };
}

function assertCatalogOnly(result, catalog) {
	assert.ok(result);
	assert.equal(result.topology, null);
	assert.deepEqual(result.catalog, catalog);
}

test("SERVICE card/graph parity uses full refs, not node order", () => {
	const { catalog, topology, storage } = fixture();
	const live = parsePublicHomelabCatalogPayload({ ...catalog, topology });
	assert.equal(writePublicCatalogCache(storage, catalog, topology, 1000), true);
	const cached = readPublicCatalogCache(storage, 1001);
	assert.deepEqual(cached, live);
	assert.equal(cached.topology.catalogRevision, catalog.catalogRevision);
	assert.deepEqual(cached.topology.nodes, topology.nodes);
	assert.deepEqual(cached.topology.relations, topology.relations);
});

for (const [field, value] of [
	["name", "Different title"],
	["kind", "database"],
	["category", "security"],
	["criticality", "low"],
	["criticality", undefined],
]) {
	test(`SERVICE rejects graph ${field}=${value} live and cached`, () => {
		const { catalog, topology, storage } = fixture();
		assert.equal(
			writePublicCatalogCache(storage, catalog, topology, 1000),
			true,
		);
		const [[key, serialized]] = storage.values.entries();
		const poisoned = JSON.parse(serialized);
		poisoned.data.topology.nodes[1][field] = value;
		storage.values.set(key, JSON.stringify(poisoned));
		assertCatalogOnly(readPublicCatalogCache(storage, 1001), catalog);

		topology.nodes[1][field] = value;
		assertCatalogOnly(
			parsePublicHomelabCatalogPayload({ ...catalog, topology }),
			catalog,
		);
		assert.equal(
			writePublicCatalogCache(storage, catalog, topology, 1000),
			true,
		);
		assertCatalogOnly(readPublicCatalogCache(storage, 1001), catalog);
	});
}

test("SERVICE rejects graph-only criticality", () => {
	const { catalog, topology } = fixture();
	topology.nodes[0].criticality = "critical";
	assertCatalogOnly(
		parsePublicHomelabCatalogPayload({ ...catalog, topology }),
		catalog,
	);
});

test("SERVICE rejects mismatched graph refs or revisions", () => {
	for (const mismatch of ["namespace", "revision"]) {
		const { catalog, topology, storage } = fixture();
		if (mismatch === "namespace") {
			topology.nodes[0].id = "resource:other/prometheus";
		} else {
			topology.catalogRevision = `sha256:${"b".repeat(64)}`;
		}
		assertCatalogOnly(
			parsePublicHomelabCatalogPayload({ ...catalog, topology }),
			catalog,
		);
		assert.equal(
			writePublicCatalogCache(storage, catalog, topology, 1000),
			true,
		);
		assertCatalogOnly(readPublicCatalogCache(storage, 1001), catalog);
	}
});
