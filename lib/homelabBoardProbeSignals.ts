import type { FastApiHealthBoardSnapshot } from "./fastApiHealthBoard";
import { isRecord } from "./guards";
import type {
	HomelabHealthSnapshot,
	HomelabHealthState,
} from "./homelabHealthTypes";

export const BOARD_PROBE_IDS = [
	"dns",
	"api",
	"gatus",
	"prometheus",
	"policy",
] as const;
export type BoardProbeId = (typeof BOARD_PROBE_IDS)[number];
export type BoardProbeStates = Partial<
	Record<BoardProbeId, HomelabHealthState>
>;
export type BoardProbeIndex = Record<string, BoardProbeStates>;

export function freshBoardProbeTime(value: unknown, now: number): boolean {
	if (typeof value !== "string") return false;
	const age = now - Date.parse(value);
	return age >= -60_000 && age <= 180_000;
}

function status(value: unknown): HomelabHealthState {
	switch (value) {
		case "ok":
		case "up":
			return "ok";
		case "warn":
		case "degraded":
			return "warn";
		case "fail":
		case "down":
			return "fail";
		default:
			return "unknown";
	}
}

function validId(id: unknown): id is string {
	return (
		typeof id === "string" &&
		/^[a-z0-9][a-z0-9._-]{0,127}$/.test(id) &&
		!["constructor", "prototype", "__proto__"].includes(id)
	);
}

function current(check: Record<string, unknown> | undefined): boolean {
	return Boolean(
		check &&
			check.skipped !== true &&
			check.stale !== true &&
			check.probe_stale !== true &&
			check.observation_stale !== true &&
			check.timed_out !== true &&
			check.confirmed !== false &&
			check.unconfirmed !== true &&
			!(
				typeof check.cache_age_seconds === "number" &&
				check.cache_age_seconds > 180
			) &&
			!(typeof check.age_seconds === "number" && check.age_seconds > 180),
	);
}

function matchingChecks(source: unknown): Map<string, Record<string, unknown>> {
	const result = new Map<string, Record<string, unknown>>();
	const duplicates = new Set<string>();
	if (!isRecord(source) || !isRecord(source.checks)) return result;
	for (const [key, row] of Object.entries(source.checks)) {
		if (!isRecord(row)) continue;
		const id = row.id ?? row.service_id ?? row.serviceId ?? key;
		if (!validId(id)) continue;
		if (result.has(id)) duplicates.add(id);
		result.set(id, row);
	}
	for (const id of duplicates) result.delete(id);
	return result;
}

/** Bounded status-only OWNER projection of the existing FastAPI board.
 * No global health or catalogue presence is interpreted as per-service evidence.
 */
export function projectBoardProbeStates(
	board: FastApiHealthBoardSnapshot,
	now = Date.now(),
): BoardProbeIndex {
	const result: BoardProbeIndex = Object.create(null);
	if (
		board.state !== "fresh" ||
		!freshBoardProbeTime(board.generated_at, now) ||
		!isRecord(board.homelab) ||
		!Array.isArray(board.homelab.services)
	)
		return result;
	const metrics = isRecord(board.platform_metrics)
		? board.platform_metrics
		: null;
	const synthetic =
		metrics && isRecord(metrics.synthetic_probes)
			? metrics.synthetic_probes
			: null;
	const gatus =
		metrics &&
		freshBoardProbeTime(metrics.generated_at, now) &&
		synthetic?.state === "observed" &&
		synthetic.gatus_up === 1 &&
		synthetic.truncated !== true &&
		isRecord(synthetic.services)
			? synthetic.services
			: {};
	const health = matchingChecks(board.healthz);
	const policy = matchingChecks(board.sickz);
	const duplicates = new Set<string>();
	for (const row of board.homelab.services.slice(0, 256)) {
		if (!isRecord(row) || !validId(row.id)) continue;
		const id = row.id;
		if (Object.hasOwn(result, id)) duplicates.add(id);
		const observed =
			current(row) &&
			((row.direct_probe_stale !== true &&
				freshBoardProbeTime(row.direct_probe_observed_at, now)) ||
				(row.internal_probe_stale !== true &&
					freshBoardProbeTime(row.internal_probe_observed_at, now)));
		const serviceHealth = health.get(id);
		const servicePolicy = policy.get(id);
		const samples = gatus[id];
		const values = isRecord(samples)
			? ["HTTP", "HTTPS", "TCP"].flatMap((protocol) => {
					const sample = samples[protocol];
					return isRecord(sample) &&
						current(sample) &&
						(sample.success === 0 || sample.success === 1)
						? [sample.success]
						: [];
				})
			: [];
		const metricValues =
			current(serviceHealth) && serviceHealth
				? [serviceHealth.prometheus_up, serviceHealth.metrics_up].filter(
						(value) => typeof value === "boolean",
					)
				: [];
		result[id] = {
			dns: observed ? status(row.dns_state) : "unknown",
			api:
				observed && row.api_probe_url ? status(row.api_probe_state) : "unknown",
			gatus: values.includes(0) ? "fail" : values.length ? "ok" : "unknown",
			prometheus: metricValues.includes(false)
				? "fail"
				: metricValues.includes(true)
					? "ok"
					: "unknown",
			policy: current(servicePolicy)
				? status(
						servicePolicy?.security_policy_status ??
							servicePolicy?.policy_status,
					)
				: "unknown",
		};
	}
	for (const id of duplicates) delete result[id];
	return result;
}

export function parseBoardProbeStates(
	value: unknown,
): BoardProbeIndex | undefined {
	if (!isRecord(value)) return undefined;
	const result: BoardProbeIndex = Object.create(null);
	for (const [id, row] of Object.entries(value).slice(0, 256)) {
		if (!validId(id) || !isRecord(row)) continue;
		result[id] = Object.fromEntries(
			BOARD_PROBE_IDS.map((key) => [key, status(row[key])]),
		);
	}
	return result;
}

/** During bounded-probe polling keep the last independent board evidence until
 * it is replaced or its original timestamp expires. No TTL renewal on polling.
 */
export function retainBoardProbeStates(
	next: HomelabHealthSnapshot,
	previous: HomelabHealthSnapshot | null,
	now = Date.now(),
): HomelabHealthSnapshot {
	if (
		next.health_board ||
		!previous?.operator_probe_states ||
		previous.health_board?.state !== "fresh" ||
		!freshBoardProbeTime(previous.health_board.generated_at, now)
	)
		return next;
	return {
		...next,
		health_board: previous.health_board,
		operator_probe_states: previous.operator_probe_states,
	};
}
