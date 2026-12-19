"use client";

import { useTranslations } from "next-intl";
import {
	formatObservationAge,
	type SiteHealthDisplay,
} from "@/lib/siteHealthPresentation";
import { EFFECTIVE_HEALTH_LABEL_KEY } from "./homelabGridPresentation";

/** STALE avec dernier état connu, ou raison explicite d'un UNKNOWN. */
export default function SiteHealthStatusNote({
	display,
}: Readonly<{ display: SiteHealthDisplay | undefined }>) {
	const t = useTranslations("homelab");
	if (display?.state === "stale" && display.lastState) {
		const state = t(EFFECTIVE_HEALTH_LABEL_KEY[display.lastState]);
		return (
			<p
				className="small text-muted mb-2"
				data-site-health-stale={display.lastState}
			>
				{display.ageSeconds === undefined
					? t("siteHealth.lastKnown", { state })
					: t("siteHealth.lastKnownAge", {
							state,
							age: formatObservationAge(display.ageSeconds),
						})}
			</p>
		);
	}
	if (display?.state !== "unknown" || !display.reason) return null;
	return (
		<p
			className="small text-muted mb-2"
			data-site-health-reason={display.reason}
		>
			{t("siteHealth.reasonLabel", {
				reason: t(`siteHealth.reasons.${display.reason}`),
			})}
		</p>
	);
}
