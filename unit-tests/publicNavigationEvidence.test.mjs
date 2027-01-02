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
		"architecture",
		"services",
		"contact",
	];
	assert.match(header, /canonicalPagePath\(\s*slug,/);
	assert.match(header, /prefetch=\{false\}/);
	assert.match(header, /aria-label=\{t\("navigation.label"\)\}/);
	assert.match(
		header,
		/current\s*\?\s*"page"\s*:\s*activeSection\s*\?\s*"location"\s*:\s*undefined/,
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

test("public CISO values retain their unverified historical label in both sections", () => {
	assert.match(ciso, /<dd>\s*\{t\("unverifiedPreviousValue",/);
	assert.match(ciso, /<p>\s*\{t\("unverifiedPreviousValue",/);
	for (const { ciso: copy } of catalogs) {
		assert.ok(copy.historicalInProgress && copy.metricsIntro);
		assert.match(copy.unverifiedPreviousValue, /unverified|non vérifiée/i);
		assert.match(copy.unverifiedPreviousValue, /previous|ancienne/i);
		assert.match(copy.unverifiedPreviousValue, /\{value\}/);
		assert.deepEqual(copy.metricItems.map((item) => item[2]).slice(0, 2), [
			"15 min",
			"92%",
		]);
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
