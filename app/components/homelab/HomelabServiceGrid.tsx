"use client";

import { useMemo } from "react";
import { catalogEntitySlug } from "@/lib/homelabCatalogV2Names";
import type {
	HomelabHealthSnapshot,
	HomelabHealthState,
} from "@/lib/homelabHealth";
import {
	declaredPublicWebsite,
	indexOwnerNavigation,
	type OwnerNavigationIndex,
	observedOwnerServiceNavigation,
} from "@/lib/homelabOwnerServiceNavigation";
import {
	type HomelabService,
	type HomelabServicesCatalog,
	homelabServiceId,
} from "@/lib/homelabServices";
import { siteHealthDisplayIndex } from "@/lib/siteHealthPresentation";
import {
	hasCurrentSiteHealth,
	type SiteHealthV2,
	siteHealthIndex,
	siteHealthObservationIndex,
} from "@/lib/siteHealthV2";
import HomelabServiceCard from "./HomelabServiceCard";
import HomelabServiceGridLegends from "./HomelabServiceGridLegends";
import {
	healthIndex,
	type ServiceEvidenceIndex,
} from "./homelabGridPresentation";

type Props = {
	catalog: HomelabServicesCatalog;
	snapshot: HomelabHealthSnapshot | null;
	ownerNavigationIndex?: OwnerNavigationIndex | null;
	ownerHealthIndex?: ServiceEvidenceIndex | null;
	siteStatusIndex?: Map<string, HomelabHealthState> | null;
	siteHealth?: SiteHealthV2 | null;
	healthUnavailable?: boolean;
	ownerBoundary?: boolean;
	readOnly?: boolean;
};

export default function HomelabServiceGrid({
	catalog,
	snapshot: rawSnapshot,
	ownerNavigationIndex = null,
	ownerHealthIndex = null,
	siteStatusIndex = null,
	siteHealth = null,
	healthUnavailable = false,
	ownerBoundary = false,
	readOnly = false,
}: Props) {
	// Enforce the OWNER boundary even if an upstream caller accidentally passes
	// a private snapshot into the public directory.
	const snapshot = readOnly || ownerBoundary ? null : rawSnapshot;
	// Show UI and APIs separately; public hostname routing is audited independently.
	const services: HomelabService[] = catalog.services;
	// Keep React identity stable across health/URL refreshes. Changing the URL
	// must not remount cards or reset their open diagnostics panels.
	const serviceOccurrences = new Map<string, number>();
	const serviceHealth = useMemo(
		() =>
			snapshot
				? (ownerHealthIndex ?? healthIndex(snapshot))
				: healthIndex(null),
		[snapshot, ownerHealthIndex],
	);
	const safeStatus = useMemo(
		() =>
			siteStatusIndex &&
			siteHealth &&
			hasCurrentSiteHealth(siteHealth) &&
			siteHealth.catalogRevision === catalog.catalogRevision
				? siteStatusIndex
				: siteHealthIndex(siteHealth, catalog.catalogRevision),
		[siteStatusIndex, siteHealth, catalog.catalogRevision],
	);
	const observationIndex = useMemo(
		() => siteHealthObservationIndex(siteHealth, catalog.catalogRevision),
		[siteHealth, catalog.catalogRevision],
	);
	const displayIndex = useMemo(
		() => siteHealthDisplayIndex(siteHealth, catalog.catalogRevision),
		[siteHealth, catalog.catalogRevision],
	);
	const navigationIndex = useMemo(
		() =>
			!snapshot || healthUnavailable
				? null
				: (ownerNavigationIndex ?? indexOwnerNavigation(snapshot)),
		[snapshot, healthUnavailable, ownerNavigationIndex],
	);
	const truenasPublic = snapshot?.truenas?.public;
	const truenasApi = snapshot?.truenas?.api;
	const truenasPublicUp =
		truenasPublic?.reachable === true && truenasPublic.state !== "fail";
	const truenasDown = !truenasPublicUp && snapshot?.truenas?.state === "fail";
	const truenasRuntimeUnavailable =
		healthUnavailable ||
		truenasApi?.reachable === false ||
		snapshot?.truenas_runtime_reachable === false;
	const truenasRuntimeStale = snapshot?.truenas_runtime_stale === true;

	return (
		<>
			<div className="row service-grid">
				{services.map((svc) => {
					// Cards, anchors and icons keep the entity name slug as presentation key.
					const serviceId = catalogEntitySlug(homelabServiceId(svc));
					const observed = observedOwnerServiceNavigation(
						svc,
						readOnly || healthUnavailable ? null : snapshot,
						navigationIndex ?? undefined,
					);
					const fallbackUrl =
						!readOnly && !snapshot ? declaredPublicWebsite(svc) : "";
					const displayService = fallbackUrl
						? { ...observed.service, external: true, endpointEnabled: true }
						: observed.service;
					// Backstage v2 has no publicly navigable endpoint: only verified OWNER
					// FastAPI exposure can authorize a card link.
					const endpointUrl = !readOnly
						? fallbackUrl ||
							(!ownerBoundary && !healthUnavailable ? observed.externalUrl : "")
						: "";
					const occurrence = (serviceOccurrences.get(serviceId) ?? 0) + 1;
					serviceOccurrences.set(serviceId, occurrence);
					const firstOccurrence = occurrence === 1;
					return (
						<HomelabServiceCard
							key={`${serviceId}:${occurrence}`}
							svc={displayService}
							siteState={
								typeof svc.entityRef === "string"
									? safeStatus.get(svc.entityRef)
									: undefined
							}
							siteObservations={
								svc.entityRef ? observationIndex.get(svc.entityRef) : undefined
							}
							siteDisplay={
								svc.entityRef ? displayIndex.get(svc.entityRef) : undefined
							}
							serviceId={serviceId}
							endpointUrl={endpointUrl}
							readOnly={readOnly || ownerBoundary}
							ownerView={!readOnly}
							externalUrlDerived={observed.externalUrlDerived}
							internalProtocolObserved={observed.internalProtocolObserved}
							internalRouteMismatch={observed.internalRouteMismatch}
							anchorId={
								firstOccurrence ? `homelab-service-${serviceId}` : undefined
							}
							snapshot={snapshot}
							serviceHealth={serviceHealth}
							healthUnavailable={healthUnavailable}
							truenasDown={truenasDown}
							truenasRuntimeUnavailable={truenasRuntimeUnavailable}
							truenasRuntimeStale={truenasRuntimeStale}
						/>
					);
				})}
			</div>

			<HomelabServiceGridLegends />
		</>
	);
}
