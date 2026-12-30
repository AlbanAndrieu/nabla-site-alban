import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
	CSF_FUNCTIONS,
	METHODOLOGY_GROUPS,
	METHODOLOGY_METHODS,
	METHODOLOGY_PHASES,
	methodologyAnchor,
} from "../lib/securityMethodology";
import { SITE_PAGES } from "../lib/sitePageCatalog";
import { buildSiteSearchIndex } from "../lib/siteSearch";

function paths(value: unknown, prefix = ""): string[] {
	if (typeof value === "string") {
		assert.ok(value.trim(), prefix);
		return [prefix];
	}
	assert.ok(value && typeof value === "object", prefix);
	return Object.entries(value)
		.flatMap(([key, child]) => paths(child, prefix ? `${prefix}.${key}` : key))
		.sort();
}

test("methodology directory has unique stable public anchors and valid guide routes", () => {
	assert.equal(METHODOLOGY_METHODS.length, 19);
	assert.equal(
		new Set(METHODOLOGY_METHODS.map(({ id }) => methodologyAnchor(id))).size,
		19,
	);
	assert.equal(new Set(METHODOLOGY_GROUPS.map(({ id }) => id)).size, 5);
	for (const method of METHODOLOGY_METHODS) {
		const url = new URL(method.href);
		assert.equal(url.protocol, "https:");
		assert.ok(!/notion|localhost|\.local$|\.lan$/i.test(url.hostname));
		if ("page" in method) assert.ok(method.page in SITE_PAGES);
	}
});

test("FR/EN methodology copy is complete and contains no private Notion page links", async () => {
	const [en, fr] = await Promise.all(
		["en", "fr"].map(async (locale) =>
			JSON.parse(
				await readFile(
					new URL(`../messages/security/${locale}.json`, import.meta.url),
					"utf8",
				),
			),
		),
	);
	assert.deepEqual(paths(en.methodologyPage), paths(fr.methodologyPage));
	for (const catalog of [en, fr]) {
		const copy = catalog.methodologyPage;
		assert.deepEqual(
			Object.keys(copy.methods).sort(),
			METHODOLOGY_METHODS.map(({ id }) => id).sort(),
		);
		assert.deepEqual(
			Object.keys(copy.functions).sort(),
			[...CSF_FUNCTIONS].sort(),
		);
		assert.deepEqual(
			Object.keys(copy.phases).sort(),
			[...METHODOLOGY_PHASES].sort(),
		);
		assert.deepEqual(
			Object.keys(copy.groups).sort(),
			METHODOLOGY_GROUPS.map(({ id }) => id).sort(),
		);
		assert.ok(catalog.securityNav.methodology);
		assert.doesNotMatch(
			JSON.stringify(copy),
			/(?:app\.notion\.com|notion\.so|https?:\/\/|\bOWNER\b)/i,
		);
	}
});

for (const locale of ["en", "fr"] as const) {
	test(`${locale}: methodology search exposes only public copy and real anchors`, async () => {
		const copy = JSON.parse(
			await readFile(
				new URL(`../messages/security/${locale}.json`, import.meta.url),
				"utf8",
			),
		).methodologyPage;
		const page = buildSiteSearchIndex(locale).find(
			({ slug }) => slug === "security/methodology",
		);
		assert.ok(page);
		assert.equal(page.title, copy.title);
		assert.equal(page.description, copy.description);
		assert.equal(
			page.href,
			locale === "fr" ? "/fr/security/methodology" : "/security/methodology",
		);
		assert.deepEqual(
			page.sections,
			METHODOLOGY_METHODS.map(({ id }) => ({
				anchor: methodologyAnchor(id),
				href: `${page.href}#${methodologyAnchor(id)}`,
				title: copy.methods[id].name,
				description: copy.methods[id].purpose,
			})),
		);
		const source = await readFile(
			new URL("../app/[locale]/security/methodology/page.tsx", import.meta.url),
			"utf8",
		);
		assert.match(source, /id=\{methodologyAnchor\(method\.id\)\}/);
		assert.match(source, /export const dynamic = "force-static"/);
		assert.doesNotMatch(
			source,
			/\bfetch\(|use client|notion\.so|app\.notion\.com/,
		);
	});
}
