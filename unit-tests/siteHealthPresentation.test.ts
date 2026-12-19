import assert from "node:assert/strict";
import test from "node:test";
import {
	countHealthStates,
	displayState,
	filterArchitectureCatalog,
	indexHealth,
} from "../app/[locale]/architecture/architectureTopologyFilters";
import type { HomelabServicesCatalog } from "../lib/homelabServices";
import {
	formatObservationAge,
	siteHealthDisplayIndex,
	summarizeSiteHealthDisplay,
} from "../lib/siteHealthPresentation";
import {
	markSiteHealthStale,
	parseSiteHealthV2,
	siteHealthIndex,
} from "../lib/siteHealthV2";

const REVISION = `sha256:${"c".repeat(64)}`;
const ref = (name: string) => `component:default/${name}`;

// Créneau hors relais : tableau périmé, relais TrueNAS stale, HTTP public frais.
const BETWEEN_RELAY_SLOTS = {
	schemaVersion: 2,
	model: "backstage-health",
	catalogRevision: REVISION,
	boardState: "stale",
	services: [
		{ entityRef: ref("grafana"), state: "ok" },
		{ entityRef: ref("vault"), state: "fail" },
		{ entityRef: ref("blog"), state: "unknown" },
		{ entityRef: ref("legacy"), state: "unknown", reason: "retired" },
		{ entityRef: ref("next"), state: "unknown", reason: "planned" },
		{ entityRef: ref("lonely"), state: "unknown" },
		{ entityRef: ref("odd"), state: "unknown", reason: "exploded" },
	],
	observations: [
		{
			entityRef: ref("grafana"),
			state: "ok",
			source: "truenas-relay",
			freshness: "stale",
			ageSeconds: 8350,
		},
		{
			entityRef: ref("vault"),
			state: "fail",
			source: "truenas-relay",
			freshness: "stale",
			ageSeconds: 8350,
		},
		{
			entityRef: ref("blog"),
			state: "ok",
			source: "public-http",
			freshness: "fresh",
			ageSeconds: 40,
		},
		// Même un service retiré garde son cycle de vie plutôt qu'un STALE.
		{
			entityRef: ref("legacy"),
			state: "ok",
			source: "truenas-relay",
			freshness: "stale",
			ageSeconds: 9000,
		},
	],
};

const parsed = () => {
	const health = parseSiteHealthV2(BETWEEN_RELAY_SLOTS);
	assert.ok(health);
	return health;
};

test("reason amont : valeur valide gardée, invalide ou absente ignorée", () => {
	const health = parsed();
	const reasons = Object.fromEntries(
		health.services.map((s) => [s.entityRef, s.reason]),
	);
	assert.equal(reasons[ref("legacy")], "retired");
	assert.equal(reasons[ref("odd")], undefined);
	assert.equal(reasons[ref("lonely")], undefined);
	// Une reason n'accompagne qu'un UNKNOWN amont.
	const withOk = parseSiteHealthV2({
		...BETWEEN_RELAY_SLOTS,
		services: [{ entityRef: ref("grafana"), state: "ok", reason: "retired" }],
		observations: undefined,
	});
	assert.equal(withOk?.services[0].reason, undefined);
	// Le cycle de vie survit au déclassement client.
	assert.equal(markSiteHealthStale(health).services[3].reason, "retired");
});

test("relais stale : STALE avec dernier état et âge, jamais ok", () => {
	const health = parsed();
	assert.equal(
		siteHealthIndex(health, REVISION).get(ref("grafana")),
		undefined,
	);
	const display = siteHealthDisplayIndex(health, REVISION);
	assert.deepEqual(display.get(ref("grafana")), {
		state: "stale",
		freshness: "stale",
		lastState: "ok",
		ageSeconds: 8350,
		observedAgeSeconds: 8350,
	});
	assert.equal(display.get(ref("vault"))?.lastState, "fail");
	const index = indexHealth(null, health, REVISION);
	assert.equal(displayState(ref("grafana"), index), "stale");
	assert.equal(displayState(ref("vault"), index), "stale");
	for (const service of health.services)
		assert.notEqual(displayState(service.entityRef, index), "ok");
});

test("UNKNOWN restant : raison amont, sinon raison dérivée certaine", () => {
	const display = siteHealthDisplayIndex(parsed(), REVISION);
	assert.equal(display.get(ref("legacy"))?.state, "unknown");
	assert.equal(display.get(ref("legacy"))?.reason, "retired");
	assert.equal(display.get(ref("blog"))?.reason, "public_only");
	assert.equal(display.get(ref("lonely"))?.reason, "no_observation");
	assert.equal(display.get(ref("odd"))?.reason, "no_observation");
	// Onglet suspendu : observations effacées, aucune raison dérivée inventée.
	const suspended = siteHealthDisplayIndex(
		markSiteHealthStale(parsed()),
		REVISION,
	);
	assert.equal(suspended.get(ref("lonely"))?.reason, "unpublished");
	assert.equal(
		siteHealthDisplayIndex(parsed(), `sha256:${"d".repeat(64)}`).size,
		0,
	);
});

test("DOWN frais reste fail, distinct de STALE et UNKNOWN", () => {
	const health = parseSiteHealthV2({
		...BETWEEN_RELAY_SLOTS,
		boardState: "fresh",
		observations: [
			{
				entityRef: ref("vault"),
				state: "fail",
				source: "fastapi-board",
				freshness: "fresh",
				ageSeconds: 30,
			},
		],
	});
	const display = siteHealthDisplayIndex(health, REVISION);
	assert.deepEqual(display.get(ref("vault")), {
		state: "fail",
		freshness: "fresh",
		observedAgeSeconds: 30,
	});
});

test("services retirés et planifiés masqués par défaut, comptes par état et fraîcheur", () => {
	const health = parsed();
	const catalog: HomelabServicesCatalog = {
		version: 2,
		catalogRevision: REVISION,
		services: health.services.map((s) => ({
			id: s.entityRef,
			name: s.entityRef.split("/")[1],
			entityRef: s.entityRef,
		})),
	};
	const index = indexHealth(null, health, REVISION);
	const summary = summarizeSiteHealthDisplay(
		index.display,
		catalog.services.map((s) => s.id),
	);
	assert.deepEqual(summary, {
		freshness: { fresh: 0, stale: 3, unavailable: 4 },
		inactive: 2,
		latestAgeSeconds: 40,
	});
	const hiddenRefs = new Set([ref("legacy"), ref("next")]);
	const visible = filterArchitectureCatalog(catalog, {
		healthIndex: index,
		presentation: new Map(),
		healthFilter: "all",
		groupFilter: "all",
		searchQuery: "",
		hiddenRefs,
	});
	assert.deepEqual(
		visible.services.map((s) => s.name),
		["grafana", "vault", "blog", "lonely", "odd"],
	);
	assert.deepEqual(countHealthStates(visible.services, index), {
		ok: 0,
		warn: 0,
		fail: 0,
		stale: 2,
		unknown: 3,
		scheduled: 0,
	});
	const staleOnly = filterArchitectureCatalog(catalog, {
		healthIndex: index,
		presentation: new Map(),
		healthFilter: "stale",
		groupFilter: "all",
		searchQuery: "",
	});
	assert.deepEqual(
		staleOnly.services.map((s) => s.name),
		["grafana", "vault"],
	);
});

test("aucune donnée OWNER, IP privée ou URL interne dans la projection présentée", () => {
	const health = parseSiteHealthV2({
		...BETWEEN_RELAY_SLOTS,
		internalHost: "172.17.0.24",
		services: BETWEEN_RELAY_SLOTS.services.map((s) => ({
			...s,
			url: "http://192.168.1.10:8080/",
			reason: s.reason ?? "https://truenas.internal/api",
			token: "SECRET",
		})),
		observations: BETWEEN_RELAY_SLOTS.observations.map((o) => ({
			...o,
			probeUrl: "http://10.0.0.5/health",
			detail: "OWNER only",
		})),
	});
	assert.ok(health);
	const serialized = JSON.stringify({
		health,
		display: [...siteHealthDisplayIndex(health, REVISION)],
	});
	assert.doesNotMatch(
		serialized,
		/\b(?:10|127|172\.(?:1[6-9]|2\d|3[01])|192\.168)\.\d+\.\d+|https?:|\.internal|SECRET|OWNER|token|probeUrl/i,
	);
});

test("âge lisible FR/EN", () => {
	assert.equal(formatObservationAge(30), "30 s");
	assert.equal(formatObservationAge(240), "4 min");
	assert.equal(formatObservationAge(8350), "2 h 19 min");
	assert.equal(formatObservationAge(7200), "2 h");
});
