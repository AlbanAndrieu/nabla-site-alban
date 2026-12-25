import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { minimizeZapReport } from "../scripts/security/minimize-zap-report.mjs";
import { normalizeZapSafeReport } from "../scripts/security/normalize-zap-safe-report.mjs";

const program = new URL(
	"../scripts/security/normalize-zap-safe-report.mjs",
	import.meta.url,
).pathname;

const rawAlban = {
	site: [
		{
			"@name": "https://www.albanandrieu.com",
			alerts: [
				{ pluginid: "10020", riskcode: "3", evidence: "SYNTHETIC_PRIVATE" },
				{ pluginid: "10020", riskcode: "3" },
				{ pluginid: "10038", riskcode: "2" },
			],
		},
		{
			"@name": "https://albanandrieu.com",
			alerts: [{ pluginid: "10020", riskcode: "3" }],
		},
	],
};

function bababou(rows = []) {
	const ids = [...new Set(rows.map(([id]) => id))];
	return {
		$schema: "https://json.schemastore.org/sarif-2.1.0.json",
		version: "2.1.0",
		runs: [
			{
				tool: {
					driver: {
						name: "ZAP",
						rules: ids.map((id) => ({
							id,
							shortDescription: { text: `ZAP rule ${id}` },
						})),
					},
				},
				results: rows.map(([id, level]) => ({
					ruleId: id,
					level,
					message: { text: `ZAP rule ${id}` },
				})),
			},
		],
	};
}

test("Alban keeps its HIGH-per-site-record semantics, MEDIUM unavailable", () => {
	const output = normalizeZapSafeReport("alban", minimizeZapReport(rawAlban));
	assert.deepEqual(output, {
		schemaVersion: 1,
		profile: "alban",
		countBasis: "HIGH_RULE_PER_SITE_RECORD",
		counts: { high: 2, medium: null },
		findings: [{ ruleId: "10020", severity: "HIGH", count: 2 }],
		limitations: "COUNT_ONLY_NO_COVERAGE_OR_REMEDIATION_PROOF",
	});
	assert.doesNotMatch(JSON.stringify(output), /SYNTHETIC_PRIVATE|albanandrieu/);
});

test("Bababou retains both severities and repeated results without hosts", () => {
	const rows = [
		["10038", "warning"],
		["10020", "error"],
		["10038", "warning"],
		["10020", "warning"],
	];
	const report = normalizeZapSafeReport("bababou", bababou(rows));
	assert.deepEqual(report.counts, { high: 1, medium: 3 });
	assert.equal(report.countBasis, "MEDIUM_HIGH_RESULT_RECORD");
	assert.deepEqual(report.findings, [
		{ ruleId: "10020", severity: "HIGH", count: 1 },
		{ ruleId: "10020", severity: "MEDIUM", count: 1 },
		{ ruleId: "10038", severity: "MEDIUM", count: 2 },
	]);
	assert.deepEqual(
		report,
		normalizeZapSafeReport("bababou", bababou([...rows].reverse())),
	);
});

test("empty reports retain coverage limitations and cannot imply remediation", () => {
	const alban = normalizeZapSafeReport("alban", {
		site: [{ "@name": "https://www.albanandrieu.com", alerts: [] }],
	});
	const other = normalizeZapSafeReport("bababou", bababou());
	assert.deepEqual(alban.counts, { high: 0, medium: null });
	assert.deepEqual(other.counts, { high: 0, medium: 0 });
	assert.deepEqual(alban.findings, []);
	assert.deepEqual(other.findings, []);
	assert.equal(alban.limitations, other.limitations);
});

test("wrong profile and raw or expanded evidence are rejected", () => {
	assert.throws(() => normalizeZapSafeReport("automatic", bababou()));
	assert.throws(() => normalizeZapSafeReport("alban", bababou()));
	assert.throws(() =>
		normalizeZapSafeReport("bababou", minimizeZapReport(rawAlban)),
	);
	assert.throws(() => normalizeZapSafeReport("alban", rawAlban));
	const data = bababou([["10020", "error"]]);
	data.runs[0].results[0].locations = [{ uri: "SYNTHETIC_PRIVATE" }];
	assert.throws(() => normalizeZapSafeReport("bababou", data));
});

test("Bababou rejects malformed identifiers, undeclared or unused rules and injected fields", () => {
	for (const mutate of [
		(r) => (r.tool.driver.rules[0].id = 10020),
		(r) => (r.results[0].ruleId = "PRIVATE"),
		(r) => (r.results[0].level = "note"),
		(r) => (r.results[0].message.text = "PRIVATE"),
		(r) => r.tool.driver.rules.push(r.tool.driver.rules[0]),
		(r) => (r.results = []),
		(r) => (r.tool.driver.name = "Another scanner"),
		(r) => (r.results[0].properties = {}),
		(r) => (r.results = Array(1001).fill(r.results[0])),
	]) {
		const data = bababou([["10020", "error"]]);
		mutate(data.runs[0]);
		assert.throws(() => normalizeZapSafeReport("bababou", data));
	}
});

test("CLI bounds input, rejects symlinks, never prints private paths or raw evidence", () => {
	const dir = mkdtempSync(join(tmpdir(), "zap-normalize-"));
	try {
		const file = join(dir, "SYNTHETIC_PRIVATE.json");
		const link = join(dir, "link");
		writeFileSync(file, JSON.stringify(bababou([["10020", "warning"]])));
		symlinkSync(file, link);
		const run = (profile, path) =>
			spawnSync(process.execPath, [program, profile, path], {
				encoding: "utf8",
			});
		const success = run("bababou", file);
		assert.equal(success.status, 0);
		assert.equal(JSON.parse(success.stdout).counts.medium, 1);
		for (const result of [run("alban", file), run("bababou", link)]) {
			assert.equal(result.status, 1);
			assert.equal(result.stdout, "");
			assert.match(result.stderr, /ZAP_SAFE_NORMALIZATION_REJECTED/);
			assert.doesNotMatch(result.stderr, /SYNTHETIC_PRIVATE/);
		}
		writeFileSync(file, "x".repeat(1_000_001));
		assert.equal(run("bababou", file).status, 1);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});
