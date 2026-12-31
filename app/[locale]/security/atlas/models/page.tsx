import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import CyberModelExplorer, {
	type CyberCopy,
} from "@/components/security/CyberModelExplorer";
import styles from "@/components/security/CyberModels.module.css";
import SecurityNav from "@/components/security/SecurityNav";
import TopAnchor from "@/components/TopAnchor";
import Container from "@/components/ui/Container";
import dataStyles from "@/components/ui/DataView.module.css";
import ExternalLink from "@/components/ui/ExternalLink";
import profiles from "@/data/security/atlas/cyber-model-profiles.json";
import forecast from "@/data/security/atlas/forecast-cyber-models.json";
import { routing } from "@/i18n/routing";
import type { CyberModel } from "@/lib/cyberModelAtlas";
import { buildPageMetadata } from "@/lib/socialMetadata";

type Props = { params: Promise<{ locale: string }> };
export const dynamic = "force-static";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
	const { locale } = await params;
	if (!hasLocale(routing.locales, locale)) return {};
	const t = await getTranslations({ locale, namespace: "atlasModelsPage" });
	return buildPageMetadata({
		title: t("title"),
		description: t("description"),
		slug: "security/atlas/models",
		locale,
	});
}

export default async function CyberModelsPage({ params }: Props) {
	const { locale } = await params;
	if (!hasLocale(routing.locales, locale)) notFound();
	setRequestLocale(locale);
	const t = await getTranslations({ locale, namespace: "atlasModelsPage" });
	const copy = t.raw("explorer") as CyberCopy;
	return (
		<div className="site-content-page page-security">
			<TopAnchor />
			<header className="hero-section">
				<Container>
					<h1>{t("title")}</h1>
					<p>{t("description")}</p>
				</Container>
			</header>
			<main id="main-content" className="security-resources">
				<SecurityNav locale={locale} active="atlasModels" />
				<Container>
					<p>
						<a
							href={locale === "fr" ? "/fr/security/atlas" : "/security/atlas"}
						>
							{t("back")}
						</a>
					</p>
					<section className="resource-card" aria-labelledby="model-evidence">
						<h2 id="model-evidence">{t("methodTitle")}</h2>
						<p>{t("date", { date: profiles.reviewedAt })}</p>
						<p>{t("method")}</p>
						<p>{t("licenseNote")}</p>
						<p>
							{t("scopeNote", {
								catalog: forecast.catalogCount,
								cohort: forecast.benchmarkCount,
								scored: forecast.scoredCount,
							})}
						</p>
						<ExternalLink
							className={styles.referenceLink}
							href={forecast.methodology}
						>
							{t("forecastMethod")}
						</ExternalLink>
					</section>
					<section className="resource-card" aria-label={t("comparison")}>
						<CyberModelExplorer
							models={profiles.models as CyberModel[]}
							copy={copy}
						/>
					</section>
					<section className="resource-card" aria-labelledby="cyber-benchmarks">
						<h2 id="cyber-benchmarks">{t("benchmarks")}</h2>
						<p>{t("benchmarkNote")}</p>
						<div
							className={dataStyles.tableScroll}
							role="region"
							aria-label={t("benchmarks")}
							tabIndex={0}
						>
							<table className={dataStyles.referenceTable}>
								<thead>
									<tr>
										<th scope="col">{t("benchmark")}</th>
										<th scope="col">{t("domain")}</th>
										<th scope="col">{t("metric")}</th>
										<th scope="col">{t("source")}</th>
									</tr>
								</thead>
								<tbody>
									{profiles.benchmarks.map((benchmark) => (
										<tr key={benchmark.id}>
											<th scope="row">{benchmark.name}</th>
											<td>{t(`benchmarkDomains.${benchmark.axis}`)}</td>
											<td>{t(`benchmarkMetrics.${benchmark.id}`)}</td>
											<td>
												<ExternalLink href={benchmark.source}>
													{benchmark.publisher}
												</ExternalLink>
											</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
					</section>
					<section className="resource-card" aria-labelledby="cyber-general">
						<h2 id="cyber-general">{t("comparators")}</h2>
						<p>{t("comparatorNote")}</p>
						<details>
							<summary>
								{t("comparatorList", { count: forecast.comparators.length })}
							</summary>
							<ul className="resource-list">
								{forecast.comparators.map((model) => (
									<li key={model.name}>
										<ExternalLink href={model.source}>
											{model.name}
										</ExternalLink>
									</li>
								))}
							</ul>
						</details>
						<ExternalLink
							className={styles.referenceLink}
							href={forecast.benchmarkSource}
						>
							{t("forecastBenchmarks")}
						</ExternalLink>
					</section>
				</Container>
			</main>
		</div>
	);
}
