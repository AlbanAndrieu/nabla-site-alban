"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { fastApiServiceUrl } from "@/lib/fastApiServiceUrl";
import { homelabServiceIconSrc } from "@/lib/homelabCatalogIcons";
import type {
	HomelabHealthSnapshot,
	HomelabHealthState,
} from "@/lib/homelabHealth";
import {
	homelabHealthColor,
	homelabHealthTextColor,
} from "@/lib/homelabHealthPresentation";
import {
	blockedDependencyLabels,
	hasFreshRuntimeInventoryConflict,
	resolveEffectiveServiceState,
} from "@/lib/homelabHealthResolver";
import { homelabIconFallback } from "@/lib/homelabIconFallback";
import { declaredPublicWebsite } from "@/lib/homelabOwnerServiceNavigation";
import { describeServiceProbe } from "@/lib/homelabProbeEvidencePresentation";
import {
	type HomelabService,
	homelabServiceDisplayName,
} from "@/lib/homelabServices";
import type { SiteHealthDisplay } from "@/lib/siteHealthPresentation";
import type { SiteHealthObservationV2 } from "@/lib/siteHealthV2";
import EndpointAction from "./EndpointAction";
import endpointStyles from "./EndpointAction.module.css";
import HomelabCatalogMetadata from "./HomelabCatalogMetadata";
import styles from "./HomelabServicesBlock.module.css";
import {
	EFFECTIVE_HEALTH_ICON_CLASS,
	EFFECTIVE_HEALTH_LABEL_KEY,
	endpointUrlHostIsPrivateS3,
	INTERNAL_HEALTH_CLASS,
	RUNTIME_ICON_CLASS,
	reconciledHealth,
	runtimePresentationState,
	type ServiceEvidenceIndex,
	serviceHealthEvidence,
	serviceIconPath,
} from "./homelabGridPresentation";
import ServiceHealthReasons from "./ServiceHealthReasons";
import SiteHealthObservations from "./SiteHealthObservations";
import SiteHealthStatusNote from "./SiteHealthStatusNote";

type Props = {
	svc: HomelabService;
	siteState?: HomelabHealthState;
	siteObservations?: SiteHealthObservationV2[];
	siteDisplay?: SiteHealthDisplay;
	serviceId: string;
	endpointUrl: string;
	anchorId?: string;
	snapshot: HomelabHealthSnapshot | null;
	serviceHealth: ServiceEvidenceIndex;
	healthUnavailable: boolean;
	truenasDown: boolean;
	truenasRuntimeUnavailable: boolean;
	truenasRuntimeStale: boolean;
	readOnly?: boolean;
	ownerView?: boolean;
	externalUrlDerived?: boolean;
	internalProtocolObserved?: boolean;
	internalRouteMismatch?: boolean;
};

/** One homelab service card: effective health, runtime and endpoint links. */
export default function HomelabServiceCard({
	svc,
	siteState,
	siteObservations = [],
	siteDisplay,
	serviceId,
	endpointUrl,
	anchorId,
	snapshot,
	serviceHealth,
	healthUnavailable,
	truenasDown,
	truenasRuntimeUnavailable,
	truenasRuntimeStale,
	readOnly = false,
	ownerView = !readOnly,
	externalUrlDerived = false,
	internalProtocolObserved = false,
	internalRouteMismatch = false,
}: Props) {
	const t = useTranslations("homelab");
	const [failedIconSrc, setFailedIconSrc] = useState<string | null>(null);
	const iconSrc = serviceIconPath(
		homelabServiceIconSrc(serviceId, svc.iconSrc),
	);
	const iconFallback = homelabIconFallback(serviceId, svc.name);
	const french = useLocale() === "fr";
	const hasInternal =
		!readOnly &&
		typeof svc.internalHost === "string" &&
		Boolean(svc.internalPort);
	const isExternal = svc.external === true;
	const isPrivateEndpoint = !isExternal && hasInternal;
	const privateExposureDebt =
		serviceId === "garage" &&
		endpointUrlHostIsPrivateS3(svc.tunnelUrl) &&
		isExternal;
	const endpointEnabled = !readOnly && svc.endpointEnabled !== false;
	const initialHealth = !healthUnavailable
		? reconciledHealth(
				serviceHealthEvidence(serviceHealth, svc, endpointUrl, snapshot),
				svc,
				snapshot?.schema_version,
			)
		: undefined;
	const resolvedHealth = resolveEffectiveServiceState(initialHealth);
	const runtimeInventoryConflict =
		hasFreshRuntimeInventoryConflict(initialHealth);
	const presentationState: HomelabHealthState =
		initialHealth &&
		!healthUnavailable &&
		resolvedHealth.effectiveState !== "unknown"
			? resolvedHealth.effectiveState
			: (siteState ?? "unknown");
	// Preuve runtime périmée : libellé STALE, la couleur reste celle d'UNKNOWN.
	const siteStale =
		presentationState === "unknown" && siteDisplay?.state === "stale";
	const effectiveHealthLabel = siteStale
		? t("siteHealth.staleLabel")
		: t(EFFECTIVE_HEALTH_LABEL_KEY[presentationState]);
	const blockerLabels = blockedDependencyLabels(initialHealth);
	const dependencyDegraded =
		blockerLabels.length > 0 ||
		resolvedHealth.localState !== resolvedHealth.effectiveState;
	const dependsOnTrueNas = initialHealth?.runtime_app != null;
	// Docker RUNNING is not proof of a successful TCP/LAN probe.
	const lanProbe = snapshot
		? describeServiceProbe(initialHealth, snapshot, "internal")
		: null;
	const internalState: HomelabHealthState =
		!lanProbe ||
		["disabled", "not-configured", "not-run", "stale"].includes(lanProbe.state)
			? "unknown"
			: lanProbe.state === "failed"
				? "fail"
				: (initialHealth?.internal_state ?? "unknown");
	const internalColor = homelabHealthTextColor(internalState);
	const runtimeState = runtimePresentationState(
		initialHealth,
		dependsOnTrueNas,
		serviceId,
		truenasRuntimeUnavailable,
		truenasRuntimeStale,
	);
	const runtimeColor =
		runtimeState === "missing"
			? homelabHealthColor("unknown")
			: runtimeState
				? homelabHealthColor(runtimeState)
				: undefined;
	const runtimeTitle =
		runtimeState === "ok"
			? t("runtime.running", {
					state: initialHealth?.runtime_state ?? "RUNNING",
				})
			: runtimeState === "fail"
				? t("runtime.failed", {
						state: initialHealth?.runtime_state ?? "FAILED",
					})
				: runtimeState === "warn"
					? t("runtime.degraded", {
							state: initialHealth?.runtime_state ?? "UNKNOWN",
						})
					: runtimeState === "unknown"
						? t("runtime.unknown")
						: runtimeState === "missing"
							? t("runtime.missing")
							: undefined;

	return (
		<div className="col-md-4 p-3" id={anchorId}>
			{anchorId?.startsWith("homelab-service-") && (
				<span
					id={anchorId.replace(/^homelab-service-/, "service-")}
					aria-hidden="true"
				/>
			)}
			<div
				className={`card box-shadow h-100 service-card-ux ${styles.serviceCard}`}
				data-homelab-service-id={serviceId}
				data-effective-health={presentationState}
				data-runtime-inventory-conflict={
					runtimeInventoryConflict ? "true" : undefined
				}
			>
				{failedIconSrc === iconSrc ? (
					<span
						className={styles.serviceIconFallback}
						style={{ backgroundColor: iconFallback.backgroundColor }}
						role="img"
						aria-label={homelabServiceDisplayName(svc)}
						data-service-icon-fallback={serviceId}
					>
						{iconFallback.label}
					</span>
				) : (
					<img
						className="img-fluid d-block mx-auto p-4"
						src={iconSrc}
						width={80}
						height={80}
						alt={homelabServiceDisplayName(svc)}
						loading="lazy"
						decoding="async"
						onError={() => setFailedIconSrc(iconSrc)}
						style={{ minHeight: 60, minWidth: 60, height: "auto" }}
					/>
				)}
				<div className="card-body text-center border-top border-secondary">
					<div className={styles.serviceTitleRow}>
						<h3 className="h5 card-title mb-0">
							{homelabServiceDisplayName(svc)}
							{runtimeState && runtimeTitle && (
								<i
									className={RUNTIME_ICON_CLASS[runtimeState]}
									style={{ color: runtimeColor, marginLeft: 8 }}
									title={runtimeTitle}
									role="img"
									aria-label={runtimeTitle}
									data-truenas-runtime-state={runtimeState}
								/>
							)}
						</h3>
						<span
							className={styles.serviceHealthBadge}
							data-health-state={presentationState}
							data-site-health-display={siteStale ? "stale" : undefined}
							aria-label={t("health.effectiveAria", {
								state: effectiveHealthLabel,
							})}
						>
							<i
								className={EFFECTIVE_HEALTH_ICON_CLASS[presentationState]}
								aria-hidden="true"
							/>{" "}
							{effectiveHealthLabel}
						</span>
					</div>
					<SiteHealthObservations observations={siteObservations} />
					{presentationState === "unknown" && (
						<SiteHealthStatusNote display={siteDisplay} />
					)}
					{initialHealth?.observation_stale === true && (
						<p className={styles.serviceFreshness} data-health-stale>
							<i className="fas fa-clock-rotate-left" aria-hidden="true" />{" "}
							{t("health.stale")}
						</p>
					)}
					<p className="card-text text-muted small mb-0">{svc.description}</p>
					<HomelabCatalogMetadata service={svc} />
					{!readOnly && (
						<a
							className={styles.fastApiLink}
							href={fastApiServiceUrl(serviceId)}
							target="_blank"
							rel="noopener noreferrer"
						>
							<i className="fas fa-external-link-alt" aria-hidden="true" />{" "}
							{t("section.fastApiDetails")}
						</a>
					)}
					{!initialHealth &&
						(siteState === undefined || siteState === "unknown") && (
							<p
								className={styles.serviceEvidenceNote}
								data-catalog-without-fresh-evidence
							>
								{t("catalog.noFreshEvidence")}
							</p>
						)}

					<ServiceHealthReasons
						serviceId={serviceId}
						entry={initialHealth}
						snapshot={snapshot}
						ownerView={ownerView}
						healthUnavailable={healthUnavailable}
						state={presentationState}
						tunnelExpected={svc.tunnelSecure === true}
						cloudflareConfigured={snapshot?.cloudflare_configured}
						runtimeStale={truenasRuntimeStale}
					/>
					{dependencyDegraded && (
						<div
							className="alert alert-warning py-2 px-2 small text-start mt-3 mb-0"
							role="status"
							data-dependency-health
						>
							<i className="fas fa-diagram-project" aria-hidden="true" />{" "}
							{blockerLabels.length > 0
								? t("dependency.blockedBy", {
										services: blockerLabels.join(" · "),
									})
								: t("dependency.degraded")}
							<span className="d-block text-muted mt-1">
								{t("dependency.stateSummary", {
									local: resolvedHealth.localState,
									effective: resolvedHealth.effectiveState,
								})}
							</span>
						</div>
					)}
					<div
						style={{
							marginTop: 18,
							display: "flex",
							flexDirection: "column",
							gap: 8,
						}}
					>
						{(isPrivateEndpoint || privateExposureDebt) && (
							<span
								className={`badge ${styles.internalBadge}`}
								title={
									privateExposureDebt
										? t("endpoint.privateExposureTitle")
										: t("endpoint.privateEndpointTitle")
								}
							>
								<i className="fas fa-lock me-1" aria-hidden="true" />
								{t("endpoint.internal")}
								{privateExposureDebt ? ` · ${t("endpoint.exposureToFix")}` : ""}
							</span>
						)}
						{ownerView &&
							readOnly &&
							endpointUrl &&
							endpointUrl === declaredPublicWebsite(svc) && (
								<a
									href={endpointUrl}
									target="_blank"
									rel="noopener noreferrer"
									className={styles.fastApiLink}
								>
									{t("endpoint.external")} · {endpointUrl}
								</a>
							)}
						<EndpointAction
							url={readOnly ? "" : endpointUrl}
							enabled={endpointEnabled}
							external={isExternal}
							tunnelSecure={svc.tunnelSecure === true}
							label={t("endpoint.external")}
							initialHealth={initialHealth}
							snapshotCheckedAt={snapshot?.checked_at}
							truenasDown={truenasDown && dependsOnTrueNas}
						/>
						{!readOnly && endpointEnabled && endpointUrl && (
							<small
								className="text-break text-start"
								data-owner-external-target
							>
								{endpointUrl}
								{externalUrlDerived
									? ` · ${t("endpoint.derivedUrlCheck")}`
									: ""}
							</small>
						)}
						{hasInternal && internalRouteMismatch && (
							<small
								className="text-start"
								style={{ color: "var(--ui-warning-text)" }}
								data-owner-lan-route-mismatch
							>
								{t("endpoint.cloudflareRouteDrift")}
							</small>
						)}
						{hasInternal && (
							<a
								href={`${svc.internalSecure ? "https" : "http"}://${svc.internalHost}:${svc.internalPort}`}
								className={`btn ${INTERNAL_HEALTH_CLASS[internalState]} btn-sm d-block ${endpointStyles.endpoint}`}
								target="_blank"
								rel="noopener noreferrer"
								style={{
									color: internalColor,
									borderColor: internalColor,
								}}
								data-health-state={internalState}
								data-lan-probe-state={lanProbe?.state ?? "not-run"}
								title={
									!internalProtocolObserved
										? t("endpoint.lanProtocolUnconfirmed")
										: `FastAPI/TrueNAS: ${internalState}`
								}
							>
								{svc.internalSecure && (
									<i
										className="fas fa-lock"
										style={{ color: internalColor, marginRight: 5 }}
										title={t("truenas.internalTlsTitle")}
										role="img"
										aria-label={t("truenas.internalTlsAria")}
									/>
								)}
								{t("endpoint.internal")} ({svc.internalHost}:{svc.internalPort})
							</a>
						)}
					</div>
				</div>
			</div>
		</div>
	);
}
