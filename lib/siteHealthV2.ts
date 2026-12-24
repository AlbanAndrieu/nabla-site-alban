/** Strict, non-operational SERVICE health contract. Never deserialize raw probes. */
import type { HomelabHealthState } from "./homelabHealthTypes";

export type SiteHealthObservationV2 = {
	entityRef: string;
	state: HomelabHealthState;
	source: "fastapi-board" | "truenas-relay" | "public-http";
	freshness: "fresh" | "stale";
	ageSeconds?: number;
};

/** Raison amont d'un UNKNOWN (contrat fastapi-sample), énumération fermée. */
export const SITE_HEALTH_UNKNOWN_REASONS = [
	"retired",
	"planned",
	"disabled",
	"not_deployed",
	"not_observed",
	"stale_evidence",
	"ambiguous",
	"no_evidence",
] as const;
export type SiteHealthUnknownReason =
	(typeof SITE_HEALTH_UNKNOWN_REASONS)[number];
const UNKNOWN_REASONS = new Set<string>(SITE_HEALTH_UNKNOWN_REASONS);

export type SiteHealthServiceV2 = {
	entityRef: string;
	state: HomelabHealthState;
	reason?: SiteHealthUnknownReason;
};

export type SiteHealthV2 = {
	schemaVersion: 2;
	model: "backstage-health";
	catalogRevision: string;
	boardState: "fresh" | "stale" | "pending";
	services: SiteHealthServiceV2[];
	observations?: SiteHealthObservationV2[];
};

const REVISION = /^sha256:[0-9a-f]{64}$/;
// Canonical Backstage names and namespaces may contain dots or underscores.
// Bound segment lengths and reject paths and whitespace.
const REF =
	/^(component|resource|api):[a-z0-9][a-z0-9._-]{0,62}\/[a-z0-9][a-z0-9._-]{0,62}$/;
const STATES = new Set(["ok", "warn", "fail", "unknown", "scheduled"]);

/**
 * Fenêtre de fraîcheur d'une preuve truenas-relay : le relais pousse une fois
 * par heure (créneaux horaires, décision du 20/12), plus 15 min de marge pour
 * le retry du créneau. Au-delà, un créneau a été manqué : la preuve est STALE.
 * Avec l'ancien seuil de 900 s, chaque preuve devenait STALE 15 min après le
 * créneau et tout le tableau tombait en UNKNOWN 45 min par heure.
 */
export const TRUENAS_RELAY_FRESH_SECONDS = 4500;

const relayAgeIsCurrent = (age: unknown): age is number =>
	typeof age === "number" &&
	Number.isSafeInteger(age) &&
	age >= 0 &&
	age < TRUENAS_RELAY_FRESH_SECONDS;

/** A current verdict needs actual non-HTTP evidence on the same ref/state. */
function freshVerdictKeys(
	observations: readonly SiteHealthObservationV2[],
): Set<string> {
	return new Set(
		observations
			.filter(
				(entry) =>
					entry.freshness === "fresh" &&
					entry.state !== "unknown" &&
					(entry.source === "fastapi-board" ||
						(entry.source === "truenas-relay" &&
							relayAgeIsCurrent(entry.ageSeconds))),
			)
			.map((entry) => `${entry.entityRef}:${entry.state}`),
	);
}

export function parseSiteHealthV2(value: unknown): SiteHealthV2 | null {
	if (!value || typeof value !== "object" || Array.isArray(value)) return null;
	const raw = value as Record<string, unknown>;
	if (
		raw.schemaVersion !== 2 ||
		raw.model !== "backstage-health" ||
		typeof raw.catalogRevision !== "string" ||
		!REVISION.test(raw.catalogRevision) ||
		typeof raw.boardState !== "string" ||
		!["fresh", "stale", "pending"].includes(raw.boardState) ||
		!Array.isArray(raw.services) ||
		raw.services.length > 2000
	)
		return null;

	const seen = new Set<string>();
	const services: SiteHealthV2["services"] = [];
	for (const item of raw.services) {
		if (!item || typeof item !== "object" || Array.isArray(item)) return null;
		const entry = item as Record<string, unknown>;
		if (
			typeof entry.entityRef !== "string" ||
			!REF.test(entry.entityRef) ||
			seen.has(entry.entityRef) ||
			typeof entry.state !== "string" ||
			!STATES.has(entry.state)
		)
			return null;
		seen.add(entry.entityRef);
		// Champ optionnel : une valeur hors énumération ou hors UNKNOWN est ignorée.
		const reason =
			entry.state === "unknown" &&
			typeof entry.reason === "string" &&
			UNKNOWN_REASONS.has(entry.reason)
				? (entry.reason as SiteHealthUnknownReason)
				: undefined;
		services.push({
			entityRef: entry.entityRef,
			state: entry.state as HomelabHealthState,
			...(reason ? { reason } : {}),
		});
	}
	const observations: SiteHealthObservationV2[] = [];
	const observed = new Set<string>();
	if (raw.observations !== undefined) {
		if (!Array.isArray(raw.observations) || raw.observations.length > 6000)
			return null;
		for (const item of raw.observations) {
			if (!item || typeof item !== "object" || Array.isArray(item)) return null;
			const entry = item as Record<string, unknown>;
			if (
				typeof entry.entityRef !== "string" ||
				!seen.has(entry.entityRef) ||
				typeof entry.state !== "string" ||
				entry.state === "unknown" ||
				!STATES.has(entry.state) ||
				typeof entry.source !== "string" ||
				!["fastapi-board", "truenas-relay", "public-http"].includes(
					entry.source,
				) ||
				(entry.source === "public-http" &&
					!["ok", "fail"].includes(entry.state)) ||
				(entry.freshness !== "fresh" && entry.freshness !== "stale") ||
				(entry.ageSeconds != null &&
					(typeof entry.ageSeconds !== "number" ||
						!Number.isSafeInteger(entry.ageSeconds) ||
						entry.ageSeconds < 0)) ||
				(entry.source === "truenas-relay" &&
					(typeof entry.ageSeconds !== "number" ||
						(entry.freshness === "fresh" &&
							entry.ageSeconds >= TRUENAS_RELAY_FRESH_SECONDS)))
			)
				return null;
			const key = `${entry.entityRef}:${entry.source}`;
			if (observed.has(key)) return null;
			observed.add(key);
			// La fenêtre relais est un contrat du Site (l'amont la fixe encore à
			// 900 s) : seul l'âge mesuré décide, jamais un libellé plus strict.
			const relayCurrent =
				entry.source === "truenas-relay" && relayAgeIsCurrent(entry.ageSeconds);
			observations.push({
				entityRef: entry.entityRef,
				state: entry.state as HomelabHealthState,
				source: entry.source as SiteHealthObservationV2["source"],
				freshness: relayCurrent ? "fresh" : entry.freshness,
				...(typeof entry.ageSeconds === "number"
					? { ageSeconds: entry.ageSeconds }
					: {}),
			});
		}
	}
	const verified = freshVerdictKeys(observations);
	// UNKNOWN amont + verdict relais du dernier créneau : reprendre ce verdict
	// observé, comme le fait FastAPI dans sa fenêtre (l'observé prime sur le
	// cycle de vie déclaré). Une ambiguïté de nom reste UNKNOWN ; sans verdict
	// relais courant, rien n'est inventé.
	const relayVerdict = new Map(
		observations
			.filter((o) => o.source === "truenas-relay" && o.freshness === "fresh")
			.map((o) => [o.entityRef, o.state] as const),
	);
	for (const entry of services) {
		const state = relayVerdict.get(entry.entityRef);
		if (entry.state === "unknown" && entry.reason !== "ambiguous" && state) {
			entry.state = state;
			delete entry.reason;
		}
	}
	// Legacy fresh DTOs are supported. A new DTO must vouch for every verdict
	// individually; a stale aggregate can still have unexpired probe rows.
	for (const entry of services) {
		if (
			raw.boardState === "pending" ||
			(raw.observations === undefined
				? raw.boardState !== "fresh"
				: !verified.has(`${entry.entityRef}:${entry.state}`))
		)
			entry.state = "unknown";
	}
	return {
		schemaVersion: 2,
		model: "backstage-health",
		catalogRevision: raw.catalogRevision,
		boardState: raw.boardState as SiteHealthV2["boardState"],
		services,
		...(raw.observations === undefined ? {} : { observations }),
	};
}

/** Downgrade a long-idle SERVICE snapshot: retain only known public identities. */
export function markSiteHealthStale(health: SiteHealthV2): SiteHealthV2 {
	return {
		schemaVersion: 2,
		model: "backstage-health",
		catalogRevision: health.catalogRevision,
		boardState: "stale",
		// Le cycle de vie amont (retired, planned…) ne périme pas avec la preuve.
		services: health.services.map(({ entityRef, reason }) => ({
			entityRef,
			state: "unknown",
			...(reason ? { reason } : {}),
		})),
		// On client suspension the old age is no longer reliable. Do not
		// keep it or represent earlier evidence as a fresh measurement.
		...(health.observations ? { observations: [] } : {}),
	};
}

export function hasCurrentSiteHealth(
	health: SiteHealthV2 | null | undefined,
): boolean {
	if (!health || health.boardState === "pending") return false;
	// A fresh aggregate still represents a successful transport even if its
	// individual statuses are all unknown. Avoid changing the polling cadence.
	if (health.boardState === "fresh") return true;
	if (health.observations === undefined) return false;
	const verified = freshVerdictKeys(health.observations);
	return health.services.some((entry) =>
		verified.has(`${entry.entityRef}:${entry.state}`),
	);
}

export function siteHealthObservationIndex(
	health: SiteHealthV2 | null | undefined,
	catalogRevision: unknown,
): Map<string, SiteHealthObservationV2[]> {
	const index = new Map<string, SiteHealthObservationV2[]>();
	if (!health || health.boardState === "pending") return index;
	if (health.catalogRevision !== catalogRevision) return index;
	for (const entry of health.observations ?? []) {
		const rows = index.get(entry.entityRef) ?? [];
		rows.push(entry);
		index.set(entry.entityRef, rows);
	}
	return index;
}

export function siteHealthIndex(
	health: SiteHealthV2 | null | undefined,
	catalogRevision: unknown,
): Map<string, HomelabHealthState> {
	if (
		!health ||
		!hasCurrentSiteHealth(health) ||
		health.catalogRevision !== catalogRevision
	)
		return new Map();
	// Older producers may reconcile by short name. Only the new, explicit
	// per-ref board evidence can disambiguate two identically named entities.
	const explicit = new Set(
		(health.observations ?? [])
			.filter(
				(entry) =>
					entry.source === "fastapi-board" && entry.freshness === "fresh",
			)
			.map((entry) => `${entry.entityRef}:${entry.state}`),
	);
	const verified =
		health.observations === undefined
			? null
			: freshVerdictKeys(health.observations);
	const nameCounts = new Map<string, number>();
	for (const entry of health.services) {
		const name = entry.entityRef.slice(entry.entityRef.lastIndexOf("/") + 1);
		nameCounts.set(name, (nameCounts.get(name) ?? 0) + 1);
	}
	return new Map(
		health.services.map((entry) => {
			const name = entry.entityRef.slice(entry.entityRef.lastIndexOf("/") + 1);
			return [
				entry.entityRef,
				((nameCounts.get(name) ?? 0) > 1 &&
					!explicit.has(`${entry.entityRef}:${entry.state}`)) ||
				(verified !== null &&
					!verified.has(`${entry.entityRef}:${entry.state}`))
					? "unknown"
					: entry.state,
			] as const;
		}),
	);
}
