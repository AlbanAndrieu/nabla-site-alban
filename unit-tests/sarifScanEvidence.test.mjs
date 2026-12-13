import assert from "node:assert/strict";
import test from "node:test";
import { validScanEvidence } from "../scripts/security/sarif-scan-evidence.mjs";

const run = { tool: { driver: { name: "scanner" } }, results: [] };
const report = (r) => ({ version: "2.1.0", runs: r });
test("explicit empty and nonempty results can be complete", () => {
	assert.equal(validScanEvidence(report([run])), true);
	assert.equal(
		validScanEvidence(
			report([{ ...run, results: [{ message: { text: "finding" } }] }]),
		),
		true,
	);
});
test("missing runs, results, driver or failed invocation do not prove coverage", () => {
	for (const value of [
		null,
		{},
		report([]),
		report([{}]),
		report([{ ...run, results: undefined }]),
		report([{ ...run, results: [null] }]),
		report([{ ...run, invocations: [{ executionSuccessful: false }] }]),
	]) {
		assert.ok(!validScanEvidence(value));
	}
});

test("explicit invocation evidence must be successful and nonempty", () => {
	for (const invocations of [
		[],
		[{}],
		[null],
		[{ executionSuccessful: false }],
	]) {
		assert.equal(validScanEvidence(report([{ ...run, invocations }])), false);
	}
	assert.equal(
		validScanEvidence(
			report([{ ...run, invocations: [{ executionSuccessful: true }] }]),
		),
		true,
	);
});

test("findings require a nonempty SARIF message", () => {
	for (const result of [
		{},
		{ ruleId: "x" },
		{ message: null },
		{ message: [] },
		{ message: { text: " " } },
		{ message: { text: false } },
	]) {
		assert.equal(
			validScanEvidence(report([{ ...run, results: [result] }])),
			false,
		);
	}
	for (const message of [
		{ text: "finding" },
		{ markdown: "finding" },
		{ id: "x" },
	]) {
		assert.equal(
			validScanEvidence(report([{ ...run, results: [{ message }] }])),
			true,
		);
	}
});
