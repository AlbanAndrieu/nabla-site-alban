import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { classifyPreflight } from "../scripts/security/http-scan-preflight.mjs";

// Immutable byte-for-byte fixture from Compose #583; the .txt suffix
// preserves upstream formatting without excluding a file from Biome.
const raw = readFileSync(
	new URL(
		"../tests/fixtures/security/http-preflight-v1.json.txt",
		import.meta.url,
	),
);
const vectors = JSON.parse(raw.toString("utf8"));

test("canonical HTTP corpus digest and case inventory", () => {
	assert.equal(
		createHash("sha256").update(raw).digest("hex"),
		"4659fb6d423f0dec2e1d400c25cf234790fbcdfc386296b54598769fb0843007",
	);
	assert.equal(vectors.version, 1);
	assert.equal(vectors.cases.length, 38);
	assert.equal(new Set(vectors.cases.map((row) => row.id)).size, 38);
});
for (const row of vectors.cases) {
	test(`shared HTTP contract: ${row.id}`, () => {
		assert.equal(
			classifyPreflight(row.status, row.raw, row.mode),
			row.expected,
		);
	});
}
