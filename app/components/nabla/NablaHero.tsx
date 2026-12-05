import { getTranslations } from "next-intl/server";
import ActionLink from "@/components/ui/ActionLink";
import type { AppLocale } from "@/i18n/routing";
import { canonicalPagePath } from "@/lib/sitePageCatalog";
import styles from "./NablaHero.module.css";

export default async function NablaHero({ locale }: { locale: AppLocale }) {
	const t = await getTranslations({ locale, namespace: "nabla.hero" });

	return (
		<section
			id="home"
			className={styles.hero}
			aria-labelledby="nabla-hero-title"
			data-responsive-hero
		>
			<div className={styles.content}>
				<h1 id="nabla-hero-title">{t("title")}</h1>
				<p>{t("lead")}</p>
				<div className={styles.actions} data-hero-actions="primary">
					<ActionLink href={canonicalPagePath("truenas", locale)}>
						{t("homelab")}
					</ActionLink>
					<ActionLink
						href={canonicalPagePath("architecture", locale)}
						variant="secondary"
					>
						{t("architecture")}
					</ActionLink>
					<ActionLink
						href={canonicalPagePath("security", locale)}
						variant="secondary"
					>
						{t("security")}
					</ActionLink>
				</div>
			</div>
		</section>
	);
}
