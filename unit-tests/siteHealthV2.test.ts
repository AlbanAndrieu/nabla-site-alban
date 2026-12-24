import assert from "node:assert/strict";
import test from "node:test";
import {
	hasCurrentSiteHealth,
	markSiteHealthStale,
	parseSiteHealthV2,
	siteHealthIndex,
	siteHealthObservationIndex,
	TRUENAS_RELAY_FRESH_SECONDS,
} from "../lib/siteHealthV2.ts";

const REVISION = "sha256:" + "a".repeat(64);
const DTO = {
	schemaVersion: 2,
	model: "backstage-health",
	catalogRevision: REVISION,
	boardState: "fresh",
	services: [
		{ entityRef: "component:default/garage", state: "ok" },
		{ entityRef: "resource:default/postgres", state: "unknown" },
	],
} as const;

test("site v2 machine health is accepted only with matching revision", () => {
	const parsed = parseSiteHealthV2(DTO);
	assert.ok(parsed);
	assert.equal(parsed.schemaVersion, 2);
	assert.equal(
		siteHealthIndex(parsed, REVISION).get("component:default/garage"),
		"ok",
	);
	assert.equal(siteHealthIndex(parsed, "sha256:" + "b".repeat(64)).size, 0);
});

test("stale board cannot claim service health and duplicate refs are denied", () => {
	const stale = parseSiteHealthV2({ ...DTO, boardState: "stale" });
	assert.ok(stale);
	assert.equal(stale.services[0].state, "unknown");
	assert.equal(siteHealthIndex(stale, REVISION).size, 0);
	assert.equal(parseSiteHealthV2({ ...DTO, model: "backstage" }), null);
	assert.equal(
		parseSiteHealthV2({
			...DTO,
			services: [DTO.services[0], DTO.services[0]],
		}),
		null,
	);
});

test("extra operational data is never preserved in the status projection", () => {
	const parsed = parseSiteHealthV2({
		...DTO,
		internalHost: "172.17.0.24",
		services: [
			{ ...DTO.services[0], url: "https://private.invalid", token: "SECRET" },
		],
	});
	assert.ok(parsed);
	const serialized = JSON.stringify(parsed);
	assert.doesNotMatch(
		serialized,
		/SECRET|internalHost|private\.invalid|172\.17/,
	);
});

test("Backstage v2 health recognizes dot and underscore canonical references", () => {
	const parsed = parseSiteHealthV2({
		...DTO,
		services: [
			{ entityRef: "component:team_ops/service.v2", state: "ok" },
			{ entityRef: "resource:default/garage_admin", state: "warn" },
			{ entityRef: "api:default/service-api", state: "unknown" },
		],
	});
	assert.ok(parsed);
	const indexed = siteHealthIndex(parsed, REVISION);
	assert.equal(indexed.get("component:team_ops/service.v2"), "ok");
	assert.equal(indexed.get("resource:default/garage_admin"), "warn");
});

test("malformed SERVICE entity refs and non-string health values fail closed", () => {
	for (const entityRef of [
		"component:default/../secret",
		"component:default/name with spaces",
		"component:default/name/child",
		"component:/missing-namespace",
		`component:default/${"a".repeat(64)}`,
		"system:default/platform",
	]) {
		assert.equal(
			parseSiteHealthV2({
				...DTO,
				services: [{ entityRef, state: "ok" }],
			}),
			null,
			entityRef,
		);
	}
	assert.equal(
		parseSiteHealthV2({
			...DTO,
			services: [
				{
					entityRef: "component:default/service",
					state: { toString: () => "ok" },
				},
			],
		}),
		null,
	);
	assert.equal(
		parseSiteHealthV2({
			...DTO,
			boardState: { toString: () => "fresh" },
		}),
		null,
	);
});

test("ambiguous FastAPI name-only health across Backstage namespaces fails closed", () => {
	const parsed = parseSiteHealthV2({
		...DTO,
		services: [
			{ entityRef: "component:default/api", state: "ok" },
			{ entityRef: "component:edge/api", state: "ok" },
			{ entityRef: "resource:default/database", state: "warn" },
		],
	});
	assert.ok(parsed);
	const indexed = siteHealthIndex(parsed, REVISION);
	assert.equal(indexed.get("component:default/api"), "unknown");
	assert.equal(indexed.get("component:edge/api"), "unknown");
	assert.equal(indexed.get("resource:default/database"), "warn");
});

test("different Backstage kinds with the same name cannot inherit each other's probes", () => {
	const parsed = parseSiteHealthV2({
		...DTO,
		services: [
			{ entityRef: "component:default/redis", state: "ok" },
			{ entityRef: "resource:default/redis", state: "fail" },
		],
	});
	assert.ok(parsed);
	const indexed = siteHealthIndex(parsed, REVISION);
	assert.equal(indexed.get("component:default/redis"), "unknown");
	assert.equal(indexed.get("resource:default/redis"), "unknown");
});

test("stale SERVICE health preserves IDs, not previous statuses", () => {
	const current = parseSiteHealthV2(DTO);
	assert.ok(current);
	const before = JSON.stringify(current);
	const stale = markSiteHealthStale(current);
	assert.equal(stale.boardState, "stale");
	assert.equal(stale.catalogRevision, REVISION);
	assert.deepEqual(
		stale.services.map((service) => service.entityRef),
		current.services.map((service) => service.entityRef),
	);
	assert.ok(stale.services.every((service) => service.state === "unknown"));
	assert.equal(siteHealthIndex(stale, REVISION).size, 0);
	assert.equal(JSON.stringify(current), before);
});

test("fresh per-ref evidence survives a stale aggregate but history never drives health", () => {
	const parsed = parseSiteHealthV2({
		...DTO,
		boardState: "stale",
		services: [DTO.services[0], { ...DTO.services[1], state: "fail" }],
		observations: [
			{
				...DTO.services[0],
				source: "fastapi-board",
				freshness: "fresh",
				ageSeconds: 60,
			},
			{
				...DTO.services[1],
				state: "fail",
				source: "truenas-relay",
				freshness: "stale",
				ageSeconds: 4500,
			},
			{
				...DTO.services[1],
				state: "ok",
				source: "public-http",
				freshness: "fresh",
				token: "SECRET",
			},
		],
	});
	assert.ok(parsed);
	assert.equal(hasCurrentSiteHealth(parsed), true);
	assert.equal(
		siteHealthIndex(parsed, REVISION).get(DTO.services[0].entityRef),
		"ok",
	);
	assert.equal(
		siteHealthIndex(parsed, REVISION).get(DTO.services[1].entityRef),
		"unknown",
	);
	assert.equal(
		siteHealthObservationIndex(parsed, REVISION).get(DTO.services[1].entityRef)
			?.length,
		2,
	);
	assert.equal(siteHealthObservationIndex(parsed, "other").size, 0);
	assert.doesNotMatch(JSON.stringify(parsed), /SECRET/);
	const expired = markSiteHealthStale(parsed);
	assert.equal(hasCurrentSiteHealth(expired), false);
	assert.equal(siteHealthObservationIndex(expired, REVISION).size, 0);
});

test("new evidence is bounded, unique by source and never associates an undeclared ref", () => {
	const row = {
		...DTO.services[0],
		source: "truenas-relay",
		freshness: "fresh",
		ageSeconds: 1,
	};
	for (const observations of [
		[row, row],
		[{ ...row, entityRef: "component:default/not-declared" }],
		[{ ...row, source: "private-probe-url" }],
		[{ ...row, ageSeconds: -1 }],
	])
		assert.equal(parseSiteHealthV2({ ...DTO, observations }), null);
	const publicOnly = parseSiteHealthV2({
		...DTO,
		observations: [{ ...row, source: "public-http" }],
	});
	assert.ok(publicOnly);
	assert.equal(
		siteHealthIndex(publicOnly, REVISION).get(row.entityRef),
		"unknown",
	);
});

test("typed direct callers cannot promote stale or unsupported verdicts", () => {
	const legacy = parseSiteHealthV2(DTO);
	assert.ok(legacy);
	const unsupported = {
		...legacy,
		boardState: "stale" as const,
		observations: [],
	};
	assert.equal(hasCurrentSiteHealth(unsupported), false);
	assert.equal(siteHealthIndex(unsupported, REVISION).size, 0);
	const unsupportedFresh = { ...unsupported, boardState: "fresh" as const };
	assert.equal(
		siteHealthIndex(unsupportedFresh, REVISION).get(DTO.services[0].entityRef),
		"unknown",
	);
	const relay = {
		...DTO.services[0],
		source: "truenas-relay" as const,
		freshness: "fresh" as const,
		ageSeconds: 4500,
	};
	const expired = { ...unsupported, observations: [relay] };
	assert.equal(hasCurrentSiteHealth(expired), false);
	const valid = {
		...unsupported,
		observations: [{ ...relay, ageSeconds: 4499 }],
	};
	assert.equal(hasCurrentSiteHealth(valid), true);
	assert.equal(siteHealthIndex(valid, REVISION).get(relay.entityRef), "ok");
});

test("relais horaire : le verdict du dernier créneau reste courant, pas au-delà", () => {
	// Cas live du 20/12 17:15 UTC : relais âgé de 1224 s, amont « stale ».
	const ref = (name: string) => `component:default/${name}`;
	const dto = (age: number) => ({
		...DTO,
		boardState: "stale",
		services: [
			{ entityRef: ref("grafana"), state: "unknown", reason: "stale_evidence" },
			{ entityRef: ref("emby"), state: "unknown", reason: "disabled" },
			{ entityRef: ref("twin"), state: "unknown", reason: "ambiguous" },
			{ entityRef: ref("lonely"), state: "unknown", reason: "no_evidence" },
		],
		observations: ["grafana", "emby", "twin"].map((name) => ({
			entityRef: ref(name),
			state: name === "emby" ? "warn" : "ok",
			source: "truenas-relay",
			freshness: "stale",
			ageSeconds: age,
		})),
	});
	const current = parseSiteHealthV2(dto(1224));
	assert.ok(current);
	const index = siteHealthIndex(current, REVISION);
	assert.equal(index.get(ref("grafana")), "ok");
	assert.equal(index.get(ref("emby")), "warn");
	assert.equal(index.get(ref("twin")), "unknown");
	assert.equal(index.get(ref("lonely")), "unknown");
	assert.equal(current.services[0].reason, undefined);
	// Un créneau manqué : la preuve redevient historique, jamais saine.
	const missed = parseSiteHealthV2(dto(TRUENAS_RELAY_FRESH_SECONDS));
	assert.ok(missed);
	assert.equal(
		siteHealthIndex(missed, REVISION).get(ref("grafana")),
		undefined,
	);
	assert.equal(missed.services[0].reason, "stale_evidence");
	// Un libellé amont « fresh » hors fenêtre reste refusé.
	assert.equal(
		parseSiteHealthV2({
			...dto(TRUENAS_RELAY_FRESH_SECONDS),
			observations: [
				{
					...dto(0).observations[0],
					freshness: "fresh",
					ageSeconds: TRUENAS_RELAY_FRESH_SECONDS,
				},
			],
		}),
		null,
	);
});
