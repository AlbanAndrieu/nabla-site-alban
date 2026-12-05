import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) =>
	readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const header = read("components/RouteHeader.tsx");
const ciso = read("app/[locale]/security/ciso/page.tsx");
const catalogs = ["en", "fr"].map((locale) =>
	JSON.parse(read(`messages/${locale}.json`)),
);

test("primary navigation uses existing canonical paths and localized labels", () => {
	const slugs = [
		"index",
		"expertise",
		"security",
		"nabla",
		"truenas",
		"contact",
	];
	assert.match(header, /canonicalPagePath\(\s*slug,/);
	assert.match(header, /prefetch=\{false\}/);
	assert.match(header, /aria-label=\{t\("navigation.label"\)\}/);
	assert.match(
		header,
		/current \? "page" : activeSection \? "location" : undefined/,
	);
	for (const messages of catalogs) {
		assert.deepEqual(Object.keys(messages.site.navigation), [
			"label",
			...slugs,
		]);
		assert.ok(
			Object.values(messages.site.navigation).every((label) => label.trim()),
		);
	}
});

test("public CISO framework and metric labels never imply measured results", () => {
	assert.match(ciso, /<dd>\{t\("unverified"\)\}<\/dd>/);
	assert.match(ciso, /<p>\{t\("unpublished"\)\}<\/p>/);
	assert.doesNotMatch(ciso, /"(?:95%|100%|10%|In progress)"/);
	for (const { ciso: copy } of catalogs) {
		assert.ok(copy.unverified && copy.unpublished && copy.metricsIntro);
		assert.equal(copy.metricItems.length, 3);
		assert.ok(copy.metricItems.every((item) => item.length === 2));
	}
});

test("CTEM stages expose an operating cycle without claiming completion", () => {
	const ctem = read("app/[locale]/security/ctem/page.tsx");
	assert.match(ctem, /<ol className=\{styles.cycle\}>/);
	assert.match(ctem, /t\("feedback"\)/);
	for (const locale of ["en", "fr"]) {
		const messages = JSON.parse(read(`messages/security/${locale}.json`));
		const copy = messages.ctemPage;
		assert.deepEqual(Object.keys(copy.stages), [
			"scope",
			"discovery",
			"prioritization",
			"validation",
			"mobilization",
		]);
		assert.equal(copy.steps.length, 5);
		assert.ok(copy.feedback.trim());
	}
});

test("Nabla has a localized, dedicated hero linked to three canonical destinations", () => {
	const hero = read("app/components/nabla/NablaHero.tsx");
	for (const path of ["truenas", "architecture", "security"]) {
		assert.ok(hero.includes(`canonicalPagePath("${path}", locale)`));
	}
	for (const messages of catalogs) {
		assert.deepEqual(Object.keys(messages.nabla.hero), [
			"title",
			"lead",
			"homelab",
			"architecture",
			"security",
		]);
		assert.ok(
			Object.values(messages.nabla.hero).every((label) => label.trim()),
		);
	}
});
