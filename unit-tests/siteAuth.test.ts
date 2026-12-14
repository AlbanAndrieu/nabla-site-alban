import assert from "node:assert/strict";
import test from "node:test";

import { POST as login } from "../app/api/auth/login/route";
import { POST as logout } from "../app/api/auth/logout/route";
import { GET as session } from "../app/api/auth/session/route";
import {
	parseCredentials,
	SITE_SESSION_COOKIE,
	sameOriginRequest,
	siteAuthBaseUrl,
	upstreamLogin,
	upstreamMe,
} from "../lib/siteAuth";

// JWT factice mais de forme valide ; aucune valeur réelle.
const TOKEN = "aaa.bbb.ccc";
const BASE = "https://api.example.test";

function jsonResponse(body: unknown, status = 200) {
	return new Response(JSON.stringify(body), {
		status,
		headers: { "content-type": "application/json" },
	});
}

function withEnv<T>(value: string | undefined, run: () => Promise<T>) {
	const previous = process.env.SITE_AUTH_API_URL;
	if (value === undefined) delete process.env.SITE_AUTH_API_URL;
	else process.env.SITE_AUTH_API_URL = value;
	return run().finally(() => {
		if (previous === undefined) delete process.env.SITE_AUTH_API_URL;
		else process.env.SITE_AUTH_API_URL = previous;
	});
}

function loginRequest(init: { origin?: string | null; body?: string } = {}) {
	const headers = new Headers({
		host: "site.test",
		"content-type": "application/json",
	});
	if (init.origin !== null)
		headers.set("origin", init.origin ?? "https://site.test");
	return new Request("https://site.test/api/auth/login", {
		method: "POST",
		headers,
		body: init.body ?? JSON.stringify({ email: "a@b.test", password: "pw" }),
	}) as never;
}

test("l'URL d'API doit être https (ou localhost) sans identifiants ni requête", () => {
	assert.equal(siteAuthBaseUrl({}), null);
	assert.equal(
		siteAuthBaseUrl({ SITE_AUTH_API_URL: "http://api.example.test" }),
		null,
	);
	assert.equal(
		siteAuthBaseUrl({ SITE_AUTH_API_URL: "https://u:p@api.example.test" }),
		null,
	);
	assert.equal(
		siteAuthBaseUrl({ SITE_AUTH_API_URL: "https://api.example.test/?x=1" }),
		null,
	);
	assert.equal(
		siteAuthBaseUrl({ SITE_AUTH_API_URL: "http://localhost:8091" }),
		"http://localhost:8091",
	);
	assert.equal(
		siteAuthBaseUrl({ SITE_AUTH_API_URL: "https://api.example.test/api/" }),
		"https://api.example.test/api",
	);
});

test("les identifiants invalides ou trop longs sont refusés avant tout appel amont", () => {
	assert.deepEqual(parseCredentials({ email: " a@b.test ", password: "pw" }), {
		email: "a@b.test",
		password: "pw",
	});
	for (const bad of [
		null,
		"x",
		{},
		{ email: "a@b.test" },
		{ email: "nope", password: "pw" },
		{ email: "a@b.test", password: "" },
		{ email: "a@b.test", password: "x".repeat(257) },
		{ email: 1, password: "pw" },
	])
		assert.equal(parseCredentials(bad), null);
});

test("sameOriginRequest refuse l'absence d'Origin et un autre hôte", () => {
	const make = (origin?: string) =>
		new Request("https://site.test/x", {
			headers: { host: "site.test", ...(origin ? { origin } : {}) },
		});
	assert.equal(sameOriginRequest(make("https://site.test")), true);
	assert.equal(sameOriginRequest(make("https://evil.test")), false);
	assert.equal(sameOriginRequest(make()), false);
});

test("upstreamLogin renvoie le jeton, distingue refus et indisponibilité, rejette un jeton mal formé", async () => {
	const ok = await upstreamLogin(
		BASE,
		{ email: "a@b.test", password: "pw" },
		async () => jsonResponse({ access_token: TOKEN, token_type: "bearer" }),
	);
	assert.deepEqual(ok, { ok: true, token: TOKEN });
	assert.deepEqual(
		await upstreamLogin(BASE, { email: "a@b.test", password: "pw" }, async () =>
			jsonResponse({ detail: "LOGIN_BAD_CREDENTIALS" }, 400),
		),
		{ ok: false, reason: "invalid" },
	);
	assert.deepEqual(
		await upstreamLogin(BASE, { email: "a@b.test", password: "pw" }, async () =>
			jsonResponse({}, 503),
		),
		{ ok: false, reason: "unavailable" },
	);
	assert.deepEqual(
		await upstreamLogin(BASE, { email: "a@b.test", password: "pw" }, async () =>
			jsonResponse({
				access_token: "x\r\nSet-Cookie: a=b",
				token_type: "bearer",
			}),
		),
		{ ok: false, reason: "unavailable" },
	);
	assert.deepEqual(
		await upstreamLogin(
			BASE,
			{ email: "a@b.test", password: "pw" },
			async () => {
				throw new Error("réseau");
			},
		),
		{ ok: false, reason: "unavailable" },
	);
});

test("upstreamLogin envoie un formulaire sans suivre de redirection", async () => {
	let seen: { url: string; init: RequestInit } | undefined;
	await upstreamLogin(
		BASE,
		{ email: "a@b.test", password: "pw" },
		async (url, init) => {
			seen = { url: String(url), init: init as RequestInit };
			return jsonResponse({}, 400);
		},
	);
	assert.equal(seen?.url, `${BASE}/auth/jwt/login`);
	assert.equal(seen?.init.redirect, "manual");
	assert.equal(String(seen?.init.body), "username=a%40b.test&password=pw");
});

test("upstreamMe n'appelle pas l'API avec un jeton mal formé et ne renvoie que l'e-mail", async () => {
	let calls = 0;
	assert.equal(
		await upstreamMe(BASE, "pas un jwt", async () => {
			calls++;
			return jsonResponse({});
		}),
		null,
	);
	assert.equal(calls, 0);
	assert.deepEqual(
		await upstreamMe(BASE, TOKEN, async () =>
			jsonResponse({ email: "a@b.test", id: "secret", is_superuser: true }),
		),
		{ email: "a@b.test" },
	);
	assert.equal(
		await upstreamMe(BASE, TOKEN, async () => jsonResponse({}, 401)),
		null,
	);
});

test("sans SITE_AUTH_API_URL, les trois routes répondent 404 no-store", async () => {
	await withEnv(undefined, async () => {
		for (const res of [
			await login(loginRequest()),
			await logout(loginRequest()),
			await session({ cookies: { get: () => undefined } } as never),
		]) {
			assert.equal(res.status, 404);
			assert.equal(res.headers.get("cache-control"), "no-store");
		}
	});
});

test("login refuse une écriture inter-sites et un corps invalide avant tout appel amont", async () => {
	await withEnv(BASE, async () => {
		assert.equal(
			(await login(loginRequest({ origin: "https://evil.test" }))).status,
			403,
		);
		assert.equal((await login(loginRequest({ origin: null }))).status, 403);
		assert.equal(
			(await login(loginRequest({ body: "{pas du json" }))).status,
			400,
		);
		assert.equal(
			(
				await login(
					loginRequest({ body: JSON.stringify({ email: "x", password: "y" }) }),
				)
			).status,
			400,
		);
	});
});

test("login pose un cookie HttpOnly Secure sans exposer le jeton dans le corps", async () => {
	const original = globalThis.fetch;
	globalThis.fetch = (async () =>
		jsonResponse({
			access_token: TOKEN,
			token_type: "bearer",
		})) as typeof fetch;
	try {
		await withEnv(BASE, async () => {
			const res = await login(loginRequest());
			assert.equal(res.status, 200);
			const cookie = res.headers.get("set-cookie") ?? "";
			assert.match(cookie, new RegExp(`^${SITE_SESSION_COOKIE}=${TOKEN};`));
			assert.match(cookie, /HttpOnly/i);
			assert.match(cookie, /Secure/i);
			assert.match(cookie, /SameSite=lax/i);
			assert.match(cookie, /Path=\//);
			assert.doesNotMatch(cookie, /Domain=/i);
			assert.equal((await res.text()).includes(TOKEN), false);
		});
	} finally {
		globalThis.fetch = original;
	}
});

test("un refus amont donne 401 sans cookie, une panne amont 503", async () => {
	const original = globalThis.fetch;
	try {
		await withEnv(BASE, async () => {
			globalThis.fetch = (async () => jsonResponse({}, 400)) as typeof fetch;
			const denied = await login(loginRequest());
			assert.equal(denied.status, 401);
			assert.equal(denied.headers.get("set-cookie"), null);
			globalThis.fetch = (async () => jsonResponse({}, 502)) as typeof fetch;
			assert.equal((await login(loginRequest())).status, 503);
		});
	} finally {
		globalThis.fetch = original;
	}
});

test("logout efface le cookie et refuse l'inter-sites", async () => {
	await withEnv(BASE, async () => {
		assert.equal(
			(await logout(loginRequest({ origin: "https://evil.test" }))).status,
			403,
		);
		const res = await logout(loginRequest());
		assert.equal(res.status, 200);
		assert.match(res.headers.get("set-cookie") ?? "", /Max-Age=0/i);
	});
});

test("session renvoie authenticated:false sans cookie et n'appelle pas l'API", async () => {
	const original = globalThis.fetch;
	let calls = 0;
	globalThis.fetch = (async () => {
		calls++;
		return jsonResponse({});
	}) as typeof fetch;
	try {
		await withEnv(BASE, async () => {
			const res = await session({ cookies: { get: () => undefined } } as never);
			assert.deepEqual(await res.json(), { authenticated: false });
			assert.equal(calls, 0);
		});
	} finally {
		globalThis.fetch = original;
	}
});
