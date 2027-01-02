"use client";

import { useLocale, useTranslations } from "next-intl";
import { fastApiServiceUrl } from "@/lib/fastApiServiceUrl";
import {
	BOARD_PROBE_IDS,
	type BoardProbeId,
	freshBoardProbeTime,
} from "@/lib/homelabBoardProbeSignals";
import type {
	HomelabHealthEntry,
	HomelabHealthSnapshot,
	HomelabHealthState,
} from "@/lib/homelabHealth";
import { homelabHealthTextColor } from "@/lib/homelabHealthPresentation";
import { ownerHttpObservationState } from "@/lib/homelabOwnerHttpEvidence";
import { describeServiceProbe } from "@/lib/homelabProbeEvidencePresentation";
import {
	type HomelabServiceSignalId,
	homelabServiceSignals,
} from "@/lib/homelabServiceSignals";
import { EFFECTIVE_HEALTH_LABEL_KEY } from "./homelabGridPresentation";

type SignalId = HomelabServiceSignalId | BoardProbeId;
type Props = {
	entry?: HomelabHealthEntry;
	serviceId: string;
	snapshot?: HomelabHealthSnapshot | null;
	ownerView: boolean;
	unavailable: boolean;
};

const SIGNALS: Record<SignalId, [string, string, string]> = {
	public: ["fas fa-globe", "HTTP", "HTTP"],
	internal: ["fas fa-network-wired", "LAN", "LAN"],
	dns: ["fas fa-network-wired", "DNS", "DNS"],
	api: ["fas fa-code", "API", "API"],
	gatus: ["fas fa-heart-pulse", "Gatus", "Gatus"],
	prometheus: ["fas fa-chart-line", "Prometheus", "Prometheus"],
	policy: ["fas fa-shield-alt", "Policy", "Politique"],
	runtime: ["fas fa-server", "Runtime", "Runtime"],
	dependencies: ["fas fa-diagram-project", "Dependencies", "Dépendances"],
	cloudflare: ["fas fa-cloud", "Cloudflare", "Cloudflare"],
	tls: ["fas fa-lock", "TLS", "TLS"],
	probe: ["fas fa-satellite-dish", "Probe", "Sonde"],
};

const STATE_ICON: Record<HomelabHealthState, string> = {
	ok: "fas fa-circle-check",
	warn: "fas fa-triangle-exclamation",
	fail: "fas fa-circle-xmark",
	unknown: "fas fa-circle-question",
	scheduled: "fas fa-moon",
};

export default function ServiceSignalStrip({
	entry,
	serviceId,
	snapshot,
	ownerView,
	unavailable,
}: Readonly<Props>) {
	const french = useLocale() === "fr";
	const t = useTranslations("homelab");
	if (!ownerView) return null;
	const base = homelabServiceSignals(entry);
	const states = new Map<SignalId, HomelabHealthState>();
	for (const signal of base) states.set(signal.id, signal.state);
	const stale =
		unavailable ||
		!snapshot ||
		entry?.observation_stale === true ||
		entry?.probe_stale === true ||
		snapshot.health_board?.state === "stale";
	if (entry && snapshot && !stale) {
		const http = describeServiceProbe(entry, snapshot, "public");
		states.set(
			"public",
			ownerHttpObservationState(
				http,
				entry.http_status,
				false,
				entry.public_probe_verification ===
					"access_protected_origin_unverified" ||
					entry.cloudflare_default_deny === true,
			),
		);
		const lan = describeServiceProbe(entry, snapshot, "internal");
		states.set(
			"internal",
			["observed", "failed"].includes(lan.state)
				? (entry.internal_state ?? "unknown")
				: "unknown",
		);
		if (!["observed", "failed"].includes(http.state))
			states.set("tls", "unknown");
		if (entry.cloudflare_status_confirmed !== true)
			states.set("cloudflare", "unknown");
		if (snapshot.truenas_runtime_stale) states.set("runtime", "unknown");
	}
	for (const id of BOARD_PROBE_IDS) {
		// Exact service identity; a global or similarly named probe is insufficient.
		states.set(
			id,
			entry?.id === serviceId
				? (snapshot?.operator_probe_states?.[serviceId]?.[id] ?? "unknown")
				: "unknown",
		);
	}
	return (
		<div
			className="d-flex flex-wrap justify-content-center gap-2 mt-2 small"
			role="list"
			aria-label={
				french ? "Signaux de santé du service" : "Service health signals"
			}
			data-service-signal-strip
		>
			{(Object.keys(SIGNALS) as SignalId[]).map((id) => {
				const [icon, en, fr] = SIGNALS[id];
				const label = french ? fr : en;
				const boardSignal = (BOARD_PROBE_IDS as readonly string[]).includes(id);
				const boardStale =
					unavailable ||
					!snapshot ||
					snapshot.health_board?.state !== "fresh" ||
					!freshBoardProbeTime(
						snapshot.health_board.generated_at,
						Date.parse(snapshot.checked_at),
					);
				const state = (boardSignal ? boardStale : stale)
					? "unknown"
					: (states.get(id) ?? "unknown");
				const description = `${label}: ${t(EFFECTIVE_HEALTH_LABEL_KEY[state])}`;
				const color = homelabHealthTextColor(state);
				return (
					<span key={id} role="listitem">
						<a
							href={fastApiServiceUrl(serviceId)}
							target="_blank"
							rel="noopener noreferrer"
							className="d-inline-flex align-items-center gap-1 rounded px-2 py-1 text-decoration-none"
							data-service-signal={id}
							data-service-signal-state={state}
							title={description}
							aria-label={description}
							style={{
								color,
								border: `1px solid ${color}`,
								background: "var(--ui-surface-card)",
							}}
						>
							<i className={icon} aria-hidden="true" />
							{label}
							<i className={STATE_ICON[state]} aria-hidden="true" />
						</a>
					</span>
				);
			})}
		</div>
	);
}
