import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import SecurityNav from "@/components/security/SecurityNav";
import TopAnchor from "@/components/TopAnchor";
import ExternalLink from "@/components/ui/ExternalLink";
import { routing } from "@/i18n/routing";
import {
	CSF_FUNCTIONS,
	METHODOLOGY_GROUPS,
	METHODOLOGY_PHASES,
	methodologyAnchor,
} from "@/lib/securityMethodology";
import { canonicalPagePath } from "@/lib/sitePageCatalog";
import { buildPageMetadata } from "@/lib/socialMetadata";
import styles from "./page.module.css";

export const dynamic = "force-static";

export async function generateMetadata({
	params,
}: PageProps<"/[locale]/security/methodology">): Promise<Metadata> {
	const { locale } = await params;
	if (!hasLocale(routing.locales, locale)) return {};
	const t = await getTranslations({ locale, namespace: "methodologyPage" });
	return buildPageMetadata({
		title: t("title"),
		description: t("description"),
		slug: "security/methodology",
		locale,
	});
}

export default async function MethodologyPage({
	params,
}: PageProps<"/[locale]/security/methodology">) {
	const { locale } = await params;
	if (!hasLocale(routing.locales, locale)) notFound();
	setRequestLocale(locale);
	const t = await getTranslations({ locale, namespace: "methodologyPage" });

	return (
		<>
			<TopAnchor />
			<main id="main-content" className="site-content-page page-ciso page-dark">
				<section
					className="hero-section ciso-hero"
					aria-labelledby="methodology-title"
				>
					<div className="hero-content">
						<h1 id="methodology-title" className="hero-title">
							{t("title")}
						</h1>
						<p className="hero-subtitle">{t("lead")}</p>
					</div>
				</section>
				<SecurityNav locale={locale} active="methodology" />
				<div className={`ciso-content ${styles.content}`}>
					<section
						className="ciso-card ciso-card--wide"
						aria-labelledby="methodology-csf"
					>
						<h2 id="methodology-csf">{t("csfTitle")}</h2>
						<p>{t("csfLead")}</p>
						<dl className={styles.functionGrid}>
							{CSF_FUNCTIONS.map((id) => (
								<div key={id}>
									<dt>{t(`functions.${id}.name`)}</dt>
									<dd>{t(`functions.${id}.question`)}</dd>
								</div>
							))}
						</dl>
						<p className={styles.note}>{t("chain")}</p>
						<p>{t("boundary")}</p>
					</section>
					{METHODOLOGY_GROUPS.map((group) => (
						<section
							className="ciso-card ciso-card--wide"
							key={group.id}
							aria-labelledby={`methodology-${group.id}`}
						>
							<h2 id={`methodology-${group.id}`}>{t(`groups.${group.id}`)}</h2>
							<div className={styles.directory}>
								{group.methods.map((method) => (
									<article
										key={method.id}
										className={styles.method}
										id={methodologyAnchor(method.id)}
									>
										<h3>{t(`methods.${method.id}.name`)}</h3>
										<p>{t(`methods.${method.id}.purpose`)}</p>
										<dl>
											<div>
												<dt>{t("application")}</dt>
												<dd>{t(`methods.${method.id}.application`)}</dd>
											</div>
											<div>
												<dt>{t("evidence")}</dt>
												<dd>{t(`methods.${method.id}.evidence`)}</dd>
											</div>
										</dl>
										<div className={styles.links}>
											<ExternalLink href={method.href}>
												{t("reference", {
													name: t(`methods.${method.id}.name`),
												})}
											</ExternalLink>
											{"page" in method && (
												<a href={canonicalPagePath(method.page, locale)}>
													{t("guide", { name: t(`methods.${method.id}.name`) })}
												</a>
											)}
										</div>
									</article>
								))}
							</div>
						</section>
					))}
					<section
						className="ciso-card ciso-card--wide"
						aria-labelledby="methodology-roadmap"
					>
						<h2 id="methodology-roadmap">{t("roadmapTitle")}</h2>
						<p>{t("roadmapLead")}</p>
						<ol className={styles.phases}>
							{METHODOLOGY_PHASES.map((id) => (
								<li key={id}>
									<h3>{t(`phases.${id}.title`)}</h3>
									<p>{t(`phases.${id}.actions`)}</p>
									<p>
										<strong>{t("deliverable")}</strong>{" "}
										{t(`phases.${id}.deliverable`)}
									</p>
								</li>
							))}
						</ol>
						<p className={styles.note}>{t("guardrails")}</p>
					</section>
				</div>
			</main>
		</>
	);
}
