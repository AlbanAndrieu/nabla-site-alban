import { RESOURCE_SECTIONS } from "@/app/[locale]/security/securityResources";
import { GUIDE_COPY } from "@/app/[locale]/security/yubikey/content";
import type { AppLocale } from "@/i18n/routing";
import { architectureMetadata } from "@/lib/architectureMetadata";
import {
	METHODOLOGY_METHODS,
	methodologyAnchor,
} from "@/lib/securityMethodology";
import {
	canonicalPagePath,
	SEO_PAGE_SLUGS,
	type SeoPageSlug,
} from "@/lib/sitePageCatalog";
import aiEn from "@/messages/ai/en.json";
import aiFr from "@/messages/ai/fr.json";
import en from "@/messages/en.json";
import fr from "@/messages/fr.json";
import securityEn from "@/messages/security/en.json";
import securityFr from "@/messages/security/fr.json";
import truenasEn from "@/messages/truenas/en.json";
import truenasFr from "@/messages/truenas/fr.json";

type SearchCopy = { title: string; description: string };
export type SiteSearchSection = SearchCopy & { anchor: string; href: string };
export type SiteSearchPage = SearchCopy & {
	slug: SeoPageSlug;
	href: string;
	sections: SiteSearchSection[];
};

export function buildSiteSearchIndex(locale: AppLocale): SiteSearchPage[] {
	const base = locale === "fr" ? fr : en;
	const security = locale === "fr" ? securityFr : securityEn;
	const ai = locale === "fr" ? aiFr : aiEn;
	const truenas = locale === "fr" ? truenasFr : truenasEn;
	// Project only public editorial fields, never whole message namespaces or live catalogs.
	const metadata = {
		index: base.home.meta,
		expertise: {
			title: base.expertisePage.metadataTitle,
			description: base.expertisePage.metadataDescription,
		},
		contact: base.contactPage.meta,
		security: security.securityPage.meta,
		"security/atlas": {
			title: security.atlasPage.title,
			description: security.atlasPage.description,
		},
		"security/atlas/models": {
			title: security.atlasModelsPage.title,
			description: security.atlasModelsPage.description,
		},
		"security/dsomm": security.dsommPage.meta,
		"security/lexique": security.securityGlossaryPage.meta,
		"security/compliance": {
			title: security.compliancePage.title,
			description: security.compliancePage.lead,
		},
		"security/ctem": {
			title: security.ctemPage.title,
			description: security.ctemPage.description,
		},
		"security/risk-management": {
			title: security.riskPage.title,
			description: security.riskPage.description,
		},
		"security/methodology": {
			title: security.methodologyPage.title,
			description: security.methodologyPage.description,
		},
		"security/yubikey": GUIDE_COPY[locale].meta,
		ai: ai.ai.meta,
		architecture: architectureMetadata(locale),
		"security/ciso": {
			title: `${base.ciso.title} — Alban Andrieu`,
			description: base.ciso.subtitle,
		},
		truenas: truenas.truenas.page.meta,
		link: {
			title: base.linkPage.metadataTitle,
			description: base.linkPage.metadataDescription,
		},
		email: {
			title: base.email.metadataTitle,
			description: base.email.metadataDescription,
		},
		nabla: base.nabla.metadata,
		cv: base.cvPage.meta,
		jm: { title: base.jm.pageTitle, description: base.jm.metadataDescription },
	} satisfies Record<SeoPageSlug, SearchCopy>;

	return SEO_PAGE_SLUGS.map((slug) => {
		const href = canonicalPagePath(slug, locale);
		const { title, description } = metadata[slug];
		const sections =
			slug === "security"
				? RESOURCE_SECTIONS.map(({ id, key }) => {
						const copy = security.securityPage.nativeSections[key];
						return {
							anchor: id,
							href: `${href}#${id}`,
							title: copy.title,
							description: copy.description,
						};
					})
				: slug === "security/methodology"
					? METHODOLOGY_METHODS.map(({ id }) => {
							const copy = security.methodologyPage.methods[id];
							const anchor = methodologyAnchor(id);
							return {
								anchor,
								href: `${href}#${anchor}`,
								title: copy.name,
								description: copy.purpose,
							};
						})
					: [];
		return { slug, href, title, description, sections };
	});
}
