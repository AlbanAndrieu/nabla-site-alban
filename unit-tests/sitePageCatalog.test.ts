import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

import sitemap from "../app/sitemap";
import { POLICY_PAGE_SLUGS } from "../lib/policyPages";
import {
	canonicalPageAlternates,
	canonicalPagePath,
	PAGE_CATEGORIES,
	SEO_PAGE_SLUGS,
	SITE_PAGES,
} from "../lib/sitePageCatalog";

const expectedSeoSlugs = [
	"index",
	"expertise",
	"contact",
	"security",
	"security/atlas",
	"security/atlas/models",
	"security/dsomm",
	"security/lexique",
	"security/compliance",
	"security/ctem",
	"security/risk-management",
	"security/methodology",
	"security/yubikey",
	"ai",
	"architecture",
	"security/ciso",
	"truenas",
	"link",
	"email",
	"nabla",
	"cv",
	"jm",
];

test("SEO allowlist contains the intended site pages plus native policy index and policies", () => {
	assert.deepEqual([...SEO_PAGE_SLUGS], expectedSeoSlugs);
	assert.equal(
		sitemap().length,
		expectedSeoSlugs.length + 1 + POLICY_PAGE_SLUGS.length,
	);
});

test("security canonical CISO is indexed and CTID stays outside the sitemap", () => {
	assert.equal(canonicalPagePath("security/ciso", "en"), "/security/ciso");
	assert.equal(canonicalPagePath("security/ciso", "fr"), "/fr/security/ciso");
	assert.ok(!("ciso" in SITE_PAGES));
	assert.ok(!("ctid" in SITE_PAGES));
	assert.ok("security/ctid" in SITE_PAGES);
	assert.ok(!SEO_PAGE_SLUGS.some((slug) => String(slug) === "security/ctid"));
});

test("technical pages stay outside the sitemap", () => {
	const urls = sitemap().map(({ url }) => url);
	for (const slug of PAGE_CATEGORIES.technicalFlow) {
		assert.equal(
			urls.some((url) => url.includes(`/${slug}`)),
			false,
		);
	}
});

test("every catalog page belongs to exactly one derived category", () => {
	const categorizedSlugs = Object.values(PAGE_CATEGORIES).flat();
	assert.equal(categorizedSlugs.length, Object.keys(SITE_PAGES).length);
	assert.equal(new Set(categorizedSlugs).size, categorizedSlugs.length);
});

test("sitemap uses localized extensionless canonical URLs", () => {
	assert.equal(canonicalPagePath("index", "en"), "/");
	assert.equal(canonicalPagePath("index", "fr"), "/fr");
	assert.equal(canonicalPagePath("expertise", "en"), "/expertise");
	assert.equal(canonicalPagePath("expertise", "fr"), "/fr/expertise");
	assert.equal(canonicalPagePath("security/dsomm", "en"), "/security/dsomm");
	assert.equal(canonicalPagePath("security/dsomm", "fr"), "/fr/security/dsomm");
	assert.equal(canonicalPagePath("cv", "en"), "/cv");
	assert.equal(canonicalPagePath("cv", "fr"), "/fr/cv");
	assert.equal(canonicalPagePath("jm", "en"), "/jm");
	assert.equal(canonicalPagePath("jm", "fr"), "/fr/jm");
});

test("SEO alternates always expose reciprocal locales and an English x-default", () => {
	assert.deepEqual(canonicalPageAlternates("index"), {
		en: "/",
		fr: "/fr",
		"x-default": "/",
	});
	assert.deepEqual(canonicalPageAlternates("contact"), {
		en: "/contact",
		fr: "/fr/contact",
		"x-default": "/contact",
	});
});

test("manual SEO metadata pages reuse the canonical alternate helper", async () => {
	for (const slug of ["contact", "cv", "nabla", "jm"] as const) {
		const source = await readFile(
			new URL(`../app/[locale]/${slug}/page.tsx`, import.meta.url),
			"utf8",
		);
		assert.match(
			source,
			new RegExp(`languages:\\s*canonicalPageAlternates\\("${slug}"\\)`),
		);
	}
});

test("SEO sitemap entries reuse reciprocal alternates including x-default", () => {
	const entries = new Map(
		sitemap().map((entry) => [new URL(entry.url).pathname, entry]),
	);
	for (const slug of SEO_PAGE_SLUGS) {
		const englishPath = canonicalPagePath(slug, "en");
		const frenchPath = canonicalPagePath(slug, "fr");
		const entry = entries.get(englishPath);
		assert.ok(entry, englishPath);
		assert.equal(
			entry.alternates?.languages?.en,
			new URL(englishPath, "https://www.albanandrieu.com").href,
		);
		assert.equal(
			entry.alternates?.languages?.fr,
			new URL(frenchPath, "https://www.albanandrieu.com").href,
		);
		assert.equal(
			entry.alternates?.languages?.["x-default"],
			entry.alternates?.languages?.en,
		);
	}
});

test("policy sitemap index and entries use clean localized routes and reciprocal alternates", () => {
	const entries = new Map(
		sitemap().map((entry) => [new URL(entry.url).pathname, entry]),
	);
	const indexEntry = entries.get("/policy");
	assert.ok(indexEntry, "/policy");
	assert.equal(
		indexEntry.alternates?.languages?.en,
		"https://www.albanandrieu.com/policy",
	);
	assert.equal(
		indexEntry.alternates?.languages?.fr,
		"https://www.albanandrieu.com/fr/policy",
	);
	assert.equal(
		indexEntry.alternates?.languages?.["x-default"],
		"https://www.albanandrieu.com/policy",
	);

	for (const slug of POLICY_PAGE_SLUGS) {
		const path = `/policy/${slug}`;
		const entry = entries.get(path);
		assert.ok(entry, path);
		assert.equal(
			entry.alternates?.languages?.en,
			`https://www.albanandrieu.com${path}`,
		);
		assert.equal(
			entry.alternates?.languages?.fr,
			`https://www.albanandrieu.com/fr${path}`,
		);
		assert.equal(
			entry.alternates?.languages?.["x-default"],
			`https://www.albanandrieu.com${path}`,
		);
	}
});
