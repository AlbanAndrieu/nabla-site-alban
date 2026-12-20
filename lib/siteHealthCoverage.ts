import {
	type SiteHealthV2,
	siteHealthIndex,
	siteHealthObservationIndex,
	TRUENAS_RELAY_FRESH_SECONDS,
} from "./siteHealthV2";

export type SiteHealthCoverage = {
	status:
		| "unavailable"
		| "revision-mismatch"
		| "pending"
		| "legacy"
		| "matching";
	declared: number;
	confirmed: number;
	unknown: number;
	fastapi: number;
	truenas: number;
	httpReachable: number;
	httpUnreachable: number;
	historical: number;
	/** Déclarés planned/disabled/retired et non observés : ni comptés ni « inconnus ». */
	notRunning: number;
};

/** Count distinct declared services, never count a probe as a distinct service. */
export function siteHealthCoverage(
	health: SiteHealthV2 | null | undefined,
	catalogRevision: string | undefined,
	services: readonly { entityRef?: string; operationalState?: string }[],
): SiteHealthCoverage {
	const refs = new Set(
		services.flatMap((service) =>
			typeof service.entityRef === "string" && service.entityRef
				? [service.entityRef]
				: [],
		),
	);
	const declared = refs.size;
	const result: SiteHealthCoverage = {
		status: !health
			? "unavailable"
			: health.catalogRevision !== catalogRevision
				? "revision-mismatch"
				: health.boardState === "pending"
					? "pending"
					: health.observations === undefined
						? "legacy"
						: "matching",
		declared,
		confirmed: 0,
		unknown: declared,
		fastapi: 0,
		truenas: 0,
		httpReachable: 0,
		httpUnreachable: 0,
		historical: 0,
		notRunning: 0,
	};
	if (result.status !== "matching" && result.status !== "legacy") return result;
	const states = siteHealthIndex(health, catalogRevision);
	const observations = siteHealthObservationIndex(health, catalogRevision);
	const declaredOff = new Set(
		services.flatMap((service) =>
			service.entityRef &&
			["planned", "disabled", "retired"].includes(
				service.operationalState ?? "",
			)
				? [service.entityRef]
				: [],
		),
	);
	for (const ref of refs) {
		const state = states.get(ref);
		// Hors service par déclaration et sans verdict : attendu, pas une inconnue.
		// Un verdict observé (ok, fail…) reste compté : la dérive reste visible.
		if (declaredOff.has(ref) && (state === undefined || state === "unknown")) {
			result.notRunning += 1;
			continue;
		}
		if (state !== undefined && state !== "unknown") result.confirmed += 1;
		const rows = observations.get(ref) ?? [];
		if (rows.some((row) => row.freshness === "stale")) result.historical += 1;
		if (
			rows.some(
				(row) => row.source === "fastapi-board" && row.freshness === "fresh",
			)
		)
			result.fastapi += 1;
		if (
			rows.some(
				(row) =>
					row.source === "truenas-relay" &&
					row.freshness === "fresh" &&
					row.ageSeconds !== undefined &&
					row.ageSeconds >= 0 &&
					row.ageSeconds < TRUENAS_RELAY_FRESH_SECONDS,
			)
		)
			result.truenas += 1;
		if (
			rows.some(
				(row) =>
					row.source === "public-http" &&
					row.freshness === "fresh" &&
					row.state === "ok",
			)
		)
			result.httpReachable += 1;
		if (
			rows.some(
				(row) =>
					row.source === "public-http" &&
					row.freshness === "fresh" &&
					row.state === "fail",
			)
		)
			result.httpUnreachable += 1;
	}
	result.unknown = declared - result.notRunning - result.confirmed;
	return result;
}
