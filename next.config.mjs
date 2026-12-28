import path from "node:path";
import { fileURLToPath } from "node:url";

import createNextIntlPlugin from "next-intl/plugin";

import {
	HTML_ROUTE_SLUGS,
	SECURITY_MOVED_SLUGS,
	SECURITY_ROUTE_REDIRECTS,
	SEO_HTML_MIGRATION_SLUGS,
} from "./lib/htmlRoutes.config.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

/** Non-SEO legacy HTML routes that still render through App Router. */
const htmlPageBeforeFiles = HTML_ROUTE_SLUGS.flatMap((slug) => [
	{ source: `/${slug}.html`, destination: `/en/${slug}` },
	{ source: `/en/${slug}.html`, destination: `/en/${slug}` },
	{ source: `/fr/${slug}.html`, destination: `/fr/${slug}` },
]);

/** Old SEO `*.html` URLs permanently move to their clean canonical routes. */
const seoHtmlRedirects = SEO_HTML_MIGRATION_SLUGS.flatMap((slug) => [
	{ source: `/${slug}.html`, destination: `/${slug}`, permanent: true },
	{ source: `/en/${slug}.html`, destination: `/${slug}`, permanent: true },
	{ source: `/fr/${slug}.html`, destination: `/fr/${slug}`, permanent: true },
]);

/** Historical SEO entry points that already had extensionless canonicals. */
const seoIndexRedirects = [
	{ source: "/index.html", destination: "/", permanent: true },
	{ source: "/en/index.html", destination: "/", permanent: true },
	{ source: "/fr/index.html", destination: "/fr", permanent: true },
	{ source: "/cv/index.html", destination: "/cv", permanent: true },
	{ source: "/en/cv/index.html", destination: "/cv", permanent: true },
	{ source: "/fr/cv/index.html", destination: "/fr/cv", permanent: true },
];

/** Non-SEO extensionless URLs keep their legacy HTML canonical form for now. */
const canonicalHtmlRedirects = HTML_ROUTE_SLUGS.flatMap((slug) => [
	{ source: `/${slug}`, destination: `/${slug}.html`, permanent: true },
	{ source: `/fr/${slug}`, destination: `/fr/${slug}.html`, permanent: true },
]);

const policyNames = [
	"legal",
	"impressum",
	"privacy_policy",
	"service_terms",
	"cookie_policy",
	"accessibility_statement",
];

/** Policy HTML files remain archival sources; public navigation uses native clean routes. */
const policyHtmlRedirects = policyNames.flatMap((name) => [
	{
		source: `/policy/${name}.html`,
		destination: `/policy/${name}`,
		permanent: true,
	},
	{
		source: `/en/policy/${name}.html`,
		destination: `/policy/${name}`,
		permanent: true,
	},
	{
		source: `/fr/policy/${name}.html`,
		destination: `/fr/policy/${name}`,
		permanent: true,
	},
]);

/*
 * Sans proxy Next : chaque appel du middleware coûtait ~86 ms de CPU actif
 * Vercel (85 % du quota Hobby le 12/12/2026). Le préfixe `as-needed` de
 * next-intl est rendu par des règles statiques, évaluées au CDN sans fonction.
 * Pas de détection de langue : un navigateur français ne pourrait plus revenir
 * à la version anglaise sans le cookie que posait le middleware.
 */
const DEFAULT_LOCALE = "en";
const unprefixedLocaleRewrites = [
	{ source: "/", destination: `/${DEFAULT_LOCALE}` },
	{
		// Exclut les locales, l'API, les internes Next/Vercel et tout fichier (point).
		source: "/:path((?!api(?:/|$)|_next/|_vercel/|en(?:/|$)|fr(?:/|$))[^.]+)",
		destination: `/${DEFAULT_LOCALE}/:path`,
	},
];
/** URL canonique sans préfixe pour la locale par défaut, en 307 comme next-intl. */
const defaultLocalePrefixRedirects = [
	{ source: `/${DEFAULT_LOCALE}`, destination: "/", permanent: false },
	{
		source: `/${DEFAULT_LOCALE}/:path*`,
		destination: "/:path*",
		permanent: false,
	},
];

/*
 * Une URL `.html` de premier niveau inconnue finit en 404 statique : le CDN y
 * mettrait `public, max-age=0` et aucun noindex. L'ancien proxy posait ces deux
 * en-têtes ; une règle statique le fait sans fonction.
 */
const knownTopLevelHtml = [
	...HTML_ROUTE_SLUGS,
	...SECURITY_MOVED_SLUGS,
	...SEO_HTML_MIGRATION_SLUGS,
	"index",
	"checkout",
	"checkout-tjm",
].join("|");
const unknownHtmlHeaders = {
	source: `/:file((?!(?:${knownTopLevelHtml})\\.html$)[^/]+\\.html)`,
	headers: [
		{ key: "Cache-Control", value: "no-store, max-age=0" },
		{ key: "X-Robots-Tag", value: "noindex, nofollow" },
	],
};

const baselineSecurityHeaders = [
	{ key: "X-Content-Type-Options", value: "nosniff" },
	{ key: "X-Frame-Options", value: "SAMEORIGIN" },
	{ key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
	{
		key: "Permissions-Policy",
		value: "camera=(), microphone=(), geolocation=()",
	},
];

const nextConfig = {
	reactStrictMode: true,
	// Vercel keeps its normal build; Talos image alone emits the full Node server.
	...(process.env.NABLA_K8S_BUILD === "1" ? { output: "standalone" } : {}),
	poweredByHeader: false,
	/** AGENTS.md is curated by hand: stop `next dev` from injecting its generic agent-rules block. */
	agentRules: false,
	experimental: {
		/** Required because the root layout lives below the dynamic `[locale]` segment. */
		globalNotFound: true,
	},
	allowedDevOrigins: ["172.17.0.57"],
	/** Parent `package-lock.json` exists; pin app root so Turbopack does not infer the wrong workspace. */
	turbopack: {
		root: __dirname,
	},
	async headers() {
		return [
			{
				source: "/:path*",
				headers: baselineSecurityHeaders,
			},
			unknownHtmlHeaders,
		];
	},
	async redirects() {
		return [
			...SECURITY_ROUTE_REDIRECTS,
			...seoHtmlRedirects,
			...seoIndexRedirects,
			...canonicalHtmlRedirects,
			...policyHtmlRedirects,
			...defaultLocalePrefixRedirects,
		];
	},
	async rewrites() {
		return {
			beforeFiles: [...htmlPageBeforeFiles, ...unprefixedLocaleRewrites],
			afterFiles: [],
			fallback: [],
		};
	},
};

export default withNextIntl(nextConfig);
