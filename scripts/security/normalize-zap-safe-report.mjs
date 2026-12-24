// Canonical, offline evidence view. Source artifacts/import contracts stay intact.
import { lstatSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parseMinimizedZap } from "./render-zap-safe-report.mjs";

const MAX_BYTES = 1_000_000;
const LIMITATIONS = "COUNT_ONLY_NO_COVERAGE_OR_REMEDIATION_PROOF";

function exactKeys(value, keys) {
	return (
		value !== null &&
		typeof value === "object" &&
		!Array.isArray(value) &&
		Object.keys(value).length === keys.length &&
		keys.every((key) => Object.hasOwn(value, key))
	);
}

function reject() {
	throw new TypeError("ZAP_SAFE_SCHEMA_INVALID");
}

// Pin the existing Bababou producer/renderer contract. Never ingest raw SARIF.
function readBababou(report) {
	if (
		!exactKeys(report, ["$schema", "version", "runs"]) ||
		report.$schema !== "https://json.schemastore.org/sarif-2.1.0.json" ||
		report.version !== "2.1.0" ||
		!Array.isArray(report.runs) ||
		report.runs.length !== 1
	)
		reject();
	const run = report.runs[0];
	if (
		!exactKeys(run, ["tool", "results"]) ||
		!exactKeys(run.tool, ["driver"]) ||
		!exactKeys(run.tool.driver, ["name", "rules"]) ||
		run.tool.driver.name !== "ZAP" ||
		!Array.isArray(run.tool.driver.rules) ||
		run.tool.driver.rules.length > 1000 ||
		!Array.isArray(run.results) ||
		run.results.length > 1000
	)
		reject();
	const ids = new Set();
	for (const rule of run.tool.driver.rules) {
		if (
			!exactKeys(rule, ["id", "shortDescription"]) ||
			typeof rule.id !== "string" ||
			!/^[0-9]{1,12}$/.test(rule.id) ||
			!exactKeys(rule.shortDescription, ["text"]) ||
			rule.shortDescription.text !== `ZAP rule ${rule.id}` ||
			ids.has(rule.id)
		)
			reject();
		ids.add(rule.id);
	}
	const used = new Set();
	const findings = run.results.map((result) => {
		if (
			!exactKeys(result, ["ruleId", "level", "message"]) ||
			!ids.has(result.ruleId) ||
			!["error", "warning"].includes(result.level) ||
			!exactKeys(result.message, ["text"]) ||
			result.message.text !== `ZAP rule ${result.ruleId}`
		)
			reject();
		used.add(result.ruleId);
		return {
			ruleId: result.ruleId,
			severity: result.level === "error" ? "HIGH" : "MEDIUM",
		};
	});
	if (used.size !== ids.size) reject();
	return findings;
}

export function normalizeZapSafeReport(profile, report) {
	let records;
	let countBasis;
	let medium;
	switch (profile) {
		case "alban":
			records = parseMinimizedZap(report).findings.map(({ id }) => ({
				ruleId: id,
				severity: "HIGH",
			}));
			countBasis = "HIGH_RULE_PER_SITE_RECORD";
			medium = null; // Not collected: never silently report zero.
			break;
		case "bababou":
			records = readBababou(report);
			countBasis = "MEDIUM_HIGH_RESULT_RECORD";
			medium = 0;
			break;
		default:
			throw new TypeError("ZAP_SAFE_PROFILE_REQUIRED");
	}
	let high = 0;
	const byRule = new Map();
	for (const { ruleId, severity } of records) {
		if (severity === "HIGH") high++;
		else medium++;
		const key = `${severity}:${ruleId}`;
		const row = byRule.get(key) ?? { ruleId, severity, count: 0 };
		row.count++;
		byRule.set(key, row);
	}
	const findings = [...byRule.keys()].sort().map((key) => byRule.get(key));
	return {
		schemaVersion: 1,
		profile,
		countBasis,
		counts: { high, medium },
		findings,
		limitations: LIMITATIONS,
	};
}

function main(args) {
	if (args.length !== 2 || !["alban", "bababou"].includes(args[0]))
		throw new Error("ZAP_SAFE_PROFILE_AND_PATH_REQUIRED");
	const [profile, path] = args;
	const stat = lstatSync(path);
	if (!stat.isFile() || stat.size === 0 || stat.size > MAX_BYTES)
		throw new Error("ZAP_SAFE_INPUT_INVALID");
	const report = JSON.parse(readFileSync(path, "utf8"));
	console.log(JSON.stringify(normalizeZapSafeReport(profile, report)));
}

if (
	process.argv[1] &&
	pathToFileURL(resolve(process.argv[1])).href === import.meta.url
) {
	try {
		main(process.argv.slice(2));
	} catch {
		console.error("ZAP_SAFE_NORMALIZATION_REJECTED");
		process.exitCode = 1;
	}
}
