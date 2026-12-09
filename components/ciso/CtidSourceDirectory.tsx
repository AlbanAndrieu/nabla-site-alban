import type { AppLocale } from "@/i18n/routing";
import { catalogCategories, type NewsCategory } from "@/lib/securityTaxonomy";
import approvedSources from "../../public/ciso-rss-feeds.json";
import styles from "./CtidIntelligence.module.css";

/** Static registry, not a claim that FreshRSS has imported or polled these feeds. */
export default function CtidSourceDirectory({
	locale,
	categories,
}: {
	locale: AppLocale;
	categories: Record<NewsCategory, string>;
}) {
	const fr = locale === "fr";
	return (
		<details className={styles.sourceDirectory}>
			<summary>
				{fr ? "Sources déclarées par domaine" : "Declared sources by domain"} (
				{approvedSources.sources.length})
			</summary>
			<p className={styles.notice}>
				{fr
					? "Liste de référence : import et fraîcheur des abonnements FreshRSS non garantis."
					: "Reference list: FreshRSS subscription import and freshness are not guaranteed."}
			</p>
			<div className={styles.sourceDomains}>
				{catalogCategories.map((category) => {
					const feeds = approvedSources.sources.filter(
						(source) => source.category === category,
					);
					return (
						<details key={category} className={styles.disclosure}>
							<summary>
								{categories[category]} ({feeds.length})
							</summary>
							<ul>
								{feeds.map((source) => (
									<li key={source.url}>
										<a href={source.url}>{source.title}</a>
										{source.kind === "project" &&
											(fr ? " · Projet" : " · Project")}
									</li>
								))}
							</ul>
						</details>
					);
				})}
			</div>
		</details>
	);
}
