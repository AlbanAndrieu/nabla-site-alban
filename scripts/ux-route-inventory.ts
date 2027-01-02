import path from "node:path";
import { fileURLToPath } from "node:url";
import { routing } from "../i18n/routing";
import { getPolicyPage, POLICY_PAGE_SLUGS } from "../lib/policyPages";
import { canonicalPagePath, SEO_PAGE_SLUGS } from "../lib/sitePageCatalog";
import {
	buildUxRouteInventory,
	type RouteVariant,
} from "./lib/uxRouteInventory";

const ROOT = fileURLToPath(new URL("../", import.meta.url));

export function albanUxRouteInventory(root = ROOT) {
	const publicPaths = new Map<string, RouteVariant[]>();
	// Runtime homelab and portfolio access boundaries require an independent
	// receipt, not an unattended public-shell browser visit.
	const accessBoundaries = new Set([
		"architecture",
		"truenas",
		"services",
		"cv",
		"jm",
	]);
	for (const slug of SEO_PAGE_SLUGS) {
		if (accessBoundaries.has(slug)) continue;
		publicPaths.set(
			slug === "index" ? "/[locale]" : `/[locale]/${slug}`,
			routing.locales.map((locale) => ({
				locale,
				path: canonicalPagePath(slug, locale),
			})),
		);
	}
	const localizedPolicyPath = (
		locale: (typeof routing.locales)[number],
		route: string,
	) => `${locale === routing.defaultLocale ? "" : `/${locale}`}${route}`;
	publicPaths.set(
		"/[locale]/policy",
		routing.locales.map((locale) => ({
			locale,
			path: localizedPolicyPath(locale, "/policy"),
		})),
	);
	publicPaths.set(
		"/[locale]/policy/[policy]",
		POLICY_PAGE_SLUGS.flatMap((slug) =>
			routing.locales.map((locale) => ({
				locale,
				path: localizedPolicyPath(locale, getPolicyPage(slug).canonicalPath),
			})),
		),
	);
	return buildUxRouteInventory({
		root,
		locales: routing.locales,
		publicPaths,
		manualReasons: {
			"/[locale]/architecture": "homelab-access-boundary",
			"/[locale]/truenas": "homelab-access-boundary",
			"/[locale]/services": "homelab-access-boundary",
			"/[locale]/cv": "portfolio-access-boundary",
			"/[locale]/cv/[...path]": "portfolio-access-boundary",
			"/[locale]/jm": "portfolio-access-boundary",
			"/[locale]/jm/[review]": "portfolio-access-boundary",
			"/[locale]/account": "identity-flow",
			"/[locale]/login": "identity-flow",
			"/[locale]/support": "metered-ai-flow",
			"/[locale]/payment": "transaction-flow",
			"/[locale]/checkout": "transaction-flow",
			"/[locale]/checkout-tjm": "transaction-flow",
			"/[locale]/success": "transaction-flow",
			"/[locale]/cancel": "transaction-flow",
			"/[locale]/startup": "form-flow",
			"/[locale]/startup-thanks": "form-flow",
			"/[locale]/test": "test-flow",
		},
	});
}

if (
	process.argv[1] &&
	path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
	process.stdout.write(`${JSON.stringify(albanUxRouteInventory(), null, 2)}\n`);
}
