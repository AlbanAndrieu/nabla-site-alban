"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import SiteSearch from "@/components/SiteSearch";
import ThemeToggle from "@/components/ThemeToggle";
import Container from "@/components/ui/Container";
import { canonicalPagePath } from "@/lib/sitePageCatalog";
import styles from "./RouteHeader.module.css";

export const ROUTE_HEADER_LANGUAGE_SWITCHER_ENABLED =
	process.env.NEXT_PUBLIC_ENABLE_LOCALE_SWITCHER !== "false";

const ROUTE_HEADER_LABELS = {
	en: {
		breadcrumb: "Breadcrumb",
		home: "Home",
	},
	fr: {
		breadcrumb: "Fil d’Ariane",
		home: "Accueil",
	},
} as const;

// Nom de chaque langue dans sa propre langue, français d'abord (demande du 24/12).
const LOCALES = [
	{ code: "fr", name: "Français" },
	{ code: "en", name: "English" },
] as const;

const PRIMARY_PAGES = [
	"expertise",
	"security",
	"nabla",
	"truenas",
	"contact",
] as const;

function routeParts(pathname: string) {
	const parts = pathname.split("/").filter(Boolean);
	if (parts[0] === "en" || parts[0] === "fr") parts.shift();
	return parts.map((part) => part.replace(/\.html$/, ""));
}

function localizedPath(locale: string, parts: string[]) {
	return (
		`${locale === "fr" ? "/fr" : ""}${parts.length ? `/${parts.join("/")}` : ""}` ||
		"/"
	);
}

function parentLabel(segment: string, locale: string) {
	const labels: Record<string, { en: string; fr: string }> = {
		security: { en: "Security", fr: "Sécurité" },
		cv: { en: "CV", fr: "CV" },
		jm: { en: "Jus Mundi", fr: "Jus Mundi" },
	};
	return (
		labels[segment]?.[locale === "fr" ? "fr" : "en"] ??
		segment.replace(/-/g, " ").replace(/^./, (letter) => letter.toUpperCase())
	);
}

export default function RouteHeader() {
	const locale = useLocale();
	const t = useTranslations("site");
	const pathname = usePathname();
	const parts = routeParts(pathname);
	const showLanguageSwitcher = ROUTE_HEADER_LANGUAGE_SWITCHER_ENABLED;
	const labels = ROUTE_HEADER_LABELS[locale === "fr" ? "fr" : "en"];

	const parentParts = parts.slice(0, -1);
	const parentSegment = parentParts.at(-1);
	const homeHref = localizedPath(locale, []);
	const parentHref = parentParts.length
		? localizedPath(locale, parentParts)
		: null;

	const headerClassName = parentHref
		? styles.header
		: `${styles.header} ${styles.root}`;

	return (
		<header className={headerClassName}>
			<Container className={styles.inner}>
				{parentHref && parentSegment ? (
					<nav className={styles.nav} aria-label={labels.breadcrumb}>
						<Link className={styles.parent} href={parentHref}>
							<i className="fas fa-arrow-left" aria-hidden="true" />
							<span>{parentLabel(parentSegment, locale)}</span>
						</Link>
					</nav>
				) : null}
				<div className={styles.controls}>
					<SiteSearch key={locale} locale={locale === "fr" ? "fr" : "en"} />
					<a
						className={styles.control}
						href="/feed.xml"
						aria-label={t("rssFeedAria")}
						title={t("rssFeedAria")}
					>
						<i className="fas fa-rss" aria-hidden="true" />
					</a>
					<Link
						className={styles.control}
						href={homeHref}
						aria-label={labels.home}
						title={labels.home}
						aria-current={!parts.length ? "page" : undefined}
					>
						<i className="fas fa-home" aria-hidden="true" />
					</Link>
					{showLanguageSwitcher ? (
						<nav
							id="route-header-locale"
							className={styles.locale}
							aria-label={t("switchLanguage")}
						>
							{LOCALES.map(({ code, name }) => (
								<Link
									key={code}
									className={styles.control}
									// Sans suffixe .html : les pages historiques y redirigent elles-mêmes.
									href={localizedPath(code, parts)}
									prefetch={false}
									lang={code}
									hrefLang={code}
									aria-label={name}
									title={name}
									aria-current={locale === code ? "true" : undefined}
								>
									{code.toUpperCase()}
								</Link>
							))}
						</nav>
					) : null}
					<ThemeToggle locale={locale === "fr" ? "fr" : "en"} />
				</div>
				<nav className={styles.primary} aria-label={t("navigation.label")}>
					<ul className={styles.primaryList}>
						{PRIMARY_PAGES.map((slug) => {
							const href = canonicalPagePath(
								slug,
								locale === "fr" ? "fr" : "en",
							);
							const current = parts.join("/") === slug;
							const activeSection = parts[0] === slug;
							return (
								<li key={slug}>
									<Link
										className={styles.primaryLink}
										href={href}
										prefetch={false}
										aria-current={
											current ? "page" : activeSection ? "location" : undefined
										}
									>
										{t(`navigation.${slug}`)}
									</Link>
								</li>
							);
						})}
					</ul>
				</nav>
			</Container>
		</header>
	);
}
