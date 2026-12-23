import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
	formatScanReceipt,
	makeScanReceipt,
} from "../scripts/security/scan-run-receipt.mjs";

const script = fileURLToPath(
	new URL("../scripts/security/scan-run-receipt.mjs", import.meta.url),
);
const environment = {
	GITHUB_REPOSITORY: "AlbanAndrieu/nabla-site-alban",
	GITHUB_RUN_ID: "123456",
	GITHUB_RUN_ATTEMPT: "2",
	GITHUB_SHA: "a".repeat(40),
	DEPLOYED_SHA: "b".repeat(40),
};

test("Nuclei receipt is minimal, source-only, and never a provenance attestation", () => {
	const receipt = makeScanReceipt(
		environment,
		"nuclei",
		"success",
		new Date("2026-12-09T20:01:00Z"),
	);
	assert.equal(receipt.marker, "nabla-site-alban/nuclei/123456");
	assert.equal(receipt.github_run_attempt, 2);
	assert.equal(receipt.workflow_sha, "a".repeat(40));
	assert.equal(receipt.deployed_sha, null);
	assert.equal(receipt.scanner_step_outcome, "success");
	assert.match(receipt.provenance, /UNVERIFIED/);
	assert.match(receipt.scan_completion, /NOT_ATTESTED/);
	assert.equal(receipt.observed_at, "2026-12-09T20:01:00.000Z");
	const summary = formatScanReceipt(receipt);
	assert.match(summary, /Security scan run correlation/);
	assert.doesNotMatch(summary, /PRIVATE|Authorization|Cookie|\/en\/nre/);
});

test("ZAP receipt distinguishes deployed SHA from workflow SHA", () => {
	const receipt = makeScanReceipt(environment, "zap", "skipped");
	assert.equal(receipt.marker, "nabla-site-alban/zap/123456");
	assert.equal(receipt.workflow_sha, "a".repeat(40));
	assert.equal(receipt.deployed_sha, "b".repeat(40));
	assert.equal(receipt.scanner_step_outcome, "skipped");
});

test("Receipt rejects spoofed run ids, unexpected repositories and missing deployed SHA", () => {
	for (const change of [
		{ GITHUB_RUN_ID: "12\nX-Injected: yes" },
		{ GITHUB_RUN_ID: "manual-CHG123" },
		{ GITHUB_SHA: "sha-not-40-characters" },
		{ GITHUB_RUN_ATTEMPT: "no" },
		{ GITHUB_REPOSITORY: "evil/repository" },
	]) {
		assert.throws(() =>
			makeScanReceipt({ ...environment, ...change }, "nuclei", "success"),
		);
	}
	assert.throws(() => makeScanReceipt(environment, "ssh-audit", "success"));
	assert.throws(() => makeScanReceipt(environment, "zap", "COMPLETE"));
	assert.throws(() =>
		makeScanReceipt({ ...environment, DEPLOYED_SHA: "" }, "zap", "success"),
	);
});

test("CLI appends only sanitized evidence to GitHub Step Summary", () => {
	const dir = mkdtempSync(join(tmpdir(), "scan-receipt-"));
	try {
		const file = join(dir, "summary.md");
		const run = spawnSync(process.execPath, [script, "nuclei", "failure"], {
			encoding: "utf8",
			env: {
				...process.env,
				...environment,
				GITHUB_STEP_SUMMARY: file,
				SCAN_SECRET: "PRIVATE",
			},
		});
		assert.equal(run.status, 0, run.stderr);
		const summary = readFileSync(file, "utf8");
		assert.match(summary, /nabla-site-alban\/nuclei\/123456/);
		assert.doesNotMatch(summary + run.stdout + run.stderr, /PRIVATE/);
		const rejected = spawnSync(process.execPath, [script, "zap", "success"], {
			encoding: "utf8",
			env: {
				...process.env,
				...environment,
				DEPLOYED_SHA: "PRIVATE",
				GITHUB_STEP_SUMMARY: file,
			},
		});
		assert.equal(rejected.status, 1);
		assert.doesNotMatch(rejected.stdout + rejected.stderr, /PRIVATE/);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test("Nuclei and ZAP workflows keep source-only receipts separate from scan gates", () => {
	const sources = [
		["nuclei-public.yml", "nuclei"],
		["master-dast.yml", "zap"],
		["zap-preview.yml", "zap"],
	];
	for (const [file, scanner] of sources) {
		const source = readFileSync(
			new URL("../.github/workflows/" + file, import.meta.url),
			"utf8",
		);
		assert.ok(
			source.includes("node scripts/security/scan-run-receipt.mjs " + scanner),
		);
		assert.match(
			source,
			/SCAN_STEP_OUTCOME: \$\{\{ steps\.(?:nuclei|zap|production-zap)\.outcome \}\}/,
		);
		assert.ok(
			source.includes(
				"if: always() && hashFiles('scripts/security/scan-run-receipt.mjs') != ''",
			),
		);
		assert.doesNotMatch(source, /path:.*scan-run-receipt\.json/);
	}
	for (const file of ["master-dast.yml", "zap-preview.yml"]) {
		const source = readFileSync(
			new URL("../.github/workflows/" + file, import.meta.url),
			"utf8",
		);
		assert.match(
			source,
			/sparse-checkout:[\s\S]*scripts\/security\/scan-run-receipt\.mjs/,
		);
		assert.match(source, /DEPLOYED_SHA:/);
	}
});

test("Le reçu refuse les identifiants terminés par un saut de ligne", () => {
	for (const key of [
		"GITHUB_RUN_ID",
		"GITHUB_RUN_ATTEMPT",
		"GITHUB_SHA",
		"DEPLOYED_SHA",
	]) {
		for (const suffix of ["\n", "\r", "\r\n"]) {
			assert.throws(
				() =>
					makeScanReceipt(
						{ ...environment, [key]: environment[key] + suffix },
						"zap",
						"success",
					),
				/SCAN_RECEIPT_/,
				key,
			);
		}
	}
});

test("Le reçu refuse les identifiants numériques ou coercibles au lieu de chaînes", () => {
	for (const [key, value] of [
		["GITHUB_RUN_ID", 123456],
		["GITHUB_RUN_ATTEMPT", 2],
		["GITHUB_SHA", [environment.GITHUB_SHA]],
		["DEPLOYED_SHA", [environment.DEPLOYED_SHA]],
	]) {
		assert.throws(
			() => makeScanReceipt({ ...environment, [key]: value }, "zap", "success"),
			/SCAN_RECEIPT_/,
			key,
		);
	}
});
