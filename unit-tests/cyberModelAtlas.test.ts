import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
	type CyberModel,
	cyberAxes,
	evidenceCoverage,
	matchesAccess,
	pointOnRadar,
	quadrant,
	quadrants,
} from "../lib/cyberModelAtlas";

const read = (file: string) =>
	JSON.parse(readFileSync(new URL(file, import.meta.url), "utf8"));
const profiles = read("../data/security/atlas/cyber-model-profiles.json");
const forecast = read("../data/security/atlas/forecast-cyber-models.json");
const models = profiles.models as CyberModel[];

test("all specialized models retain reviewed provenance and Forecast presence", () => {
	assert.equal(new Set(models.map((model) => model.id)).size, models.length);
	assert.deepEqual(
		models
			.filter((model) => model.scope === "specialized")
			.map((model) => model.name)
			.sort(),
		forecast.specialized.map((model: CyberModel) => model.name).sort(),
	);
	for (const model of models) {
		const original = forecast.specialized.find(
			(entry: { name: string; cyberScoreAvailable: boolean | null }) =>
				entry.name === model.name,
		);
		if (original)
			assert.equal(model.forecastScoreAvailable, original.cyberScoreAvailable);
		else
			assert.ok(
				forecast.comparators.some(
					(entry: CyberModel) => entry.name === model.name,
				),
			);
		assert.equal(new URL(model.source).protocol, "https:");
		assert.equal(new URL(model.licenseSource).protocol, "https:");
		assert.equal(
			new Set(model.domains.map((domain) => domain.axis)).size,
			model.domains.length,
		);
		for (const domain of model.domains) {
			assert.ok(cyberAxes.includes(domain.axis));
			assert.ok(["declared", "evaluated"].includes(domain.level));
			assert.ok(domain.evidence.length > 0);
			assert.equal(new URL(domain.source).protocol, "https:");
		}
	}
});

test("matrix and license filters use evidence, not imputed scores", () => {
	assert.equal(
		models.filter((model) => matchesAccess(model, "all")).length,
		models.length,
	);
	const local = models.filter((model) => matchesAccess(model, "local"));
	assert.ok(local.some((model) => model.name === "Foundation-Sec-8B"));
	assert.ok(local.every((model) => model.access !== "restricted"));
	const permissive = models.filter((model) =>
		matchesAccess(model, "permissive"),
	);
	assert.deepEqual(permissive.map((model) => model.id).sort(), [
		"cyberpal-2-0-20b",
		"mist-8b",
		"qwen-3-8-27b",
	]);
	for (const model of models) {
		const counts = evidenceCoverage(model);
		assert.ok(
			counts.evaluated <= counts.documented &&
				counts.documented <= cyberAxes.length,
		);
		assert.ok(quadrants.includes(quadrant(model)));
	}
	for (let index = 0; index < cyberAxes.length; index++) {
		const point = pointOnRadar(index, 2);
		assert.ok(Math.abs(Math.hypot(point.x - 180, point.y - 180) - 144) < 1e-8);
	}
});

test("benchmark table and both language catalogs cover the same evidence domains", () => {
	assert.equal(
		new Set(profiles.benchmarks.map((item: { id: string }) => item.id)).size,
		profiles.benchmarks.length,
	);
	for (const locale of ["en", "fr"]) {
		const copy = read(`../messages/security/${locale}.json`).atlasModelsPage;
		assert.deepEqual(
			Object.keys(copy.explorer.axes).sort(),
			[...cyberAxes].sort(),
		);
		assert.deepEqual(
			Object.keys(copy.explorer.quadrants).sort(),
			[...quadrants].sort(),
		);
		for (const b of profiles.benchmarks) {
			assert.equal(new URL(b.source).protocol, "https:");
			assert.ok(copy.benchmarkMetrics[b.id]);
			assert.ok(copy.benchmarkDomains[b.axis]);
		}
	}
});
