import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path: string) =>
	readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("le dialogue natif charge seulement à l’ouverture, sans transmettre la saisie", () => {
	const source = read("components/SiteSearch.tsx");
	assert.match(source, /showModal\(\)/);
	assert.match(source, /if \(state === "idle"\) void load\(\)/);
	assert.match(source, /fetch\(`\/api\/site-search\/\$\{locale\}`/);
	assert.match(source, /5000/);
	assert.match(source, /searchSitePages\(index, query\)/);
	assert.doesNotMatch(
		source,
		/localStorage|sessionStorage|URLSearchParams|sendBeacon/,
	);
	assert.match(source, /opener\.current\?\.focus\(\)/);
	assert.match(source, /event\.ctrlKey \|\| event\.metaKey/);
	assert.match(source, /role="status"/);
	assert.match(source, /prefetch=\{false\}/);
});

test("les états du dialogue ont la même couverture FR/EN", () => {
	const fr = JSON.parse(read("messages/fr.json")).site.search;
	const en = JSON.parse(read("messages/en.json")).site.search;
	assert.deepEqual(Object.keys(fr).sort(), Object.keys(en).sort());
	for (const key of [
		"open",
		"loading",
		"empty",
		"error",
		"retry",
		"count",
		"contact",
	]) {
		assert.ok(fr[key]);
		assert.ok(en[key]);
	}
});

test("la recherche précède RSS et conserve les autres commandes", () => {
	const header = read("components/RouteHeader.tsx");
	assert.ok(header.indexOf("<SiteSearch") < header.indexOf('href="/feed.xml"'));
	assert.match(header, /<SiteSearch key=\{locale\}/);
	assert.match(read("components/SiteSearch.module.css"), /100% - 2rem/);
});
