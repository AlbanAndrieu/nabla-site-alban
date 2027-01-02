import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
	indexOwnerNavigation,
	observedOwnerServiceNavigation,
} from "../lib/homelabOwnerServiceNavigation.ts";

const service = {
	id: "component:default/gatus",
	name: "Gatus",
	entityRef: "component:default/gatus",
	endpointEnabled: false,
};
const entry = {
	id: "gatus",
	name: "Gatus",
	url: "https://gatus.albandrieu.com/",
	reachable: true,
	http_status: 200,
	state: "ok",
	tunnel_status: "HEALTHY",
	runtime_state: "RUNNING",
	exposure_intent: "public",
	exposure: {
		declared: {
			external: true,
			internal_host: "172.17.0.24",
			internal_port: 8085,
		},
	},
};
const snapshot = {
	schema_version: 5,
	checked_at: "2026-10-24T12:00:00Z",
	services: [entry],
	internal_services: [
		{
			id: "gatus",
			name: "Gatus",
			host: "172.17.0.24",
			port: 8085,
			reachable: true,
			state: "ok",
		},
	],
};

test("only an OWNER snapshot can produce navigable targets", () => {
	assert.equal(observedOwnerServiceNavigation(service, null).externalUrl, "");
	assert.equal(
		observedOwnerServiceNavigation(service, null).service.endpointEnabled,
		false,
	);
	const result = observedOwnerServiceNavigation(service, snapshot);
	assert.equal(result.externalUrl, "https://gatus.albandrieu.com/");
	assert.equal(result.service.endpointEnabled, true);
	assert.equal(result.service.external, true);
	assert.equal(result.service.tunnelSecure, true);
	assert.equal(result.service.internalHost, "172.17.0.24");
	assert.equal(result.service.internalPort, 8085);
	assert.equal(result.internalProtocolObserved, false);
});

test("navigation omits health-check query credentials and fragments", () => {
	const sensitive = {
		...snapshot,
		services: [
			{
				...entry,
				url: "https://gatus.albandrieu.com/health?token=private#secret",
			},
		],
	};
	assert.equal(
		observedOwnerServiceNavigation(service, sensitive).externalUrl,
		"https://gatus.albandrieu.com/health",
	);
});

test("internal-only probe cannot become an external or guessed hostname link", () => {
	const privateOnly = {
		...snapshot,
		services: [{ ...entry, url: "http://172.17.0.24:8085" }],
	};
	const result = observedOwnerServiceNavigation(service, privateOnly);
	assert.equal(result.externalUrl, "");
	assert.equal(result.service.endpointEnabled, false);
	assert.equal(result.service.internalSecure, false);
	assert.equal(result.internalProtocolObserved, true);
});

test("unmatched, malformed and credentialed endpoints fail closed", () => {
	assert.equal(
		observedOwnerServiceNavigation(
			{
				id: "component:default/missing",
				entityRef: "component:default/missing",
				name: "Gatus",
				endpointEnabled: false,
			},
			snapshot,
		).externalUrl,
		"",
	);
	for (const url of [
		"javascript:alert(1)",
		"https://user:password@example.com",
		"not-a-url",
	]) {
		const bad = { ...snapshot, services: [{ ...entry, url }] };
		assert.equal(observedOwnerServiceNavigation(service, bad).externalUrl, "");
	}
	const duplicate = { ...snapshot, services: [entry, entry] };
	assert.equal(
		observedOwnerServiceNavigation(service, duplicate).externalUrl,
		"",
	);
});

test("LAN targets restore from declared FastAPI exposure when internal probes are disabled", () => {
	const withoutInternalProbes = {
		...snapshot,
		internal_probes_enabled: false,
		internal_services: [],
	};
	const result = observedOwnerServiceNavigation(service, withoutInternalProbes);
	assert.equal(result.service.internalHost, "172.17.0.24");
	assert.equal(result.service.internalPort, 8085);
	assert.equal(result.internalTargetSource, "declared");
	assert.equal(result.internalProtocolObserved, false);
	assert.equal(result.externalUrl, "https://gatus.albandrieu.com/");
});

test("internal intent and disabled endpoints never acquire a public link", () => {
	const internal = {
		...entry,
		exposure_intent: "internal",
		exposure: {
			declared: {
				external: false,
				endpoint_enabled: true,
				internal_host: "172.17.0.24",
				internal_port: 8085,
			},
		},
	};
	assert.equal(
		observedOwnerServiceNavigation(service, {
			...snapshot,
			services: [internal],
		}).externalUrl,
		"",
	);
	const disabled = {
		...entry,
		exposure: {
			declared: {
				external: true,
				endpoint_enabled: false,
				internal_host: "172.17.0.24",
				internal_port: 8085,
			},
		},
	};
	assert.equal(
		observedOwnerServiceNavigation(service, {
			...snapshot,
			services: [disabled],
		}).externalUrl,
		"",
	);
});

test("Cloudflare origin drift is disclosed instead of rewriting declared ports", () => {
	const withDrift = {
		...entry,
		exposure: {
			declared: {
				external: true,
				internal_host: "172.17.0.24",
				internal_port: 30287,
			},
			observed: {
				cloudflare_origin_service: "http://172.17.0.24:8085",
				cloudflare_origin_matches_topology: false,
			},
		},
	};
	const result = observedOwnerServiceNavigation(service, {
		...snapshot,
		services: [withDrift],
		internal_services: [],
	});
	assert.equal(result.service.internalPort, 30287);
	assert.equal(result.internalRouteMismatch, true);
	assert.equal(result.internalProtocolObserved, false);
});

test("public cards cannot show owner evidence or clickable private endpoints", () => {
	const root = new URL("../", import.meta.url);
	const grid = readFileSync(
		new URL("app/components/homelab/HomelabServiceGrid.tsx", root),
		"utf8",
	);
	const card = readFileSync(
		new URL("app/components/homelab/HomelabServiceCard.tsx", root),
		"utf8",
	);
	const block = readFileSync(
		new URL("app/components/homelab/HomelabServicesBlock.tsx", root),
		"utf8",
	);
	assert.match(grid, /readOnly \|\| healthUnavailable \? null : snapshot/);
	assert.match(grid, /readOnly=\{readOnly \|\| ownerBoundary\}/);
	assert.match(grid, /ownerView=\{!readOnly\}/);
	assert.match(block, /readOnly=\{readOnly\}/);
	assert.match(card, /ownerView = !readOnly/);
	assert.match(card, /!readOnly &&\s+typeof svc.internalHost/);
	assert.match(card, /!readOnly && svc.endpointEnabled/);
});

test("cards precede a deferred ReactFlow and troubleshooting is opt-in", () => {
	const root = new URL("../", import.meta.url);
	const block = readFileSync(
		new URL("app/components/homelab/HomelabServicesBlock.tsx", root),
		"utf8",
	);
	const effects = readFileSync(
		new URL("app/components/homelab/homelabServicesBlockEffects.ts", root),
		"utf8",
	);
	const troubleshooting = readFileSync(
		new URL("app/components/homelab/ServiceTroubleshootingEvidence.tsx", root),
		"utf8",
	);
	const summary = readFileSync(
		new URL("app/components/homelab/ServiceOwnerEvidenceSummary.tsx", root),
		"utf8",
	);
	assert.match(block, /data-homelab-service-hierarchy/);
	assert.doesNotMatch(block, /data-homelab-service-reactflow/);
	assert.match(effects, /IntersectionObserver/);
	assert.doesNotMatch(block, /graphInView/);
	assert.match(troubleshooting, /if \(!anchoredDetails\.open\) return/);
	for (const id of [
		"docker",
		"https",
		"cloudflare",
		"http",
		"latency",
		"prometheus",
	]) {
		assert.match(summary, new RegExp('key: "' + id + '"'));
	}
	assert.match(summary, /const boardStale = snapshot\.health_board/);
	assert.match(
		summary,
		/const stale = unavailable \|\| snapshot\.truenas_runtime_stale/,
	);
	assert.match(summary, /data-owner-board-stale/);
	assert.match(summary, /access_protected_origin_unverified/);
	assert.match(summary, /provider_status_confirmed === true/);
	assert.match(summary, /publicProbe.observedAt/);
	const probeHelper = readFileSync(
		new URL("lib/homelabProbeEvidencePresentation.ts", root),
		"utf8",
	);
	assert.match(probeHelper, /direct_probe_observed_at/);
	assert.match(probeHelper, /internal_probe_observed_at/);
	assert.match(summary, /runtime_primary_container_issue/);
	assert.match(summary, /internal_probes_enabled === false/);
	assert.match(summary, /probeMetric\("lan"/);
});

test("a declared LAN URL without a probe is never labeled as measured", () => {
	const withoutProbes = {
		...snapshot,
		internal_probes_enabled: false,
		internal_services: [],
		services: [{ ...entry, url: "http://172.17.0.24:8085" }],
	};
	const result = observedOwnerServiceNavigation(service, withoutProbes);
	assert.equal(result.internalTargetSource, "declared");
	assert.equal(result.internalProtocolObserved, false);
	assert.equal(result.service.internalHost, "172.17.0.24");
	assert.equal(result.service.internalPort, 8085);
});

test("one indexed OWNER snapshot serves all cards while duplicate identities fail closed", () => {
	const indexed = indexOwnerNavigation(snapshot);
	assert.equal(indexed.services.get("gatus"), entry);
	assert.equal(indexed.internal.get("gatus")?.port, 8085);
	assert.deepEqual(
		observedOwnerServiceNavigation(service, snapshot, indexed),
		observedOwnerServiceNavigation(service, snapshot),
	);

	// Duplicate OWNER rows must never yield a public link, regardless of order.
	const ambiguous = {
		...snapshot,
		services: [entry, { ...entry, url: "https://other.example/" }],
	};
	const ambiguousIndex = indexOwnerNavigation(ambiguous);
	assert.equal(ambiguousIndex.services.has("gatus"), false);
	assert.equal(
		observedOwnerServiceNavigation(service, ambiguous, ambiguousIndex)
			.externalUrl,
		"",
	);

	// Duplicate LAN probes are not a basis for choosing a host/port.
	// A distinct, valid declaration remains visible but is explicitly unprobed.
	const duplicateInternal = {
		...snapshot,
		internal_services: [
			...snapshot.internal_services,
			{
				...snapshot.internal_services[0],
				host: "172.17.0.99",
				port: 5432,
			},
		],
	};
	const internalIndex = indexOwnerNavigation(duplicateInternal);
	assert.equal(internalIndex.internal.has("gatus"), false);
	const result = observedOwnerServiceNavigation(
		service,
		duplicateInternal,
		internalIndex,
	);
	assert.equal(result.service.internalHost, "172.17.0.24");
	assert.equal(result.service.internalPort, 8085);
	assert.equal(result.internalTargetSource, "declared");

	// The canonical Backstage entity ref, not a coincident display name, owns the row.
	const wrongIdentity = {
		...service,
		id: "component:default/other",
		entityRef: "component:default/other",
	};
	assert.equal(
		observedOwnerServiceNavigation(wrongIdentity, snapshot, indexed)
			.externalUrl,
		"",
	);
});

test("Only the declared public website can be navigated when its health row is absent", () => {
	const website = {
		id: "component:default/site-alban",
		entityRef: "component:default/site-alban",
		name: "Site Alban",
		category: "web",
		kind: "website",
		description: "",
	};
	const snapshot = {
		schema_version: 2,
		checked_at: new Date().toISOString(),
		services: [],
	};
	assert.equal(
		observedOwnerServiceNavigation(website, snapshot).externalUrl,
		"https://www.albanandrieu.com/",
	);
	const denied = {
		id: "site-alban",
		name: "Site Alban",
		url: "https://www.albanandrieu.com/",
		state: "unknown",
		http_status: 0,
		reachable: null,
		exposure: { declared: { external: false } },
	};
	assert.equal(
		observedOwnerServiceNavigation(website, { ...snapshot, services: [denied] })
			.externalUrl,
		"",
	);
	assert.equal(
		observedOwnerServiceNavigation(website, {
			...snapshot,
			services: [denied, denied],
		}).externalUrl,
		"",
	);
	assert.equal(
		observedOwnerServiceNavigation(
			{ ...website, entityRef: "component:default/site-alban-preview" },
			snapshot,
		).externalUrl,
		"",
	);
});
