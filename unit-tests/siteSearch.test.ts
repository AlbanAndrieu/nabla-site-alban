import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { RESOURCE_SECTIONS } from "../app/[locale]/security/securityResources";
import {
	dynamic,
	dynamicParams,
	GET,
	generateStaticParams,
} from "../app/api/site-search/[locale]/route";
import { canonicalPagePath, SITE_PAGES } from "../lib/sitePageCatalog";
import { buildSiteSearchIndex } from "../lib/siteSearch";

test("search indexes exactly the public SEO pages with FR/EN parity", async () => {
	const expected = Object.entries(SITE_PAGES)
		.filter(([, page]) => "seo" in page)
		.map(([slug]) => slug);
	const en = await buildSiteSearchIndex("en");
	const fr = await buildSiteSearchIndex("fr");
	for (const [locale, index] of [
		["en", en],
		["fr", fr],
	] as const) {
		assert.deepEqual(
			index.map((page) => page.slug),
			expected,
		);
		for (const page of index) {
			assert.equal(page.href, canonicalPagePath(page.slug, locale));
			assert.ok(page.title.trim());
			assert.ok(page.description.trim());
		}
	}
	assert.notEqual(
		en.find((p) => p.slug === "security")?.title,
		fr.find((p) => p.slug === "security")?.title,
	);
	assert.deepEqual(
		en.map((p) => p.sections.map((s) => s.anchor)),
		fr.map((p) => p.sections.map((s) => s.anchor)),
	);
});

for (const locale of ["en", "fr"] as const) {
	test(`${locale}: sections reuse localized copy and existing rendered anchors`, async () => {
		const index = buildSiteSearchIndex(locale);
		const security = index.find((page) => page.slug === "security")!;
		const copy = JSON.parse(
			await readFile(
				new URL(`../messages/security/${locale}.json`, import.meta.url),
				"utf8",
			),
		);
		assert.equal(security.title, copy.securityPage.meta.title);
		assert.equal(security.description, copy.securityPage.meta.description);
		assert.ok(security.sections.length > 0);
		assert.equal(
			new Set(security.sections.map((s) => s.anchor)).size,
			security.sections.length,
		);
		assert.deepEqual(
			security.sections,
			RESOURCE_SECTIONS.map(({ id, key }) => ({
				anchor: id,
				href: `${security.href}#${id}`,
				title: copy.securityPage.nativeSections[key].title,
				description: copy.securityPage.nativeSections[key].description,
			})),
		);
		const component = await readFile(
			new URL(
				"../app/[locale]/security/SecurityCoreSections.tsx",
				import.meta.url,
			),
			"utf8",
		);
		const page = await readFile(
			new URL("../app/[locale]/security/page.tsx", import.meta.url),
			"utf8",
		);
		assert.match(component, /<section\s+id=\{definition.id\}/);
		assert.match(
			component,
			/RESOURCE_SECTIONS.map\(\(definition\) => \(\s*<ResourceSection\s+definition=\{definition\}/,
		);
		assert.match(page, /<SecurityCoreSections locale=\{locale\}/);
	});

	test(`${locale}: cybersecurity Atlas and risk pages reuse their public metadata`, async () => {
		const index = buildSiteSearchIndex(locale);
		const copy = JSON.parse(
			await readFile(
				new URL(`../messages/security/${locale}.json`, import.meta.url),
				"utf8",
			),
		);
		for (const [slug, pageCopy] of [
			["security/atlas", copy.atlasPage],
			["security/atlas/models", copy.atlasModelsPage],
			["security/risk-management", copy.riskPage],
		] as const) {
			assert.deepEqual(
				index.find((page) => page.slug === slug),
				{
					slug,
					href: canonicalPagePath(slug, locale),
					title: pageCopy.title,
					description: pageCopy.description,
					sections: [],
				},
			);
		}
	});

	test(`${locale}: public projection contains no operational fields, hosts or links`, () => {
		const index = buildSiteSearchIndex(locale);
		for (const page of index) {
			assert.deepEqual(Object.keys(page).sort(), [
				"description",
				"href",
				"sections",
				"slug",
				"title",
			]);
			for (const section of page.sections) {
				assert.deepEqual(Object.keys(section).sort(), [
					"anchor",
					"description",
					"href",
					"title",
				]);
				assert.ok(section.title.trim());
				assert.ok(section.description.trim());
				assert.ok(section.href.startsWith(`${page.href}#`));
			}
		}
		assert.doesNotMatch(
			JSON.stringify(index),
			/https?:|\bOWNER\b|\.local\b|\.lan\b|\b(?:10|127|192\.168)\.\d+\.\d+|\b172\.(?:1[6-9]|2\d|3[01])\./i,
		);
	});

	test(`${locale}: static JSON route returns the index, ignoring query text`, async () => {
		const request = new Request(
			`https://example.test/api/site-search/${locale}?q=private-query`,
		);
		const response = await GET(request, {
			params: Promise.resolve({ locale }),
		});
		assert.equal(response.status, 200);
		assert.match(response.headers.get("content-type")!, /application\/json/);
		assert.deepEqual(await response.json(), buildSiteSearchIndex(locale));
	});
}

test("only FR/EN routes are prerendered, invalid locales fail closed", async () => {
	assert.equal(dynamic, "force-static");
	assert.equal(dynamicParams, false);
	assert.deepEqual(generateStaticParams(), [
		{ locale: "en" },
		{ locale: "fr" },
	]);
	for (const locale of ["de", "", "constructor", "__proto__"]) {
		const response = await GET(new Request("https://example.test"), {
			params: Promise.resolve({ locale }),
		});
		assert.equal(response.status, 404);
		assert.equal(await response.text(), "");
	}
});

test("generator has no dependency on live or OWNER homelab data", async () => {
	const source = await readFile(
		new URL("../lib/siteSearch.ts", import.meta.url),
		"utf8",
	);
	assert.doesNotMatch(
		source,
		/from ["'][^"']*(?:homelab|server\/|i18n\/messages)|\bfetch\(|process\.env/,
	);
});
