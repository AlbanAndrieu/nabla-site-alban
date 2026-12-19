/**
 * Présentation SERVICE en trois dimensions : runtime, fraîcheur, cycle de vie.
 * Aucun nouveau verdict : le runtime vient de siteHealthIndex, le cycle de vie
 * de la `reason` amont. Une preuve périmée reste STALE, jamais ok/HEALTHY.
 */
import type { HomelabHealthState } from "./homelabHealthTypes";
import {
	type SiteHealthUnknownReason,
	type SiteHealthV2,
	siteHealthIndex,
	siteHealthObservationIndex,
} from "./siteHealthV2";

export type SiteHealthDisplayState = HomelabHealthState | "stale";
export type SiteHealthFreshness = "fresh" | "stale" | "unavailable";
// Raisons dérivées côté site, seulement quand elles sont certaines ;
// « unpublished » signifie que la source n'a publié aucune raison.
export type SiteHealthDisplayReason =
	| SiteHealthUnknownReason
	| "no_observation"
	| "public_only"
	| "unpublished";

export type SiteHealthDisplay = {
	state: SiteHealthDisplayState;
	freshness: SiteHealthFreshness;
	/** Dernier état connu et âge de la preuve périmée (state === "stale"). */
	lastState?: HomelabHealthState;
	ageSeconds?: number;
	/** Âge de l'observation la plus récente, toutes sources confondues. */
	observedAgeSeconds?: number;
	/** Raison explicite d'un UNKNOWN (state === "unknown"). */
	reason?: SiteHealthDisplayReason;
};

const LIFECYCLE_REASONS = new Set<SiteHealthDisplayReason>([
	"retired",
	"planned",
	"disabled",
	"not_deployed",
]);
/** Masqués par défaut dans la vue active. */
export const INACTIVE_LIFECYCLE_REASONS: ReadonlySet<SiteHealthDisplayReason> =
	new Set(["retired", "planned", "disabled"]);

const youngest = <T extends { ageSeconds?: number }>(rows: readonly T[]) =>
	rows.reduce<T | undefined>(
		(best, row) =>
			row.ageSeconds !== undefined &&
			(best?.ageSeconds === undefined || row.ageSeconds < best.ageSeconds)
				? row
				: (best ?? row),
		undefined,
	);

export function siteHealthDisplayIndex(
	health: SiteHealthV2 | null | undefined,
	catalogRevision: unknown,
): Map<string, SiteHealthDisplay> {
	const index = new Map<string, SiteHealthDisplay>();
	if (!health || health.catalogRevision !== catalogRevision) return index;
	const verdicts = siteHealthIndex(health, catalogRevision);
	const observations = siteHealthObservationIndex(health, catalogRevision);
	// Sans aucune observation dans le flux (ancien format, onglet suspendu),
	// l'absence d'observation pour un service n'est pas certaine.
	const feedObserved = (health.observations?.length ?? 0) > 0;
	for (const service of health.services) {
		const rows = observations.get(service.entityRef) ?? [];
		// L'accessibilité HTTP publique n'est jamais un verdict runtime.
		const runtimeRows = rows.filter((row) => row.source !== "public-http");
		const observedAgeSeconds = youngest(rows)?.ageSeconds;
		const common =
			observedAgeSeconds === undefined ? {} : { observedAgeSeconds };
		const state = verdicts.get(service.entityRef) ?? "unknown";
		if (state !== "unknown") {
			index.set(service.entityRef, { state, freshness: "fresh", ...common });
			continue;
		}
		const freshness: SiteHealthFreshness = runtimeRows.some(
			(row) => row.freshness === "fresh",
		)
			? "fresh"
			: runtimeRows.length > 0
				? "stale"
				: "unavailable";
		const lifecycle =
			service.reason !== undefined && LIFECYCLE_REASONS.has(service.reason);
		const stale = lifecycle
			? undefined
			: youngest(runtimeRows.filter((row) => row.freshness === "stale"));
		if (stale) {
			index.set(service.entityRef, {
				state: "stale",
				freshness,
				lastState: stale.state,
				...(stale.ageSeconds === undefined
					? {}
					: { ageSeconds: stale.ageSeconds }),
				...common,
			});
			continue;
		}
		const reason: SiteHealthDisplayReason =
			service.reason ??
			(!feedObserved
				? "unpublished"
				: rows.length === 0
					? "no_observation"
					: runtimeRows.length === 0
						? "public_only"
						: "unpublished");
		index.set(service.entityRef, {
			state: "unknown",
			freshness,
			reason,
			...common,
		});
	}
	return index;
}

export type SiteHealthDisplaySummary = {
	freshness: Record<SiteHealthFreshness, number>;
	inactive: number;
	latestAgeSeconds: number | null;
};

/** Synthèse de fraîcheur des services déclarés ; un ref absent est indisponible. */
export function summarizeSiteHealthDisplay(
	index: ReadonlyMap<string, SiteHealthDisplay>,
	refs: readonly string[],
): SiteHealthDisplaySummary {
	const summary: SiteHealthDisplaySummary = {
		freshness: { fresh: 0, stale: 0, unavailable: 0 },
		inactive: 0,
		latestAgeSeconds: null,
	};
	for (const ref of new Set(refs)) {
		const display = index.get(ref);
		summary.freshness[display?.freshness ?? "unavailable"] += 1;
		if (display?.reason && INACTIVE_LIFECYCLE_REASONS.has(display.reason))
			summary.inactive += 1;
		const age = display?.observedAgeSeconds;
		if (
			age !== undefined &&
			(summary.latestAgeSeconds === null || age < summary.latestAgeSeconds)
		)
			summary.latestAgeSeconds = age;
	}
	return summary;
}

/** « 2 h 19 min », « 4 min », « 30 s » : unités neutres FR/EN. */
export function formatObservationAge(seconds: number): string {
	if (seconds < 60) return `${seconds} s`;
	if (seconds < 3600) return `${Math.floor(seconds / 60)} min`;
	const hours = Math.floor(seconds / 3600);
	const minutes = Math.floor((seconds % 3600) / 60);
	return minutes
		? `${hours} h ${String(minutes).padStart(2, "0")} min`
		: `${hours} h`;
}
