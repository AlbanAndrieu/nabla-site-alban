"use client";

import { useLocale, useTranslations } from "next-intl";
import type { SiteHealthObservationV2 } from "@/lib/siteHealthV2";
import { EFFECTIVE_HEALTH_LABEL_KEY } from "./homelabGridPresentation";

/** Safe SERVICE evidence only; public HTTP is not an internal health verdict. */
export default function SiteHealthObservations({
	observations,
}: Readonly<{ observations: readonly SiteHealthObservationV2[] }>) {
	const french = useLocale() === "fr";
	const t = useTranslations("homelab");
	if (!observations.length) return null;
	return (
		<ul
			className="list-unstyled small text-muted text-start mb-2"
			aria-label={
				french ? "Observations FastAPI V2" : "FastAPI V2 observations"
			}
		>
			{observations.map((observation) => {
				const historical = observation.freshness === "stale";
				const http = observation.source === "public-http";
				const source = http
					? french
						? "Accessibilité HTTP publique"
						: "Public HTTP reachability"
					: observation.source === "truenas-relay"
						? "TrueNAS"
						: "FastAPI";
				const label = http
					? observation.state === "ok"
						? french
							? "joignable"
							: "reachable"
						: french
							? "injoignable"
							: "unreachable"
					: t(EFFECTIVE_HEALTH_LABEL_KEY[observation.state]);
				const age = observation.ageSeconds;
				return (
					<li
						key={observation.source}
						data-v2-observation={observation.source}
						data-v2-freshness={observation.freshness}
					>
						{source} ·{" "}
						{historical
							? french
								? "historique"
								: "historical"
							: french
								? "observé"
								: "observed"}{" "}
						· {label}
						{age !== undefined &&
							` · ${age < 60 ? `${age} s` : `${Math.floor(age / 60)} min`}`}
					</li>
				);
			})}
		</ul>
	);
}
