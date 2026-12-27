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
import frConcepts from "@/data/security/atlas/fr/concepts.json";
import frPlatforms from "@/data/security/atlas/fr/platforms.json";
import frToolsA from "@/data/security/atlas/fr/tools-a.json";
import frToolsB from "@/data/security/atlas/fr/tools-b.json";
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
							</ExternalLink>.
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
					{detection && (
						<section className="resource-card" aria-labelledby="atlas-detection">
							<h2 id="atlas-detection">{t("detection")}</h2>
							<p>{t("detectionSummary")}</p>
							<ExternalLink href={detection.source}>{detection.name}</ExternalLink>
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
									<ExternalLink href={concept.source}>{concept.name}</ExternalLink>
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
