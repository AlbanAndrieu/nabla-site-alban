import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import AtlasExplorer, {
	type AtlasCopy,
} from "@/components/security/AtlasExplorer";
import SecurityNav from "@/components/security/SecurityNav";
import TopAnchor from "@/components/TopAnchor";
import Container from "@/components/ui/Container";
import ExternalLink from "@/components/ui/ExternalLink";
import enConcepts from "@/data/security/atlas/en/concepts.json";
import enPlatforms from "@/data/security/atlas/en/platforms.json";
import enToolsA from "@/data/security/atlas/en/tools-a.json";
import enToolsB from "@/data/security/atlas/en/tools-b.json";
import forecast from "@/data/security/atlas/forecast-cyber-models.json";
import frConcepts from "@/data/security/atlas/fr/concepts.json";
import frPlatforms from "@/data/security/atlas/fr/platforms.json";
import frToolsA from "@/data/security/atlas/fr/tools-a.json";
import frToolsB from "@/data/security/atlas/fr/tools-b.json";
import atlasSources from "@/data/security/atlas/sources/manifest.json";
import { routing } from "@/i18n/routing";
import { buildPageMetadata } from "@/lib/socialMetadata";

type Props = { params: Promise<{ locale: string }> };
export const dynamic = "force-static";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
	const { locale } = await params;
	if (!hasLocale(routing.locales, locale)) return {};
	const t = await getTranslations({ locale, namespace: "atlasPage" });
	return buildPageMetadata({
		title: t("title"),
		description: t("description"),
		slug: "security/atlas",
		locale,
	});
}

export default async function AtlasPage({ params }: Props) {
	const { locale } = await params;
	if (!hasLocale(routing.locales, locale)) notFound();
	setRequestLocale(locale);
	const t = await getTranslations({ locale, namespace: "atlasPage" });
	const data = locale === "fr" ? frConcepts : enConcepts;
	const tools =
		locale === "fr" ? [...frToolsA, ...frToolsB] : [...enToolsA, ...enToolsB];
	const platforms = locale === "fr" ? frPlatforms : enPlatforms;
	const detection = data.concepts.find(
		(concept) => concept.id === "detection-reponse",
	);
	const number = new Intl.NumberFormat(locale);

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
				<SecurityNav locale={locale} active="atlas" />
				<Container>
					<section className="resource-card" aria-labelledby="atlas-source">
						<h2 id="atlas-source">{t("sourceTitle")}</h2>
						<p>
							{t("attribution")}{" "}
							<ExternalLink href={data.metadata.source}>
								Atlas AI Security — Etienne Debost / Eightwise
							</ExternalLink>{" "}
							·{" "}
							<ExternalLink href="https://creativecommons.org/licenses/by/4.0/">
								CC BY 4.0
							</ExternalLink>
							.
						</p>
						<p>{t("date", { date: data.metadata.dateModified })}</p>
						<p>
							{t("scope", {
								tools: number.format(tools.length),
								platforms: number.format(platforms.length),
								concepts: number.format(data.concepts.length),
							})}
						</p>
						<p>{t("limits")}</p>
						<ExternalLink href={data.metadata.exportUrl}>
							{t("download")}
						</ExternalLink>
					</section>
					<section className="resource-card" aria-labelledby="atlas-archives">
						<h2 id="atlas-archives">{t("otherAtlases")}</h2>
						<p>{t("archiveNote")}</p>
						<ul className="resource-list">
							{atlasSources.sources
								.filter((source) => source.locale === locale)
								.map((source) => (
									<li key={source.atlas}>
										<ExternalLink href={source.source}>
											Atlas AI {source.atlas.toUpperCase()}
										</ExternalLink>
										{" — "}
										{t("scope", {
											tools: number.format(source.counts.tools),
											platforms: number.format(source.counts.platforms),
											concepts: number.format(source.counts.concepts),
										})}
									</li>
								))}
						</ul>
						<ExternalLink href="https://github.com/AlbanAndrieu/nabla-site-alban/tree/master/data/security/atlas">
							{t("archiveLink")}
						</ExternalLink>
					</section>
					<section
						className="resource-card"
						aria-labelledby="atlas-cyber-models"
					>
						<h2 id="atlas-cyber-models">{t("cyberModels")}</h2>
						<p>{t("date", { date: forecast.dateModified })}</p>
						<p>
							{t("cyberScope", {
								catalog: number.format(forecast.catalogCount),
								cohort: number.format(forecast.benchmarkCount),
								scored: number.format(forecast.scoredCount),
							})}
						</p>
						<p>
							<ExternalLink href={forecast.catalogSource}>
								{t("forecastEntry")}
							</ExternalLink>
							{" · "}
							<ExternalLink href={forecast.benchmarkSource}>
								{t("benchmarkRefs")}
							</ExternalLink>
							{" · "}
							<ExternalLink href={forecast.methodology}>
								{t("forecastMethod")}
							</ExternalLink>
						</p>
						<ul className="resource-list">
							{forecast.specialized.map((model) => (
								<li key={model.name}>
									<ExternalLink href={model.source}>{model.name}</ExternalLink>
									{" — "}
									{model.provider}
									{model.releaseDate ? ` · ${model.releaseDate}` : ""}
									<p>
										{t(model.inForecast ? "forecastEntry" : "supplementEntry")}
										{" · "}
										{t(
											model.cyberScoreAvailable === null
												? "scoreUnknown"
												: model.cyberScoreAvailable
													? "scoreAvailable"
													: "scoreMissing",
										)}
									</p>
								</li>
							))}
						</ul>
						<details>
							<summary>{t("forecastCompare")}</summary>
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
						<details>
							<summary>{t("benchmarkRefs")}</summary>
							<ul className="resource-list">
								{forecast.benchmarks.map((benchmark) => (
									<li key={benchmark.name}>
										<ExternalLink href={benchmark.source}>
											{benchmark.name}
										</ExternalLink>
									</li>
								))}
							</ul>
						</details>
					</section>
					{detection && (
						<section
							className="resource-card"
							aria-labelledby="atlas-detection"
						>
							<h2 id="atlas-detection">{t("detection")}</h2>
							<p>{t("detectionSummary")}</p>
							<ExternalLink href={detection.source}>
								{detection.name}
							</ExternalLink>
						</section>
					)}
					<section className="resource-card" aria-labelledby="atlas-catalog">
						<h2 id="atlas-catalog">{t("catalog")}</h2>
						<AtlasExplorer
							tools={tools}
							platforms={platforms}
							locale={locale}
							copy={t.raw("filters") as AtlasCopy}
						/>
					</section>
					<section className="resource-card" aria-labelledby="atlas-concepts">
						<h2 id="atlas-concepts">{t("concepts")}</h2>
						<ul className="resource-list">
							{data.concepts.map((concept) => (
								<li key={concept.id}>
									<ExternalLink href={concept.source}>
										{concept.name}
									</ExternalLink>
									<p>{concept.description}</p>
								</li>
							))}
						</ul>
					</section>
				</Container>
			</main>
		</div>
	);
}
