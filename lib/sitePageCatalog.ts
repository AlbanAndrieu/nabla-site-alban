export type PageCategory =
	| "primaryVisibility"
	| "discoverability"
	| "editorialShowcase"
	| "portfolioEvidence"
	| "technicalFlow";

type SeoSettings = {
	priority: number;
	changeFrequency: "weekly" | "monthly";
};

type SitePageDefinition = {
	category: PageCategory;
	seo?: SeoSettings;
};

/**
 * Single source of truth for the purpose and indexability of public pages.
 * Object order defines sitemap order: strongest visibility pages come first.
 */
export const SITE_PAGES = {
	index: {
		category: "primaryVisibility",
		seo: { priority: 1, changeFrequency: "monthly" },
	},
	expertise: {
		category: "primaryVisibility",
		seo: { priority: 0.95, changeFrequency: "monthly" },
	},
	contact: {
		category: "primaryVisibility",
		seo: { priority: 0.9, changeFrequency: "monthly" },
	},
	security: {
		category: "editorialShowcase",
		seo: { priority: 0.85, changeFrequency: "monthly" },
	},
	"security/atlas": {
		category: "editorialShowcase",
		seo: { priority: 0.75, changeFrequency: "monthly" },
	},
	"security/atlas/models": {
		category: "editorialShowcase",
		seo: { priority: 0.74, changeFrequency: "monthly" },
	},
	"security/dsomm": {
		category: "editorialShowcase",
		seo: { priority: 0.76, changeFrequency: "monthly" },
	},
	"security/lexique": {
		category: "editorialShowcase",
		seo: { priority: 0.74, changeFrequency: "monthly" },
	},
	"security/compliance": {
		category: "editorialShowcase",
		seo: { priority: 0.74, changeFrequency: "monthly" },
	},
	"security/ctem": {
		category: "editorialShowcase",
		seo: { priority: 0.73, changeFrequency: "monthly" },
	},
	"security/risk-management": {
		category: "editorialShowcase",
		seo: { priority: 0.73, changeFrequency: "monthly" },
	},
	"security/methodology": {
		category: "editorialShowcase",
		seo: { priority: 0.73, changeFrequency: "monthly" },
	},
	"security/yubikey": {
		category: "editorialShowcase",
		seo: { priority: 0.72, changeFrequency: "monthly" },
	},
	ai: {
		category: "editorialShowcase",
		seo: { priority: 0.8, changeFrequency: "monthly" },
	},
	architecture: {
		category: "editorialShowcase",
		seo: { priority: 0.78, changeFrequency: "monthly" },
	},
	"security/ciso": {
		category: "editorialShowcase",
		seo: { priority: 0.8, changeFrequency: "weekly" },
	},
	truenas: {
		category: "editorialShowcase",
		seo: { priority: 0.75, changeFrequency: "monthly" },
	},
	link: {
		category: "discoverability",
		seo: { priority: 0.65, changeFrequency: "monthly" },
	},
	email: {
		category: "discoverability",
		seo: { priority: 0.65, changeFrequency: "monthly" },
	},
	"security/ctid": { category: "editorialShowcase" },
	freenas: { category: "editorialShowcase" },
	pfsense: { category: "editorialShowcase" },
	nabla: {
		category: "editorialShowcase",
		seo: { priority: 0.7, changeFrequency: "monthly" },
	},
	workstation: { category: "editorialShowcase" },
	cv: {
		category: "portfolioEvidence",
		seo: { priority: 0.7, changeFrequency: "monthly" },
	},
	jm: {
		category: "portfolioEvidence",
		seo: { priority: 0.65, changeFrequency: "monthly" },
	},
	startup: { category: "technicalFlow" },
	"startup-thanks": { category: "technicalFlow" },
	pricing: { category: "technicalFlow" },
	payment: { category: "technicalFlow" },
	success: { category: "technicalFlow" },
	cancel: { category: "technicalFlow" },
	checkout: { category: "technicalFlow" },
	"checkout-tjm": { category: "technicalFlow" },
	account: { category: "technicalFlow" },
	"quality-glossary": { category: "technicalFlow" },
	login: { category: "technicalFlow" },
	support: { category: "technicalFlow" },
	services: { category: "technicalFlow" },
	test: { category: "technicalFlow" },
} as const satisfies Record<string, SitePageDefinition>;

export type SitePageSlug = keyof typeof SITE_PAGES;
export type SeoPageSlug = {
	[Slug in SitePageSlug]: (typeof SITE_PAGES)[Slug] extends { seo: SeoSettings }
		? Slug
		: never;
}[SitePageSlug];

const sitePageEntries = Object.entries(SITE_PAGES) as Array<
	[SitePageSlug, SitePageDefinition]
>;

export const PAGE_CATEGORIES = Object.fromEntries(
	(
		[
			"primaryVisibility",
			"discoverability",
			"editorialShowcase",
			"portfolioEvidence",
			"technicalFlow",
		] as const
	).map((category) => [
		category,
		sitePageEntries
			.filter(([, page]) => page.category === category)
			.map(([slug]) => slug),
	]),
) as Record<PageCategory, SitePageSlug[]>;

export const SEO_PAGE_SLUGS = sitePageEntries
	.filter(([, page]) => page.seo !== undefined)
	.map(([slug]) => slug) as SeoPageSlug[];

const seoPageSlugs = new Set<SitePageSlug>(SEO_PAGE_SLUGS);

export const NON_INDEXABLE_ROBOTS = { index: false, follow: false } as const;

export function seoSettings(slug: SeoPageSlug): SeoSettings {
	const settings = (SITE_PAGES[slug] as SitePageDefinition).seo;
	if (!settings) throw new Error(`Missing SEO settings for page: ${slug}`);
	return settings;
}

/**
 * Canonical public URL policy:
 * - English is the default locale and stays at the root (`/nabla`).
 * - French is namespaced under `/fr` (`/fr/nabla`).
 * - SEO URLs never expose implementation extensions such as `.html`.
 */
export function canonicalPagePath(slug: SitePageSlug, locale: "en" | "fr") {
	if (slug === "index") return locale === "fr" ? "/fr" : "/";
	return `${locale === "fr" ? "/fr" : ""}/${slug}`;
}

/**
 * Reciprocal hreflang policy for indexable pages.
 * English is also the x-default because it is the unprefixed default locale.
 */
export function canonicalPageAlternates(slug: SeoPageSlug) {
	return {
		en: canonicalPagePath(slug, "en"),
		fr: canonicalPagePath(slug, "fr"),
		"x-default": canonicalPagePath(slug, "en"),
	} as const;
}
