import assert from "node:assert/strict";
import { test } from "node:test";
import type { FastApiHealthBoardSnapshot } from "../lib/fastApiHealthBoard";
import { fastApiServiceUrl } from "../lib/fastApiServiceUrl";
import {
	projectBoardProbeStates,
	retainBoardProbeStates,
} from "../lib/homelabBoardProbeSignals";

const now = Date.parse("2027-01-01T10:00:00Z");
const at = new Date(now).toISOString();
const board: FastApiHealthBoardSnapshot = {
	schema_version: 1,
	state: "fresh",
	refreshing: false,
	generated_at: at,
	runtime: null,
	homelab: {
		services: [
			{
				id: "redis",
				direct_probe_observed_at: at,
				dns_state: "ok",
				api_probe_state: "fail",
				api_probe_url: "https://example.test/api",
			},
			{ id: "other", dns_state: "ok" },
		],
	},
	healthz: {
		checks: { redis: { prometheus_up: true }, global: { prometheus_up: true } },
	},
	sickz: {
		checks: { redis: { security_policy_status: "warn", policy_status: "ok" } },
	},
	platform_metrics: {
		generated_at: at,
		synthetic_probes: {
			state: "observed",
			gatus_up: 1,
			services: { redis: { HTTP: { success: 1 }, TCP: { success: 0 } } },
		},
	},
};
test("board shows only exact service-level independent probe evidence", () => {
	const status = projectBoardProbeStates(board, now);
	assert.deepEqual(status.redis, {
		dns: "ok",
		api: "fail",
		gatus: "fail",
		prometheus: "ok",
		policy: "warn",
	});
	assert.deepEqual(status.other, {
		dns: "unknown",
		api: "unknown",
		gatus: "unknown",
		prometheus: "unknown",
		policy: "unknown",
	});
	assert.equal(status.global, undefined);
});
test("stale board and ambiguous identity do not certify probes", () => {
	assert.equal(
		Object.keys(projectBoardProbeStates(board, now + 181_000)).length,
		0,
	);
	assert.equal(
		Object.keys(projectBoardProbeStates({ ...board, state: "stale" }, now))
			.length,
		0,
	);
	const duplicate = {
		...board,
		homelab: { services: [{ id: "redis" }, { id: "redis" }] },
	};
	assert.equal(projectBoardProbeStates(duplicate, now).redis, undefined);
});
test("FastAPI service links open the full board and exact validated card", () => {
	const url = new URL(fastApiServiceUrl("site-alban"));
	assert.equal(url.origin, "https://fastapi-sample.albandrieu.com");
	assert.equal(url.searchParams.get("ui_full"), "1");
	assert.equal(url.searchParams.get("service"), "site-alban");
	assert.equal(
		new URL(fastApiServiceUrl("bad&token=secret")).searchParams.has("service"),
		false,
	);
});

test("intermediate probe refresh cannot erase or prolong still-current board evidence", () => {
	const base = { schema_version: 2, checked_at: at, services: [] };
	const previous = {
		...base,
		health_board: {
			state: "fresh" as const,
			refreshing: false,
			generated_at: at,
		},
		operator_probe_states: projectBoardProbeStates(board, now),
	};
	assert.equal(
		retainBoardProbeStates(base, previous, now + 60_000).operator_probe_states,
		previous.operator_probe_states,
	);
	assert.equal(
		retainBoardProbeStates(base, previous, now + 181_000).operator_probe_states,
		undefined,
	);
});

test("explicitly stale or unconfirmed Gatus samples cannot certify service health", () => {
	const sample = {
		...board,
		platform_metrics: {
			generated_at: at,
			synthetic_probes: {
				state: "observed",
				gatus_up: 1,
				services: {
					redis: {
						HTTP: { success: 1, stale: true },
						HTTPS: { success: 0, confirmed: false },
						TCP: { success: 1, cache_age_seconds: 181 },
					},
				},
			},
		},
	};
	assert.equal(projectBoardProbeStates(sample, now).redis.gatus, "unknown");
	sample.platform_metrics.synthetic_probes.services.redis.HTTP.stale = false;
	assert.equal(projectBoardProbeStates(sample, now).redis.gatus, "ok");
});
