import type { BoardProbeIndex } from "./homelabBoardProbeSignals";

export type VerifiedHomelabHealthState = "ok" | "warn" | "fail";
// "scheduled": a night-window App outside its window, an expected stop (purple).
export type HomelabHealthState =
	| VerifiedHomelabHealthState
	| "unknown"
	| "scheduled";
export type HomelabProbeSource = "origin" | "memory" | "deadline";

export type HomelabDependencyEvidence = {
	target: string;
	target_name?: string;
	relation_type: string;
	target_state: HomelabHealthState;
	target_effective_state?: HomelabHealthState;
	target_observed_at?: string | null;
	target_observation_age_seconds?: number | null;
	target_observation_stale?: boolean;
	evidence: string[];
	description?: string;
};

export type HomelabRollingProbeEvidence = {
	probe_source?: HomelabProbeSource;
	probe_observed_at?: string | null;
	probe_age_seconds?: number | null;
	probe_stale?: boolean;
	probe_stale_after_seconds?: number;
	probe_interval_seconds?: number;
	next_probe_in_seconds?: number;
	probe_refresh_error?: string;
	last_known_state?: HomelabHealthState | null;
	last_known_reachable?: boolean | null;
	last_known_http_status?: number | null;
	warning?: string;
	timed_out?: boolean;
	error_kind?: string;
};

export type HomelabScopedProbeEvidence = {
	direct_probe_source?: HomelabProbeSource;
	direct_probe_observed_at?: string | null;
	direct_probe_age_seconds?: number | null;
	direct_probe_stale?: boolean;
	direct_probe_refresh_error?: string;
	internal_probe_source?: HomelabProbeSource;
	internal_probe_observed_at?: string | null;
	internal_probe_age_seconds?: number | null;
	internal_probe_stale?: boolean;
	internal_probe_refresh_error?: string;
};

/** OWNER-only exposure metadata delivered by the authenticated FastAPI health API.
 * Never copy this DTO into the public SERVICE v2 cache or the Backstage projection.
 */
export type HomelabOwnerExposure = {
	declared?: {
		external?: boolean;
		endpoint_enabled?: boolean | null;
		internal_host?: string | null;
		internal_port?: number | null;
	};
	observed?: {
		cloudflare_origin_service?: string | null;
		cloudflare_origin_matches_topology?: boolean | null;
		topology_internal_host?: string | null;
		topology_internal_port?: number | null;
	};
	provider_status_confirmed?: boolean;
	state?: string;
	reasons?: string[];
};

export type HomelabHealthEntry = HomelabRollingProbeEvidence &
	HomelabScopedProbeEvidence & {
		id?: string;
		name: string;
		url: string;
		url_derived?: boolean;
		exposure_intent?: "public" | "internal";
		exposure?: HomelabOwnerExposure;
		internal_probe_execution?:
			| "disabled"
			| "not-configured"
			| "not-executed"
			| "stale"
			| "failed"
			| "observed";
		runtime_primary_container_state?: string | null;
		runtime_primary_container_issue?: boolean;
		reachable: boolean | null;
		http_status: number;
		state: HomelabHealthState;
		local_state?: HomelabHealthState;
		dependency_state?: HomelabHealthState | null;
		effective_state?: HomelabHealthState;
		required_dependencies?: string[];
		blocked_by?: string[];
		degraded_by?: string[];
		unconfirmed_dependencies?: string[];
		dependency_cycle?: string[];
		dependency_evidence?: HomelabDependencyEvidence[];
		observed_at?: string | null;
		observation_age_seconds?: number | null;
		observation_stale?: boolean;
		tls_trusted?: boolean | null;
		latency_ms?: number;
		error?: string;
		application_error?: string | null;
		cloudflare_access_secondary_probe_eligible?: boolean;
		cloudflare_access_secondary_probe_attempted?: boolean;
		public_probe_verification?:
			| "access_protected_origin_unverified"
			| "authenticated_origin_observed"
			| "authenticated_origin_unverified";
		cloudflare_access_signal?: boolean;
		cloudflare_default_deny?: boolean;
		cloudflare_service_auth_attempted?: boolean;
		cloudflare_service_token_access_passed?: boolean;
		anonymous_http_status?: number;
		public_probe_auth_mode?: string;
		tunnel_status?: string | null;
		tunnel_name?: string | null;
		cloudflare_status_confirmed?: boolean;
		cloudflare_warning?: string;
		direct_state?: HomelabHealthState | null;
		internal_state?: HomelabHealthState | null;
		runtime_state?: string | null;
		runtime_app?: string | null;
		runtime_reachable?: boolean | null;
		runtime_missing?: boolean;
		runtime_stale?: boolean;
		tunnel_stale?: boolean;
	};

export type HomelabInternalHealthEntry = HomelabRollingProbeEvidence & {
	id?: string;
	name: string;
	host: string;
	port: number;
	reachable: boolean | null;
	state: VerifiedHomelabHealthState;
	latency_ms?: number;
	error?: string;
};

export type TrueNasRuntimeContainer = {
	service_name?: string | null;
	state?: string | null;
};

export type TrueNasRuntimeApp = {
	id: string;
	name: string;
	state: string;
	active_workloads?: { container_details?: TrueNasRuntimeContainer[] };
};

export type TrueNasApiHealth = {
	reachable: boolean;
	apps?: TrueNasRuntimeApp[];
	error?: string;
};

export type TrueNasHealth = {
	state: VerifiedHomelabHealthState;
	public?: HomelabHealthEntry | null;
	internal?: HomelabInternalHealthEntry | null;
	api?: TrueNasApiHealth | null;
	internal_probe_enabled?: boolean;
	verify_ssl?: boolean;
};

export type PfSenseDnsResolverPosture = {
	enabled?: boolean | null;
	running?: boolean | null;
	forwarding?: boolean | null;
	forward_tls_upstream?: boolean | null;
	port?: number | null;
};

export type PfSenseDnsUpstreamPosture = {
	count: number;
	independent_from_truenas?: boolean | null;
	truenas_only?: boolean | null;
};

export type PfSenseSecurityFilterObservation = {
	id: string;
	label: string;
	state: string;
	detail: string;
};

export type PfSenseIngressEndpoint = {
	ip?: string | null;
	port?: number;
	role?: string;
};

export type PfSenseIngressControlPath = {
	mode: string;
	independent_from_wan_filter: boolean;
	blind_spot: boolean;
	detail: string;
};

export type PfSenseIngressBlockObservation = {
	state: string;
	telemetry_available: boolean;
	attribution_available: boolean;
	engine?: string;
	firewall?: string;
	mechanism?: string;
	evidence: string;
	source?: PfSenseIngressEndpoint;
	destination?: PfSenseIngressEndpoint;
	table_entry_count?: number;
	control_path?: PfSenseIngressControlPath;
};

export type PfSenseDnsPosture = {
	configured: boolean;
	reachable: boolean | null;
	policy_state: HomelabHealthState;
	reason: string;
	resolver?: PfSenseDnsResolverPosture;
	upstream?: PfSenseDnsUpstreamPosture;
	security_filters?: PfSenseSecurityFilterObservation[];
	ingress_block?: PfSenseIngressBlockObservation;
	operator?: import("./homelabPfSenseOperatorTypes").PfSenseOperatorEvidence;
	error_stage?: string;
	error?: string;
};

export type HomelabProbeStateCounts = {
	ok?: number;
	warn?: number;
	fail?: number;
};

export type HomelabProbeEvidenceSummary = {
	known?: number;
	fresh?: number;
	cached?: number;
	coverage_percent?: number;
	evidence_ttl_seconds?: number;
	evidence_max_retention_seconds?: number;
};

export type HomelabProbeScopeSummary = {
	scope?: string;
	enabled?: boolean;
	eligible?: number;
	sampled?: number;
	scheduled?: number;
	completed?: number;
	timed_out?: number;
	rotating_sample?: boolean;
	budget_seconds?: number;
	per_probe_timeout_seconds?: number;
	max_concurrency?: number;
	elapsed_ms?: number;
	states?: HomelabProbeStateCounts;
	evidence?: HomelabProbeEvidenceSummary;
};

export type HomelabProbeSampling = {
	strategy?: string;
	cache_ttl_seconds?: number;
};

export type HomelabProbeSummary = {
	public?: HomelabProbeScopeSummary;
	internal?: HomelabProbeScopeSummary;
	catalog_service_count?: number;
	sampling?: HomelabProbeSampling;
};

export type HomelabProbeCache = {
	source?: "origin" | "memory";
	age_seconds?: number;
	ttl_seconds?: number;
	stale?: boolean;
};

export type HomelabHealthBoardMetadata = {
	state: "pending" | "fresh" | "stale";
	refreshing: boolean;
	generated_at: string | null;
	age_seconds?: number;
	retry_after_seconds?: number;
	error?: string | null;
};

export type HomelabReconciliationMetadata = {
	provider_reads_reused?: boolean;
	truenas_runtime_source?: string;
};

export type HomelabHealthSnapshot = {
	schema_version: number;
	checked_at: string;
	refresh_elapsed_ms?: number;
	services: HomelabHealthEntry[];
	truenas?: TrueNasHealth | null;
	internal_probes_enabled?: boolean;
	internal_services?: HomelabInternalHealthEntry[];
	probe_summary?: HomelabProbeSummary;
	probe_cache?: HomelabProbeCache;
	health_board?: HomelabHealthBoardMetadata;
	operator_probe_states?: BoardProbeIndex;
	reconciliation?: HomelabReconciliationMetadata;
	truenas_runtime_reachable?: boolean;
	truenas_runtime_stale?: boolean;
	cloudflare_configured?: boolean;
	cloudflare_tunnels_observed?: number;
	pfsense?: {
		dns?: PfSenseDnsPosture;
	};
};

export type HomelabHealthSource = "fastapi" | "fastapi-probes" | "unavailable";
