"use client";

import { useTranslations } from "next-intl";
import type { HomelabService } from "@/lib/homelabServices";
import styles from "./HomelabServicesBlock.module.css";

const LEVEL_KEYS = {
	critical: "catalog.levels.critical",
	high: "catalog.levels.high",
	medium: "catalog.levels.medium",
	low: "catalog.levels.low",
} as const;

/** Only source-declared Backstage attributes; never label these as a live probe. */
export default function HomelabCatalogMetadata({
	service,
}: Readonly<{ service: HomelabService }>) {
	const t = useTranslations("homelab");
	const business = service.businessCriticality;
	const operation = service.criticality;
	if (!business && !operation) return null;
	return (
		<div
			className={styles.catalogMetadata}
			data-backstage-v2-metadata
			title={t("catalog.declarativeOnly")}
		>
			<dl className={styles.catalogMetadataList}>
				{operation && (
					<div>
						<dt>{t("catalog.operationalCriticality")}</dt>
						<dd>{t(LEVEL_KEYS[operation])}</dd>
					</div>
				)}
				{business && (
					<div>
						<dt>{t("catalog.businessCriticality")}</dt>
						<dd>{t(LEVEL_KEYS[business])}</dd>
					</div>
				)}
			</dl>
		</div>
	);
}
