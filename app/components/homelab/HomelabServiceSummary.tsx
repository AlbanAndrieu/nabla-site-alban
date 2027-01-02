"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { homelabServiceIconSrc } from "@/lib/homelabCatalogIcons";
import { catalogEntitySlug } from "@/lib/homelabCatalogV2Names";
import { homelabHealthTextColor } from "@/lib/homelabHealthPresentation";
import { homelabIconFallback } from "@/lib/homelabIconFallback";
import {
	declaredPublicWebsite,
	indexOwnerNavigation,
	observedOwnerServiceNavigation,
} from "@/lib/homelabOwnerServiceNavigation";
import {
	type HomelabService,
	homelabServiceDisplayName,
	homelabServiceId,
} from "@/lib/homelabServices";
import HomelabCatalogUnavailable from "./HomelabCatalogUnavailable";
import styles from "./HomelabServiceSummary.module.css";
import {
	EFFECTIVE_HEALTH_ICON_CLASS,
	EFFECTIVE_HEALTH_LABEL_KEY,
	serviceIconPath,
} from "./homelabGridPresentation";
import {
	effectiveState,
	healthIndex,
	useHomelabHealth,
} from "./useHomelabHealth";

function SummaryIcon({ service }: Readonly<{ service: HomelabService }>) {
	const id = catalogEntitySlug(homelabServiceId(service));
	const src = serviceIconPath(homelabServiceIconSrc(id, service.iconSrc));
	const [failed, setFailed] = useState<string | null>(null);
	const fallback = homelabIconFallback(id, service.name);
	return failed === src ? (
		<span
			className={styles.icon}
			style={{ backgroundColor: fallback.backgroundColor }}
			aria-hidden="true"
		>
			{fallback.label}
		</span>
	) : (
		<img
			className={styles.icon}
			src={src}
			width={36}
			height={36}
			alt=""
			loading="lazy"
			decoding="async"
			onError={() => setFailed(src)}
		/>
	);
}

/** Same health and access boundaries as the detailed directory, without per-card probes. */
export default function HomelabServiceSummary({
	readOnly,
}: Readonly<{ readOnly: boolean }>) {
	const t = useTranslations("homelab");
	const locale = useLocale();
	const state = useHomelabHealth(readOnly);
	const snapshot =
		readOnly || state.ownerBoundary || state.healthUnavailable
			? null
			: state.snapshot;
	const index = useMemo(
		() =>
			healthIndex(snapshot, state.siteHealth, state.catalog?.catalogRevision),
		[snapshot, state.siteHealth, state.catalog?.catalogRevision],
	);
	const navigation = useMemo(
		() => (snapshot ? indexOwnerNavigation(snapshot) : undefined),
		[snapshot],
	);
	useEffect(() => {
		const match = window.location.hash.match(
			/^#(?:homelab-)?service-([a-z0-9._-]+)$/,
		);
		if (match)
			window.location.replace(
				`${locale === "fr" ? "/fr" : ""}/services#homelab-service-${match[1]}`,
			);
	}, [locale]);
	if (!state.catalog)
		return (
			<HomelabCatalogUnavailable
				error={state.error}
				failure={state.catalogFailure}
				incident={readOnly ? null : state.catalogIncident}
			/>
		);

	return (
		<ul className={styles.grid} data-homelab-service-summary>
			{state.catalog.services.map((service) => {
				const ref = homelabServiceId(service);
				const id = catalogEntitySlug(ref);
				const row = navigation?.services.get(id);
				const stale =
					state.catalogStale ||
					snapshot?.health_board?.state === "stale" ||
					row?.observation_stale === true ||
					row?.probe_stale === true;
				const health = stale
					? (index.byRef.get(ref) ?? "unknown")
					: effectiveState(service, index, state.healthUnavailable);
				const label = t(EFFECTIVE_HEALTH_LABEL_KEY[health]);
				const observed = observedOwnerServiceNavigation(
					service,
					snapshot,
					navigation,
				);
				const internal = observed.service;
				const url = readOnly
					? ""
					: observed.externalUrl ||
						(!snapshot ? declaredPublicWebsite(service) : "") ||
						(observed.internalProtocolObserved &&
						internal.internalHost &&
						internal.internalPort
							? `${internal.internalSecure ? "https" : "http"}://${internal.internalHost}:${internal.internalPort}`
							: "");
				return (
					<li
						key={ref}
						className={styles.item}
						data-homelab-service-id={id}
						data-effective-health={health}
					>
						<span
							className={styles.status}
							style={{ color: homelabHealthTextColor(health) }}
							title={label}
							aria-label={label}
							role="img"
						>
							<i
								className={EFFECTIVE_HEALTH_ICON_CLASS[health]}
								aria-hidden="true"
							/>
						</span>
						<SummaryIcon service={service} />
						<div className={styles.identity}>
							<Link
								href={`${locale === "fr" ? "/fr" : ""}/services#homelab-service-${encodeURIComponent(id)}`}
								prefetch={false}
							>
								{homelabServiceDisplayName(service)}
							</Link>
							{url && (
								<a
									className={styles.url}
									href={url}
									target="_blank"
									rel="noopener noreferrer"
								>
									{url}
								</a>
							)}
						</div>
					</li>
				);
			})}
		</ul>
	);
}
