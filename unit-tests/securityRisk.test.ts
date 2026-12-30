import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { illustrativeRisk, RISK_LEVELS } from "../lib/securityRisk";

test("illustrative risk matrix covers all 25 cells and is monotonic", () => {
	for (const likelihood of RISK_LEVELS) {
		for (const impact of RISK_LEVELS) {
			const { score, band } = illustrativeRisk(likelihood, impact);
			assert.equal(score, likelihood * impact);
			assert.equal(
				band,
				score >= 17
					? "critical"
					: score >= 10
						? "high"
						: score >= 5
							? "moderate"
							: "low",
			);
			assert.deepEqual(illustrativeRisk(impact, likelihood), { score, band });
		}
	}
	assert.deepEqual(illustrativeRisk(4, 5), { score: 20, band: "critical" });
	assert.deepEqual(illustrativeRisk(2, 5), { score: 10, band: "high" });
	assert.deepEqual(illustrativeRisk(1, 5), { score: 5, band: "moderate" });
});

function paths(value: unknown, prefix = ""): string[] {
	if (typeof value === "string") {
		assert.ok(value.trim(), prefix);
		return [prefix];
	}
	assert.ok(value && typeof value === "object", prefix);
	return Object.entries(value)
		.flatMap(([key, child]) => paths(child, prefix ? `${prefix}.${key}` : key))
		.sort();
}

test("risk and CTEM educational copy has complete bilingual key parity", async () => {
	const copies = await Promise.all(
		["en", "fr"].map(async (locale) =>
			JSON.parse(
				await readFile(
					new URL(`../messages/security/${locale}.json`, import.meta.url),
					"utf8",
				),
			),
		),
	);
	const [en, fr] = copies;
	assert.deepEqual(paths(en.riskPage), paths(fr.riskPage));
	assert.deepEqual(paths(en.ctemPage.education), paths(fr.ctemPage.education));
	for (const copy of copies) {
		assert.equal(Object.keys(copy.riskPage.concepts).length, 19);
		assert.equal(Object.keys(copy.riskPage.treatments).length, 4);
		assert.equal(Object.keys(copy.ctemPage.education.families).length, 6);
		assert.ok(copy.securityNav.risk);
	}
});
