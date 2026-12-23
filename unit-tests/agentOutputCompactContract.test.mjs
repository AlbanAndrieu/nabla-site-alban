import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const awk = fileURLToPath(
	new URL("../scripts/lib/quality-log-excerpt.awk", import.meta.url),
);
const metrics = fileURLToPath(
	new URL("../scripts/agent-output-metrics.sh", import.meta.url),
);
const read = (path) => readFileSync(new URL(path, root), "utf8");

function excerpt(max, lines) {
	const result = spawnSync("awk", ["-v", `max=${max}`, "-f", awk], {
		input: lines.join("\n"),
		encoding: "utf8",
	});
	assert.equal(result.status, 0, result.stderr);
	return result.stdout.trimEnd().split("\n");
}

test("bounded pre-commit excerpt keeps both ends of the first failing hook", () => {
	assert.deepEqual(
		excerpt(4, [
			"initial noise",
			"hook........Failed",
			...Array.from({ length: 1000 }, (_, i) => `diagnostic ${i}`),
			"last failure",
			"other....(no files to check)Skipped",
			"secrets....Passed",
		]),
		[
			"hook........Failed",
			"diagnostic 0",
			"diagnostic 1",
			"... 997 lines omitted",
			"diagnostic 999",
			"last failure",
		],
	);
	assert.equal(
		spawnSync("awk", ["-v", "max=4", "-f", awk], {
			input: "all passed",
			encoding: "utf8",
		}).status,
		1,
	);
});

test("pre-commit excerpt redacts credentials whatever their case", () => {
	const text = excerpt(40, [
		"hook........Failed",
		"Authorization: Bearer abc",
		"authorization: Basic abc",
		"set-cookie: session=abc",
		"GITHUB_TOKEN=abc",
		"client-secret = abc",
		"Password: abc",
		"ERROR: kept",
	]).join("\n");
	assert.doesNotMatch(text, /abc/);
	assert.match(text, /ERROR: kept/);
});

test("agent output metrics measures only lines and bytes", () => {
	const dir = mkdtempSync(join(tmpdir(), "alban-agent-metrics-"));
	try {
		const old = join(dir, "old.log"),
			now = join(dir, "new.log");
		writeFileSync(old, "one\ntwo\nthree\nfour\n");
		writeFileSync(now, "one\ntwo\n");
		const result = spawnSync("bash", [metrics, old, now], { encoding: "utf8" });
		assert.equal(result.status, 0, result.stderr);
		assert.match(result.stdout, /line_reduction_pct=50\.0/);
		assert.match(result.stdout, /tokens=not_measured/);
		assert.equal(
			spawnSync("bash", [metrics, now, join(dir, "missing")]).status,
			2,
		);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test("log tools are maintenance-only and never bypass security scanning", () => {
	const paths = [
		"scripts/ci-scope.sh",
		"scripts/lib/baseline-classification.sh",
		".github/workflows/vercel-preview.yml",
	];
	for (const path of paths)
		for (const tool of [
			"scripts/lib/quality-log-excerpt.awk",
			"scripts/agent-output-metrics.sh",
		]) {
			assert.ok(read(path).includes(tool), path + " lacks " + tool);
		}
	const gate = read("scripts/quality-gate.sh");
	assert.match(gate, /QUALITY_ERROR_LINES must be a positive integer/);
	assert.match(gate, /-f scripts\/lib\/quality-log-excerpt\.awk/);
	assert.match(gate, /pre-commit/);
	assert.match(
		read("scripts/agent-quality-gate.sh"),
		/-f scripts\/lib\/quality-log-excerpt\.awk/,
	);
});

test("CI scope contains each diagnostic path once per policy and remains preview-safe", () => {
	const scope = read("scripts/ci-scope.sh");
	const maintenance = scope
		.split("is_maintenance_only_path() {")[1]
		.split("is_preview_safe_path() {")[0];
	const preview = scope
		.split("is_preview_safe_path() {")[1]
		.split("mapfile -t CHANGED_FILES")[0];
	for (const path of [
		"scripts/lib/quality-log-excerpt.awk",
		"scripts/agent-output-metrics.sh",
	]) {
		for (const [name, policy] of [
			["maintenance", maintenance],
			["preview", preview],
		]) {
			assert.equal(
				policy.split(path).length - 1,
				1,
				name + " must contain exactly one " + path,
			);
		}
	}
});
