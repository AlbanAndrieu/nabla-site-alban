import { matchesCatalogServiceSearch } from "@/lib/homelabCatalogSearch";
import type {
	HomelabHealthEntry,
	HomelabHealthSnapshot,
	HomelabHealthState,
} from "@/lib/homelabHealth";
import {
	canonicalHomelabEvidence,
	type UniqueHomelabEvidenceIndex,
	uniqueHomelabEvidenceIndex,
} from "@/lib/homelabHealthIdentity";
import { resolveEffectiveServiceState } from "@/lib/homelabHealthResolver";
import {
	type HomelabService,
	type HomelabServicesCatalog,
	homelabServiceId,
} from "@/lib/homelabServices";
import type { ServicePresentationGroup } from "@/lib/servicePresentation";
import {
	type SiteHealthDisplay,
	type SiteHealthDisplayState,
	siteHealthDisplayIndex,
} from "@/lib/siteHealthPresentation";
import { type SiteHealthV2, siteHealthIndex } from "@/lib/siteHealthV2";

export type HealthFilter = "all" | SiteHealthDisplayState;
export type GroupFilter = "all" | ServicePresentationGroup;
type PresentationGroupTitleKey =
	| "presentation.groups.services"
	| "presentation.groups.core-critical"
	| "presentation.groups.security-controls"
	| "presentation.groups.shared-core"
	| "presentation.groups.support";

export type HealthIndex = {
	owner: UniqueHomelabEvidenceIndex<HomelabHealthEntry>;
	byRef: Map<string, HomelabHealthState>;
	display: Map<string, SiteHealthDisplay>;
};

export type HealthStateCounts = Record<SiteHealthDisplayState, number>;

export const HEALTH_STATES: readonly SiteHealthDisplayState[] = [
	"ok",
	"warn",
	"fail",
	"stale",
	"unknown",
	"scheduled",
];
export const GROUP_FILTERS: readonly GroupFilter[] = [
	"all",
	"services",
	"core-critical",
	"security-controls",
	"shared-core",
	"support",
];

export const PRESENTATION_GROUP_TITLE_KEY: Record<
	ServicePresentationGroup,
	PresentationGroupTitleKey
> = {
	services: "presentation.groups.services",
	"core-critical": "presentation.groups.core-critical",
	"security-controls": "presentation.groups.security-controls",
	"shared-core": "presentation.groups.shared-core",
	support: "presentation.groups.support",
};

export function indexHealth(
	snapshot: HomelabHealthSnapshot | null,
	siteHealth?: SiteHealthV2 | null,
	catalogRevision?: unknown,
): HealthIndex {
	return {
		owner: uniqueHomelabEvidenceIndex(snapshot?.services ?? []),
		byRef: siteHealthIndex(siteHealth, catalogRevision),
		display: siteHealthDisplayIndex(siteHealth, catalogRevision),
	};
}

/** Join by entity ref only (OWNER rows via its metadata.name), never by display name. */
export function effectiveState(
	serviceId: string,
	index: HealthIndex,
): HomelabHealthState {
	const entry = canonicalHomelabEvidence(index.owner, serviceId);
	if (entry) {
		const state = resolveEffectiveServiceState(entry).effectiveState;
		if (state !== "unknown") return state;
	}
	return index.byRef.get(serviceId) ?? "unknown";
}

/** UNKNOWN sans verdict mais avec une preuve runtime périmée : STALE, jamais ok. */
export function displayState(
	serviceId: string,
	index: HealthIndex,
): SiteHealthDisplayState {
	const state = effectiveState(serviceId, index);
	return state === "unknown" && index.display.get(serviceId)?.state === "stale"
		? "stale"
		: state;
}

export function snapshotAgeSeconds(
	checkedAt: string | undefined,
	now: number,
): number | null {
	if (!checkedAt) return null;
	const checkedAtMs = Date.parse(checkedAt);
	if (!Number.isFinite(checkedAtMs)) return null;
	return Math.max(0, Math.floor((now - checkedAtMs) / 1000));
}

/** Count declared catalog services per effective health state. */
export function countHealthStates(
	services: readonly HomelabService[],
	healthIndex: HealthIndex,
): HealthStateCounts {
	const result: HealthStateCounts = {
		ok: 0,
		warn: 0,
		fail: 0,
		stale: 0,
		unknown: 0,
		scheduled: 0,
	};
	for (const service of services) {
		const state = displayState(homelabServiceId(service), healthIndex);
		result[state] += 1;
	}
	return result;
}

export type ArchitectureCatalogFilters = {
	healthIndex: HealthIndex;
	presentation: ReadonlyMap<string, { group: ServicePresentationGroup }>;
	healthFilter: HealthFilter;
	groupFilter: GroupFilter;
	searchQuery: string;
	/** Services retirés/planifiés/désactivés masqués de la vue active. */
	hiddenRefs?: ReadonlySet<string>;
};

/**
 * Keep declared services matching the health, presentation group and search
 * filters. Services without a presentation entry fall back to "support".
 */
export function filterArchitectureCatalog(
	catalog: HomelabServicesCatalog,
	{
		healthIndex,
		presentation,
		healthFilter,
		groupFilter,
		searchQuery,
		hiddenRefs,
	}: ArchitectureCatalogFilters,
): HomelabServicesCatalog {
	const query = searchQuery.trim().toLowerCase();
	const services = catalog.services.filter((service) => {
		const id = homelabServiceId(service);
		if (hiddenRefs?.has(id)) return false;
		const state = displayState(id, healthIndex);
		const group = presentation.get(id)?.group ?? "support";
		const matchesSearch = matchesCatalogServiceSearch(service, query);
		return (
			(healthFilter === "all" || state === healthFilter) &&
			(groupFilter === "all" || group === groupFilter) &&
			matchesSearch
		);
	});
	return { ...catalog, services };
}
