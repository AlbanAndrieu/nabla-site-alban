import assert from "node:assert/strict";
import { test } from "node:test";
import { parseProfileRole, parseProfileSession } from "../lib/siteProfile";

test("session is established only by a valid response", () => {
	assert.deepEqual(
		parseProfileSession(200, {
			authenticated: true,
			email: "fixture@example.test",
		}),
		{ kind: "connected", email: "fixture@example.test" },
	);
	assert.deepEqual(parseProfileSession(200, { authenticated: false }), {
		kind: "anonymous",
	});
	assert.deepEqual(parseProfileSession(401, null), { kind: "expired" });
	assert.deepEqual(parseProfileSession(404, null), { kind: "disabled" });
	assert.deepEqual(
		parseProfileSession(500, {
			authenticated: true,
			email: "fixture@example.test",
		}),
		{ kind: "unavailable" },
	);
	assert.deepEqual(
		parseProfileSession(200, { authenticated: true, email: "" }),
		{ kind: "unavailable" },
	);
	assert.deepEqual(parseProfileSession(200, null), { kind: "unavailable" });
});

test("homelab role is independent and fails closed", () => {
	assert.equal(parseProfileRole({ trusted: true }), "owner");
	assert.equal(
		parseProfileRole({ trusted: true, mode: "public-readonly" }),
		"service",
	);
	assert.equal(parseProfileRole({ trusted: true, mode: "unknown" }), "public");
	assert.equal(
		parseProfileRole({ trusted: false, mode: "public-readonly" }),
		"public",
	);
	assert.equal(parseProfileRole(null), "public");
});
