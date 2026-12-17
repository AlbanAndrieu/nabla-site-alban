import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import AnchoredHeading from "@/components/AnchoredHeading";
import TopAnchor from "@/components/TopAnchor";
import Container from "@/components/ui/Container";
import { routing } from "@/i18n/routing";
import {
	QUALITY_GLOSSARY_GROUPS,
	type QualityGlossaryGroup,
} from "@/lib/qualityGlossary";
import { NON_INDEXABLE_ROBOTS } from "@/lib/sitePageCatalog";
import styles from "./page.module.css";
import { DoorsDiagram, FlowDiagram } from "./QualityDiagrams";

type Copy = { title: string; text: string };
type GroupCopy = { title: string; intro: string };
type DiagramCopy = {
	label: string;
	caption: string;
	steps: Record<string, string>;
	gateTitle: string;
	gateInput: string;
	mergeTitle: string;
	twoWay: string;
	oneWay: string;
};

export async function generateMetadata({
	params,
}: PageProps<"/[locale]/quality-glossary">): Promise<Metadata> {
	const { locale } = await params;
	if (!hasLocale(routing.locales, locale)) return {};
	const t = await getTranslations({
		locale,
		namespace: "qualityGlossary.meta",
	});
	// Page de référence pour les liens « ? » des PR et de Slack, pas pour la recherche.
	return {
		title: t("title"),
		description: t("description"),
		robots: NON_INDEXABLE_ROBOTS,
	};
}

/** Met en forme le `code` en ligne des textes traduits, sans HTML dans les messages. */
function inline(text: string) {
	return text
		.split(/`([^`]+)`/)
		.map((part, index) =>
			index % 2 ? <code key={`${index}-${part}`}>{part}</code> : part,
		);
}

export default async function QualityGlossaryPage({
	params,
}: PageProps<"/[locale]/quality-glossary">) {
	const { locale } = await params;
	if (!hasLocale(routing.locales, locale)) notFound();
	setRequestLocale(locale);

	const t = await getTranslations({ locale, namespace: "qualityGlossary" });
	const groups = t.raw("groups") as Record<QualityGlossaryGroup, GroupCopy>;
	const terms = t.raw("terms") as Record<string, Copy>;
	const d = (key: string) => t.raw(`diagrams.${key}`) as DiagramCopy;
	const steps = (key: string) =>
		Object.entries(d(key).steps).map(([id, label]) => ({ id, label }));

	const diagrams: Record<QualityGlossaryGroup, React.ReactNode> = {
		levels: (
			<FlowDiagram
				label={d("levels").label}
				caption={d("levels").caption}
				steps={steps("levels")}
				emphasis="l3"
			/>
		),
		pass: (
			<FlowDiagram
				label={d("loop").label}
				caption={d("loop").caption}
				steps={steps("loop")}
				numbered
			/>
		),
		doors: (
			<DoorsDiagram
				label={d("doors").label}
				caption={d("doors").caption}
				gateTitle={d("doors").gateTitle}
				gateInput={d("doors").gateInput}
				mergeTitle={d("doors").mergeTitle}
				twoWay={d("doors").twoWay}
				oneWay={d("doors").oneWay}
			/>
		),
	};
	const groupIds = Object.keys(
		QUALITY_GLOSSARY_GROUPS,
	) as QualityGlossaryGroup[];

	return (
		<div className="site-content-page page-dark">
			<TopAnchor />
			<main id="main-content">
				<Container>
					<header className={styles.header}>
						<h1>{t("title")}</h1>
						<p className={styles.lead}>{t("intro")}</p>
					</header>

					<nav className={styles.toc} aria-label={t("tocLabel")}>
						<ul>
							{groupIds.map((group) => (
								<li key={group}>
									<a href={`#${group}`}>{groups[group].title}</a>
								</li>
							))}
						</ul>
					</nav>

					{groupIds.map((group) => (
						<section
							key={group}
							aria-labelledby={group}
							className={styles.group}
						>
							<AnchoredHeading id={group}>
								{groups[group].title}
							</AnchoredHeading>
							<p>{groups[group].intro}</p>
							{diagrams[group]}
							<div className={styles.terms}>
								{QUALITY_GLOSSARY_GROUPS[group].map((id) => (
									<article key={id} className={styles.term}>
										<AnchoredHeading as="h3" id={id}>
											{terms[id].title}
										</AnchoredHeading>
										<p>{inline(terms[id].text)}</p>
									</article>
								))}
							</div>
						</section>
					))}
				</Container>
			</main>
		</div>
	);
}
