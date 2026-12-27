import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { projectAtlas, validateParity } from "../scripts/sync-security-atlas.mjs";

const origin = "https://security.atlases.dev";
const read = (path) =>
	JSON.parse(readFileSync(new URL(`../data/security/atlas/${path}`, import.meta.url), "utf8"));

function fixture(locale) {
	return {
		name: "Atlas AI Security",
		language: locale,
		url: `${origin}/${locale}/`,
		dateModified: "2026-12-27",
		license: "CC-BY-4.0",
		toolCategories: [{ id: "network", label: "Network" }],
		tools: [{ id: "tool", name: "Tool", note: "A tool", categories: ["network"], url: "https://example.com" }],
		platforms: [{ id: "platform", name: "Platform", fit: "Fit", family: "SecOps", official_url: "https://example.com", page: `${origin}/${locale}/platform/`, license: "MIT", details: { ignored: "not projected" } }],
		concepts: [{ id: "concept", title: "Concept", summary: "Summary", page: `${origin}/${locale}/concept/` }],
	};
}

test("projection keeps only the editorial allowlist and provenance", () => {
	const result = projectAtlas(fixture("en"), "en");
	assert.equal(result.metadata.license, "CC-BY-4.0");
	assert.equal(result.tools[0].source, `${origin}/en/ecosystem/tool/`);
	assert.deepEqual(result.tools[0].categories, ["Network"]);
	assert.equal(result.platforms[0].license, "MIT");
	assert.equal("details" in result.platforms[0], false);
});

test("rejects unlicensed, incomplete, duplicate, or unsafe input", () => {
	const variants = [
		(raw) => { raw.license = "unknown"; },
		(raw) => { raw.tools = []; },
		(raw) => { raw.tools.push(raw.tools[0]); },
		(raw) => { raw.tools[0].categories = ["unknown"]; },
		(raw) => { raw.tools[0].url = "javascript:alert(1)"; },
		(raw) => { raw.platforms[0].page = "https://example.com"; },
	];
	for (const change of variants) {
		const raw = fixture("en");
		change(raw);
		assert.throws(() => projectAtlas(raw, "en"));
	}
});

test("refuses partial bilingual publication", () => {
	const en = projectAtlas(fixture("en"), "en");
	const fr = projectAtlas(fixture("fr"), "fr");
	validateParity(en, fr);
	fr.concepts[0].id = "other";
	assert.throws(() => validateParity(en, fr));
});

test("checked-in snapshots retain unique IDs, parity, attribution and safe links", () => {
	const snapshots = ["en", "fr"].map((locale) => {
		const { metadata, concepts } = read(`${locale}/concepts.json`);
		const tools = [...read(`${locale}/tools-a.json`), ...read(`${locale}/tools-b.json`)];
		const platforms = read(`${locale}/platforms.json`);
		assert.equal(metadata.license, "CC-BY-4.0");
		assert.equal(metadata.exportUrl, `${origin}/${locale}/index.json`);
		assert.ok(concepts.some((item) => item.id === "detection-reponse"));
		assert.ok(tools.some((item) => item.id === "zeek"));
		for (const collection of [concepts, tools, platforms]) {
			assert.ok(collection.length > 0);
			assert.equal(new Set(collection.map((item) => item.id)).size, collection.length);
			for (const item of collection) {
				assert.equal(new URL(item.source).origin, origin);
				assert.ok(item.name && item.description);
				if (item.official) assert.equal(new URL(item.official).protocol, "https:");
			}
		}
		return { metadata, concepts, tools, platforms };
	});
	validateParity(...snapshots);
});
