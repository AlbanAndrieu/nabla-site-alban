import assert from "node:assert/strict";
import test from "node:test";
import { writePublicHealthCache } from "../lib/homelabPublicBrowserCache.ts";
import { siteHealthCoverage } from "../lib/siteHealthCoverage.ts";
import {
	hasCurrentSiteHealth,
	parseSiteHealthV2,
	siteHealthIndex,
	siteHealthObservationIndex,
	TRUENAS_RELAY_FRESH_SECONDS,
} from "../lib/siteHealthV2.ts";

const REVISION = "sha256:" + "a".repeat(64);
const REF = "component:default/service";
const sources = ["fastapi-board", "truenas-relay", "public-http"] as const;

for (const source of sources) {
	for (const freshness of ["fresh", "stale"] as const) {
		test(`pending hides ${freshness} ${source} evidence from card indexes`, () => {
			const health = parseSiteHealthV2({
				schemaVersion: 2,
				model: "backstage-health",
				catalogRevision: REVISION,
				boardState: "pending",
				services: [{ entityRef: REF, state: "ok" }],
				observations: [
					{
						entityRef: REF,
						state: "ok",
						source,
						freshness,
						ageSeconds:
							freshness === "fresh" ? 1 : TRUENAS_RELAY_FRESH_SECONDS,
					},
				],
			});
			assert.ok(health);
			const before = JSON.stringify(health);
			assert.equal(hasCurrentSiteHealth(health), false);
			assert.equal(siteHealthIndex(health, REVISION).size, 0);
			const coverage = siteHealthCoverage(health, REVISION, health.services);
			assert.equal(coverage.status, "pending");
			assert.equal(coverage.confirmed, 0);
			assert.equal(coverage.historical, 0);
			assert.equal(siteHealthObservationIndex(health, REVISION).size, 0);
			assert.equal(JSON.stringify(health), before);
		});
	}
}

test("direct pending callers cannot publish or cache previously fresh evidence", () => {
	const current = parseSiteHealthV2({
		schemaVersion: 2,
		model: "backstage-health",
		catalogRevision: REVISION,
		boardState: "fresh",
		services: [{ entityRef: REF, state: "ok" }],
		observations: [
			{
				entityRef: REF,
				state: "ok",
				source: "fastapi-board",
				freshness: "fresh",
			},
		],
	});
	assert.ok(current);
	assert.equal(siteHealthObservationIndex(current, REVISION).size, 1);
	assert.equal(siteHealthIndex(current, REVISION).get(REF), "ok");
	const pending = { ...current, boardState: "pending" as const };
	const values = new Map<string, string>();
	const storage = {
		getItem: (key: string) => values.get(key) ?? null,
		setItem: (key: string, value: string) => {
			values.set(key, value);
		},
		removeItem: (key: string) => {
			values.delete(key);
		},
	};
	assert.equal(writePublicHealthCache(storage, pending, 1000), false);
	assert.equal(values.size, 0);
	assert.equal(siteHealthIndex(pending, REVISION).size, 0);
	assert.equal(siteHealthObservationIndex(pending, REVISION).size, 0);
	assert.equal(siteHealthIndex(current, REVISION).get(REF), "ok");
});
