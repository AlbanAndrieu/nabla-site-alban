import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
	copyFileSync,
	mkdtempSync,
	mkdirSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { buildHomelabScriptInventory } from "../scripts/homelab-script-inventory.mjs";

test("inventory includes homelab scripts and tracks npm references", () => {
	const scripts = {
		"audit:homelab": "node scripts/audit-homelab-access.mjs",
		"diagnose:homelab-429": "node scripts/diagnose-homelab-429.mjs",
		lint: "eslint .",
	};
	const files = [
		"audit-homelab-access.mjs",
		"diagnose-homelab-429.mjs",
		"homelab-audit-policy.mjs",
		"measure-site-lighthouse.mjs",
		"README.md",
	];

	const inventory = buildHomelabScriptInventory(scripts, files);

	assert.deepEqual(
		inventory.map((entry) => entry.file),
		[
			"audit-homelab-access.mjs",
			"diagnose-homelab-429.mjs",
			"homelab-audit-policy.mjs",
		],
	);

	const auditEntry = inventory.find(
		(entry) => entry.file === "audit-homelab-access.mjs",
	);
	assert.ok(auditEntry);
	assert.equal(auditEntry?.referenced, true);
	assert.deepEqual(auditEntry?.npmRefs, ["audit:homelab"]);

	const policyEntry = inventory.find(
		(entry) => entry.file === "homelab-audit-policy.mjs",
	);
	assert.ok(policyEntry);
	assert.equal(policyEntry?.referenced, false);
	assert.deepEqual(policyEntry?.npmRefs, []);
});

const inventoryScript = fileURLToPath(
	new URL("../scripts/homelab-script-inventory.mjs", import.meta.url),
);

function runInventory(args, script = inventoryScript) {
	return spawnSync(process.execPath, [script, ...args], {
		encoding: "utf8",
		timeout: 10_000,
	});
}

function fixtureInventory(t, npmScripts) {
	const root = mkdtempSync(path.join(tmpdir(), "homelab-inventory-"));
	t.after(() => rmSync(root, { recursive: true, force: true }));
	mkdirSync(path.join(root, "scripts"));
	const script = path.join(root, "scripts", "inventory.mjs");
	copyFileSync(inventoryScript, script);
	writeFileSync(
		path.join(root, "package.json"),
		JSON.stringify({ scripts: npmScripts }),
	);
	return script;
}

test("CLI filters JSON and keeps the complete inventory by default", () => {
	const complete = runInventory(["--json", "--check"]);
	assert.equal(complete.status, 0, complete.stderr);
	const inventory = JSON.parse(complete.stdout);
	assert.ok(inventory.some((entry) => entry.referenced));
	assert.ok(inventory.some((entry) => !entry.referenced));

	for (const args of [
		["--only-unreferenced", "--json"],
		["--json", "--check", "--only-unreferenced"],
	]) {
		const result = runInventory(args);
		assert.equal(result.status, 0, result.stderr);
		assert.deepEqual(
			JSON.parse(result.stdout),
			inventory.filter((entry) => !entry.referenced),
		);
	}
});

test("CLI filters text without changing its format or order", () => {
	const complete = runInventory([]);
	assert.equal(complete.status, 0, complete.stderr);
	const expected = complete.stdout
		.split("\n")
		.filter((line) => line.includes(" refs=none "));
	assert.ok(expected.length > 0);
	const result = runInventory(["--check", "--only-unreferenced"]);
	assert.equal(result.status, 0, result.stderr);
	assert.equal(result.stdout, `${expected.join("\n")}\n`);
});

test("check accepts a nonempty inventory with no filtered candidates", (t) => {
	const script = fixtureInventory(t, {
		"audit:inventory": "node scripts/inventory.mjs",
	});
	const json = runInventory(
		["--check", "--only-unreferenced", "--json"],
		script,
	);
	assert.equal(json.status, 0, json.stderr);
	assert.deepEqual(JSON.parse(json.stdout), []);
	const text = runInventory(["--only-unreferenced", "--check"], script);
	assert.equal(text.status, 0, text.stderr);
	assert.equal(text.stdout, "");
});

test("check still rejects an empty inventory with filtering enabled", (t) => {
	const script = fixtureInventory(t, {});
	const result = runInventory(
		["--check", "--only-unreferenced", "--json"],
		script,
	);
	assert.equal(result.status, 1, result.stderr);
	assert.deepEqual(JSON.parse(result.stdout), []);
	assert.match(result.stderr, /No homelab script inventory entries found/);
});
