import type { HomelabHealthEntry, HomelabHealthState } from "./homelabHealth";
import { hasFreshRuntimeInventoryConflict } from "./homelabHealthResolver";

export type HomelabPresentationState = HomelabHealthState | "pending";

const HEALTH_COLORS: Record<HomelabPresentationState, string> = {
	pending: "#38bdf8",
	ok: "#22c55e",
	warn: "#f59e0b",
	fail: "#ef4444",
	unknown: "#94a3b8",
	scheduled: "#a78bfa",
};

const HEALTH_TEXT_COLORS: Record<HomelabPresentationState, string> = {
	pending: "var(--ui-info-text)",
	ok: "var(--ui-success-text)",
	warn: "var(--ui-warning-text)",
	fail: "var(--ui-danger-text)",
	unknown: "var(--ui-text-secondary)",
	scheduled: "var(--ui-scheduled-text)",
};

export function homelabHealthColor(state: HomelabPresentationState): string {
	return HEALTH_COLORS[state];
}

export function homelabHealthTextColor(
	state: HomelabPresentationState,
): string {
	return HEALTH_TEXT_COLORS[state];
}

export function isHttpsEndpoint(url?: string): boolean {
	if (!url) return false;
	try {
		return new URL(url).protocol === "https:";
	} catch {
		return false;
	}
}

export function tlsIndicatorColor(trusted: boolean | null | undefined): string {
	if (trusted === true) return HEALTH_COLORS.ok;
	if (trusted === false) return HEALTH_COLORS.fail;
	return HEALTH_COLORS.unknown;
}

export function hasCloudflareEvidence(entry?: HomelabHealthEntry): boolean {
	return Boolean(entry?.tunnel_status?.trim() || entry?.tunnel_name?.trim());
}

export function cloudflareIndicatorColor(entry?: HomelabHealthEntry): string {
	const status = entry?.tunnel_status?.trim().toLowerCase();
	if (!status) return HEALTH_COLORS.unknown;
	if (["healthy", "active", "up", "ok"].includes(status))
		return HEALTH_COLORS.ok;
	if (["down", "inactive", "failed", "error", "degraded"].includes(status)) {
		return status === "degraded" ? HEALTH_COLORS.warn : HEALTH_COLORS.fail;
	}
	return HEALTH_COLORS.warn;
}

export type HomelabHealthReasonKind =
	| "runtime_inventory_mismatch"
	| "runtime_down"
	| "public_endpoint_down"
	| "internal_endpoint_down"
	| "application_error"
	| "tunnel_missing"
	| "tunnel_down"
	| "tunnel_unobserved"
	| "runtime_stale"
	| "tunnel_stale"
	| "stale_evidence"
	| "probe_unconfirmed"
	| "access_protected_unverified";

export type HomelabHealthReason = {
	kind: HomelabHealthReasonKind;
	detail?: string;
};

export type HomelabHealthReasonOptions = {
	tunnelExpected?: boolean;
	cloudflareConfigured?: boolean;
	runtimeStale?: boolean;
};

const FAILED_RUNTIME_STATES = new Set([
	"crashed",
	"deploying",
	"down",
	"error",
	"failed",
	"stopped",
	"stopping",
]);
const FAILED_TUNNEL_STATES = new Set(["down", "inactive", "failed", "error"]);

export function homelabHealthReasons(
	entry: HomelabHealthEntry | undefined,
	options: HomelabHealthReasonOptions = {},
): HomelabHealthReason[] {
	if (!entry) return [];
	const reasons: HomelabHealthReason[] = [];
	const runtimeState = entry.runtime_state?.trim().toLowerCase();
	const runtimeStale =
		options.runtimeStale === true || entry.runtime_stale === true;
	const tunnelStatus = entry.tunnel_status?.trim().toLowerCase();

	if (hasFreshRuntimeInventoryConflict(entry)) {
		reasons.push({ kind: "runtime_inventory_mismatch" });
	}

	if (runtimeStale) {
		reasons.push({ kind: "runtime_stale" });
	} else if (runtimeState && FAILED_RUNTIME_STATES.has(runtimeState)) {
		reasons.push({
			kind: "runtime_down",
			detail: entry.runtime_state ?? runtimeState,
		});
	}

	if (entry.application_error) {
		reasons.push({
			kind: "application_error",
			detail: entry.application_error,
		});
	}

	const evidenceUnconfirmed =
		entry.probe_stale === true ||
		entry.observation_stale === true ||
		entry.timed_out === true;
	const probeUnconfirmed = (
		state: HomelabHealthState | null | undefined,
		source: string | undefined,
		refreshError: string | null | undefined,
	): boolean =>
		state === "fail" &&
		(evidenceUnconfirmed || source === "deadline" || refreshError != null);
	const publicProbeUnconfirmed = probeUnconfirmed(
		entry.direct_state,
		entry.direct_probe_source,
		entry.direct_probe_refresh_error,
	);
	const internalProbeUnconfirmed = probeUnconfirmed(
		entry.internal_state,
		entry.internal_probe_source,
		entry.internal_probe_refresh_error,
	);

	const accessProtectedUnverified =
		entry.public_probe_verification === "access_protected_origin_unverified" ||
		(entry.cloudflare_access_signal === true &&
			entry.cloudflare_service_token_access_passed !== true &&
			entry.http_status === 403);
	if (accessProtectedUnverified) {
		reasons.push({ kind: "access_protected_unverified" });
	}

	if (
		entry.direct_state === "fail" &&
		!publicProbeUnconfirmed &&
		!accessProtectedUnverified
	) {
		reasons.push({
			kind: "public_endpoint_down",
			detail:
				entry.error?.trim() ||
				(entry.http_status > 0 ? `HTTP ${entry.http_status}` : undefined),
		});
	}

	if (entry.internal_state === "fail" && !internalProbeUnconfirmed) {
		reasons.push({ kind: "internal_endpoint_down" });
	}

	if (publicProbeUnconfirmed || internalProbeUnconfirmed) {
		reasons.push({ kind: "probe_unconfirmed" });
	}

	if (options.tunnelExpected === true) {
		if (entry.tunnel_stale === true) {
			reasons.push({ kind: "tunnel_stale" });
		} else if (options.cloudflareConfigured === false) {
			reasons.push({ kind: "tunnel_unobserved" });
		} else if (!tunnelStatus) {
			reasons.push({ kind: "tunnel_missing" });
		} else if (FAILED_TUNNEL_STATES.has(tunnelStatus)) {
			reasons.push({
				kind: "tunnel_down",
				detail: entry.tunnel_status ?? tunnelStatus,
			});
		}
	}

	if (entry.observation_stale === true) {
		reasons.push({ kind: "stale_evidence" });
	}

	return reasons;
}
