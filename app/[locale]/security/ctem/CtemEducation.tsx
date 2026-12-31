import { getTranslations } from "next-intl/server";
import ExternalLink from "@/components/ui/ExternalLink";
import type { AppLocale } from "@/i18n/routing";
import { canonicalPagePath } from "@/lib/sitePageCatalog";
import styles from "./page.module.css";

const families = ["easm", "caasm", "bas", "rbvm", "aspm", "cnapp"] as const;
const comparisons = ["scope", "priority", "validation", "output"] as const;

export default async function CtemEducation({ locale }: { locale: AppLocale }) {
	const t = await getTranslations({ locale, namespace: "ctemPage.education" });
	return (
		<>
			<section
				className="ciso-card ciso-card--wide"
				aria-labelledby="ctem-families"
			>
				<h2 id="ctem-families">{t("familiesTitle")}</h2>
				<p>{t("familiesLead")}</p>
				<dl className={styles.glossary}>
					{families.map((key) => (
						<div key={key}>
							<dt>{t(`families.${key}.term`)}</dt>
							<dd>{t(`families.${key}.definition`)}</dd>
							<dd className={styles.feedback}>{t(`families.${key}.role`)}</dd>
							<dd>{t(`families.${key}.example`)}</dd>
						</div>
					))}
				</dl>
			</section>
			<section
				className="ciso-card ciso-card--wide"
				aria-labelledby="ctem-comparison"
			>
				<h2 id="ctem-comparison">{t("comparisonTitle")}</h2>
				<p>{t("comparisonLead")}</p>
				<p>{t("comparisonExample")}</p>
				<div className={styles.glossary}>
					{comparisons.map((key) => (
						<article key={key}>
							<h3>{t(`comparison.${key}.criterion`)}</h3>
							<p>
								<strong>{t("vmLabel")} :</strong> {t(`comparison.${key}.vm`)}
							</p>
							<p>
								<strong>CTEM :</strong> {t(`comparison.${key}.ctem`)}
							</p>
						</article>
					))}
				</div>
			</section>
			<section
				className="ciso-card ciso-card--wide"
				aria-labelledby="ctem-scenario"
			>
				<h2 id="ctem-scenario">{t("scenarioTitle")}</h2>
				<p>{t("scenarioLead")}</p>
				<ol>
					{(
						["scope", "discover", "prioritize", "validate", "mobilize"] as const
					).map((key) => (
						<li key={key}>{t(`scenario.${key}`)}</li>
					))}
				</ol>
				<p>{t("metrics")}</p>
				<p>{t("riskRelation")}</p>
				<p>
					<a href={canonicalPagePath("security/risk-management", locale)}>
						{t("riskLink")}
					</a>
				</p>
				<p>
					<ExternalLink href="https://ctem.org/docs/stages/">
						{t("reference")}
					</ExternalLink>
				</p>
			</section>
		</>
	);
}
