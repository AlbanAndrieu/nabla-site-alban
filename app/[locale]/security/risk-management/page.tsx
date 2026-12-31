import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import SecurityNav from "@/components/security/SecurityNav";
import TopAnchor from "@/components/TopAnchor";
import dataStyles from "@/components/ui/DataView.module.css";
import ExternalLink from "@/components/ui/ExternalLink";
import { routing } from "@/i18n/routing";
import { illustrativeRisk, RISK_LEVELS } from "@/lib/securityRisk";
import { canonicalPagePath } from "@/lib/sitePageCatalog";
import { buildPageMetadata } from "@/lib/socialMetadata";
import styles from "./page.module.css";

const concepts = [
	"asset",
	"threat",
	"vulnerability",
	"exposure",
	"scenario",
	"likelihood",
	"impact",
	"risk",
	"inherent",
	"current",
	"residual",
	"target",
	"appetite",
	"tolerance",
	"owner",
	"control",
	"register",
	"kri",
	"kpi",
] as const;
const treatments = ["avoid", "reduce", "share", "accept"] as const;
const sources = [
	{
		id: "ebios",
		href: "https://cyber.gouv.fr/securisation/analyse-des-risques/methode-ebios-rm/",
	},
	{ id: "nist", href: "https://csrc.nist.gov/pubs/sp/800/30/r1/final" },
	{
		id: "cvss",
		href: "https://www.first.org/cvss/v4.0/specification-document",
	},
	{ id: "epss", href: "https://www.first.org/epss/" },
	{
		id: "kev",
		href: "https://www.cisa.gov/known-exploited-vulnerabilities-catalog",
	},
] as const;
const examples = [
	{ id: "inherent", likelihood: 4, impact: 5 },
	{ id: "residual", likelihood: 2, impact: 5 },
	{ id: "target", likelihood: 1, impact: 5 },
] as const;

export const dynamic = "force-static";

export async function generateMetadata({
	params,
}: PageProps<"/[locale]/security/risk-management">): Promise<Metadata> {
	const { locale } = await params;
	if (!hasLocale(routing.locales, locale)) return {};
	const t = await getTranslations({ locale, namespace: "riskPage" });
	return buildPageMetadata({
		title: t("title"),
		description: t("description"),
		slug: "security/risk-management",
		locale,
	});
}

export default async function RiskManagementPage({
	params,
}: PageProps<"/[locale]/security/risk-management">) {
	const { locale } = await params;
	if (!hasLocale(routing.locales, locale)) notFound();
	setRequestLocale(locale);
	const t = await getTranslations({ locale, namespace: "riskPage" });

	return (
		<>
			<TopAnchor />
			<main id="main-content" className="site-content-page page-ciso page-dark">
				<section
					className="hero-section ciso-hero"
					aria-labelledby="risk-title"
				>
					<div className="hero-content">
						<h1 id="risk-title" className="hero-title">
							{t("title")}
						</h1>
						<p className="hero-subtitle">{t("lead")}</p>
					</div>
				</section>
				<SecurityNav locale={locale} active="risk" />
				<div className={`ciso-content ${styles.content}`}>
					<section
						className="ciso-card ciso-card--wide"
						aria-labelledby="risk-matrix"
					>
						<h2 id="risk-matrix">{t("matrixTitle")}</h2>
						<p>{t("matrixLead")}</p>
						<div
							className={dataStyles.tableScroll}
							role="region"
							aria-labelledby="risk-matrix"
							tabIndex={0}
						>
							<table className={styles.matrix}>
								<caption>{t("matrixCaption")}</caption>
								<thead>
									<tr>
										<th scope="col">{t("axes")}</th>
										{RISK_LEVELS.map((impact) => (
											<th key={impact} scope="col">
												{impact}
											</th>
										))}
									</tr>
								</thead>
								<tbody>
									{[...RISK_LEVELS].reverse().map((likelihood) => (
										<tr key={likelihood}>
											<th scope="row">{likelihood}</th>
											{RISK_LEVELS.map((impact) => {
												const { score, band } = illustrativeRisk(
													likelihood,
													impact,
												);
												return (
													<td key={impact} className={styles[band]}>
														{score}
														<span>{t(`bands.${band}`)}</span>
													</td>
												);
											})}
										</tr>
									))}
								</tbody>
							</table>
						</div>
						<p>{t("scale")}</p>
						<p className={styles.note}>{t("matrixCaveat")}</p>
					</section>
					<section
						className="ciso-card ciso-card--wide"
						aria-labelledby="risk-vocabulary"
					>
						<h2 id="risk-vocabulary">{t("vocabularyTitle")}</h2>
						<dl className={styles.definitions}>
							{concepts.map((key) => (
								<div key={key}>
									<dt>{t(`concepts.${key}.term`)}</dt>
									<dd>{t(`concepts.${key}.definition`)}</dd>
								</div>
							))}
						</dl>
						<a href={canonicalPagePath("security/lexique", locale)}>
							{t("glossaryLink")}
						</a>
					</section>
					<section
						className="ciso-card ciso-card--wide"
						aria-labelledby="risk-treatment"
					>
						<h2 id="risk-treatment">{t("treatmentTitle")}</h2>
						<p>{t("process")}</p>
						<dl className={styles.definitions}>
							{treatments.map((key) => (
								<div key={key}>
									<dt>{t(`treatments.${key}.term`)}</dt>
									<dd>{t(`treatments.${key}.definition`)}</dd>
								</div>
							))}
						</dl>
						<p>{t("record")}</p>
						<p>{t("monitoring")}</p>
					</section>
					<section
						className="ciso-card ciso-card--wide"
						aria-labelledby="risk-example"
					>
						<h2 id="risk-example">{t("exampleTitle")}</h2>
						<p>{t("exampleLead")}</p>
						<ul className={styles.example}>
							{examples.map(({ id, likelihood, impact }) => {
								const { score, band } = illustrativeRisk(likelihood, impact);
								return (
									<li key={id}>
										<h3>{t(`examples.${id}`)}</h3>
										<strong>
											{likelihood} × {impact} = {score}
										</strong>
										<span>{t(`bands.${band}`)}</span>
									</li>
								);
							})}
						</ul>
						<p className={styles.note}>{t("exampleDecision")}</p>
					</section>
					<section
						className="ciso-card ciso-card--wide"
						aria-labelledby="risk-signals"
					>
						<h2 id="risk-signals">{t("signalsTitle")}</h2>
						<dl className={styles.definitions}>
							{(["cvss", "epss", "kev"] as const).map((signal) => (
								<div key={signal}>
									<dt>{signal.toUpperCase()}</dt>
									<dd>{t(`signals.${signal}`)}</dd>
								</div>
							))}
						</dl>
						<p>{t("context")}</p>
						<p>{t("ctemRelation")}</p>
						<a href={canonicalPagePath("security/ctem", locale)}>
							{t("ctemLink")}
						</a>
					</section>
					<section
						className="ciso-card ciso-card--wide"
						aria-labelledby="risk-sources"
					>
						<h2 id="risk-sources">{t("sourcesTitle")}</h2>
						<ul>
							{sources.map(({ id, href }) => (
								<li key={id}>
									<ExternalLink href={href}>{t(`sources.${id}`)}</ExternalLink>
								</li>
							))}
						</ul>
					</section>
				</div>
			</main>
		</>
	);
}
