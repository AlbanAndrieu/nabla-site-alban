import assert from "node:assert/strict";
import test from "node:test";
import { siteHealthCoverage } from "../lib/siteHealthCoverage.ts";
import {
	markSiteHealthStale,
	parseSiteHealthV2,
	TRUENAS_RELAY_FRESH_SECONDS,
} from "../lib/siteHealthV2.ts";

const REVISION = "sha256:" + "a".repeat(64);
const REF_A = "component:default/a";
const REF_B = "component:default/b";
const REF_C = "component:default/c";
const REF_D = "component:default/d";
const services = [REF_A, REF_B, REF_C, REF_D].map((entityRef) => ({
	entityRef,
}));

test("V2 coverage counts services and sources independently, not HTTP as health", () => {
	const health = parseSiteHealthV2({
		schemaVersion: 2,
		model: "backstage-health",
		catalogRevision: REVISION,
		boardState: "stale",
		services: [
			{ entityRef: REF_A, state: "ok" },
			{ entityRef: REF_B, state: "fail" },
			{ entityRef: REF_C, state: "ok" },
			{ entityRef: "resource:default/not-in-catalog", state: "ok" },
		],
		observations: [
			{
				entityRef: REF_A,
				state: "ok",
				source: "fastapi-board",
				freshness: "fresh",
			},
			{
				entityRef: REF_A,
				state: "ok",
				source: "truenas-relay",
				freshness: "fresh",
				ageSeconds: 100,
			},
			{
				entityRef: REF_B,
				state: "fail",
				source: "truenas-relay",
				freshness: "stale",
				ageSeconds: 5000,
			},
			{
				entityRef: REF_B,
				state: "ok",
				source: "public-http",
				freshness: "fresh",
			},
			{
				entityRef: REF_C,
				state: "fail",
				source: "public-http",
				freshness: "fresh",
			},
			{
				entityRef: "resource:default/not-in-catalog",
				state: "ok",
				source: "fastapi-board",
				freshness: "fresh",
			},
		],
	});
	assert.ok(health);
	assert.deepEqual(
		siteHealthCoverage(health, REVISION, [...services, services[0]]),
		{
			status: "matching",
			declared: 4,
			confirmed: 1,
			unknown: 3,
			fastapi: 1,
			truenas: 1,
			httpReachable: 1,
			httpUnreachable: 1,
			historical: 1,
			notRunning: 0,
		},
	);
	const mismatch = siteHealthCoverage(
		health,
		"sha256:" + "b".repeat(64),
		services,
	);
	assert.equal(mismatch.status, "revision-mismatch");
	assert.equal(mismatch.confirmed, 0);
	assert.equal(mismatch.fastapi, 0);
	assert.equal(mismatch.httpReachable, 0);
	assert.equal(
		siteHealthCoverage(markSiteHealthStale(health), REVISION, services)
			.confirmed,
		0,
	);
});

test("legacy and unavailable sources remain distinct", () => {
	const health = parseSiteHealthV2({
		schemaVersion: 2,
		model: "backstage-health",
		catalogRevision: REVISION,
		boardState: "fresh",
		services: [{ entityRef: REF_A, state: "scheduled" }],
	});
	assert.ok(health);
	const legacy = siteHealthCoverage(health, REVISION, services);
	assert.equal(legacy.status, "legacy");
	assert.equal(legacy.confirmed, 1);
	assert.equal(legacy.unknown, 3);
	assert.equal(
		siteHealthCoverage(null, REVISION, services).status,
		"unavailable",
	);
});

test("pending coverage never presents source rows as current", () => {
	const health = parseSiteHealthV2({
		schemaVersion: 2,
		model: "backstage-health",
		catalogRevision: REVISION,
		boardState: "pending",
		services: [{ entityRef: REF_A, state: "ok" }],
		observations: [
			{
				entityRef: REF_A,
				state: "ok",
				source: "fastapi-board",
				freshness: "fresh",
			},
		],
	});
	assert.ok(health);
	assert.deepEqual(siteHealthCoverage(health, REVISION, services), {
		status: "pending",
		declared: 4,
		confirmed: 0,
		unknown: 4,
		fastapi: 0,
		truenas: 0,
		httpReachable: 0,
		httpUnreachable: 0,
		historical: 0,
		notRunning: 0,
	});
	assert.equal(
		siteHealthCoverage(health, "sha256:" + "b".repeat(64), services).status,
		"revision-mismatch",
	);
});

test("both health surfaces share the same coverage component without polling", async () => {
	const { readFile } = await import("node:fs/promises");
	const source = (path: string) =>
		readFile(new URL(`../${path}`, import.meta.url), "utf8");
	const [block, architecture, summary] = await Promise.all([
		source("app/components/homelab/HomelabServicesBlock.tsx"),
		source("app/[locale]/architecture/ArchitectureTopologyView.tsx"),
		source("app/components/homelab/SiteHealthCoverage.tsx"),
	]);
	assert.match(
		block,
		/<SiteHealthCoverage\s+catalog=\{state.catalog\}\s+health=\{state.siteHealth\}/,
	);
	assert.match(
		architecture,
		/<SiteHealthCoverage\s+catalog=\{catalog\}\s+health=\{siteHealth\}/,
	);
	assert.doesNotMatch(
		summary,
		/fetch\(|setInterval|setTimeout|localStorage|sessionStorage/,
	);
});

test("V2 coverage sets aside declared-off services without a verdict, never an observed one", () => {
	const health = parseSiteHealthV2({
		schemaVersion: 2,
		model: "backstage-health",
		catalogRevision: REVISION,
		boardState: "fresh",
		services: [
			{ entityRef: REF_A, state: "ok" },
			{ entityRef: REF_B, state: "unknown" },
			{ entityRef: REF_C, state: "fail" },
		],
		observations: [REF_A, REF_C].map((entityRef) => ({
			entityRef,
			state: entityRef === REF_A ? "ok" : "fail",
			source: "fastapi-board",
			freshness: "fresh",
		})),
	});
	const declared = [
		{ entityRef: REF_A, operationalState: "disabled" }, // vu en marche : compté
		{ entityRef: REF_B, operationalState: "planned" }, // jamais observé : mis à part
		{ entityRef: REF_C, operationalState: "retired" }, // panne observée : comptée
		{ entityRef: REF_D, operationalState: "active" }, // actif sans preuve : inconnu
	];
	const coverage = siteHealthCoverage(health, REVISION, declared);
	assert.equal(coverage.declared, 4);
	assert.equal(coverage.notRunning, 1);
	assert.equal(coverage.confirmed, 2);
	assert.equal(coverage.unknown, 1);
});

for (const operationalState of ["active", "planned", "disabled", "retired"]) {
	for (const httpState of ["ok", "fail"]) {
		test(`coverage retains ${httpState} HTTP and relay history for ${operationalState} services after expiry`, () => {
			for (const ageSeconds of [
				TRUENAS_RELAY_FRESH_SECONDS - 1,
				TRUENAS_RELAY_FRESH_SECONDS,
				TRUENAS_RELAY_FRESH_SECONDS + 1,
			]) {
				const health = parseSiteHealthV2({
					schemaVersion: 2,
					model: "backstage-health",
					catalogRevision: REVISION,
					boardState: "stale",
					services: [
						{ entityRef: REF_A, state: "unknown" },
						{ entityRef: REF_B, state: "ok" },
					],
					observations: [
						{
							entityRef: REF_A,
							state: "ok",
							source: "truenas-relay",
							freshness: "stale",
							ageSeconds,
						},
						{
							entityRef: REF_A,
							state: httpState,
							source: "public-http",
							freshness: "fresh",
						},
						{
							entityRef: REF_B,
							state: "ok",
							source: "fastapi-board",
							freshness: "fresh",
						},
					],
				});
				assert.ok(health);
				const declared = [
					...services.map((service) => ({ ...service, operationalState })),
					{ entityRef: REF_A, operationalState },
				];
				const current = ageSeconds < TRUENAS_RELAY_FRESH_SECONDS;
				const confirmed = current ? 2 : 1;
				const notRunning =
					operationalState === "active" ? 0 : 2 + Number(!current);
				assert.deepEqual(siteHealthCoverage(health, REVISION, declared), {
					status: "matching",
					declared: 4,
					confirmed,
					unknown: 4 - confirmed - notRunning,
					fastapi: 1,
					truenas: Number(current),
					httpReachable: Number(httpState === "ok"),
					httpUnreachable: Number(httpState === "fail"),
					historical: Number(!current),
					notRunning,
				});
				const absent = siteHealthCoverage(health, REVISION, [
					{ entityRef: "component:other/a" },
				]);
				assert.equal(absent.confirmed, 0);
				assert.equal(absent.unknown, 1);
				assert.equal(
					absent.truenas +
						absent.httpReachable +
						absent.httpUnreachable +
						absent.historical,
					0,
				);
			}
		});
	}
}
