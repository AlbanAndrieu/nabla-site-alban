import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { generateCtidJson, generateFeedsJson, generateGroupedOpml, opmlToFeedUrls, opmlToSources } from "../scripts/generate-security-rss.mjs";

const source = readFileSync(
	new URL("../data/security/security-feeds.opml", import.meta.url),
	"utf8",
);
const published = readFileSync(
	new URL("../public/ciso-rss-feeds.json", import.meta.url),
	"utf8",
);

test("published security RSS JSON is byte-identical to generated OPML output", () => {
	assert.equal(generateFeedsJson(source), published);
});

test("OPML security sources are HTTPS, unique and non-empty", () => {
	const urls = opmlToFeedUrls(source);
	assert.ok(urls.length > 0);
	assert.equal(urls.length, new Set(urls).size);
	assert.ok(urls.every((url) => url.startsWith("https://")));
});

test("rejects duplicate URLs and insecure sources", () => {
	const xml = (urls) => `<opml version="2.0"><body>${urls
		.map((url) => `<outline type="rss" xmlUrl="${url}"/>`)
		.join("")}</body></opml>`;
	assert.throws(
		() => opmlToFeedUrls(xml(["https://example.com/a", "https://example.com/a"])),
		/Duplicate/,
	);
	assert.throws(() => opmlToFeedUrls(xml(["http://example.com/"])), /Unsafe/);
	assert.throws(
		() => opmlToFeedUrls(xml(["https://user:secret@example.com/"])),
		/Unsafe/,
	);
});

test("all 78 approved feeds and categorized exports share the canonical OPML", () => {
	const rows = opmlToSources(source);
	assert.equal(rows.length, 78);
	assert.equal(generateCtidJson(source), readFileSync(new URL("../public/ciso-security-sources.json", import.meta.url), "utf8"));
	const grouped = generateGroupedOpml(source);
	assert.equal(grouped, readFileSync(new URL("../public/security-sources.opml", import.meta.url), "utf8"));
	assert.deepEqual(opmlToFeedUrls(grouped).sort(), opmlToFeedUrls(source).sort());
	assert.equal(new Set(rows.map(({ category }) => category)).size, 5);
	assert.equal(JSON.parse(generateCtidJson(source)).sources.length, 10);
});

test("rejects unknown categories and duplicate fallback priorities", () => {
	assert.throws(() => generateFeedsJson(source.replace('category="security"', 'category="invented"')), /category/);
	assert.throws(() => generateCtidJson(source.replace('nablaCtidPriority="2"', 'nablaCtidPriority="1"')), /priorities/);
});
