import assert from "node:assert/strict";
import test from "node:test";
import { NextRequest } from "next/server";

import { GET as callback } from "../app/api/auth/callback/route";
import { GET as login } from "../app/api/auth/login/route";
import { POST as logout } from "../app/api/auth/logout/route";
import { GET as session } from "../app/api/auth/session/route";
import {
	OIDC_FLOW_COOKIE,
	oidcConfig,
	SITE_SESSION_COOKIE,
	sameOriginRequest,
	seal,
	unseal,
} from "../lib/siteAuth";
import {
	authorizationUrl,
	exchangeCode,
	type Flow,
	identityFromIdToken,
	newFlow,
	pkceChallenge,
} from "../lib/siteOidc";

// Valeurs factices : aucun secret réel.
const ENV = {
	SITE_OIDC_ISSUER: "https://sso.example.test/realms/nabla",
	SITE_OIDC_CLIENT_ID: "nabla-site",
	SITE_OIDC_REDIRECT_URI: "https://site.test/api/auth/callback",
	SITE_SESSION_SECRET: "x".repeat(40),
};
const CFG = oidcConfig(ENV);
if (!CFG) throw new Error("configuration de test invalide");
const NONCE = "nonce-de-test";

function withEnv<T>(env: Record<string, string> | null, run: () => Promise<T>) {
	const previous = Object.fromEntries(
		Object.keys(ENV).map((key) => [key, process.env[key]]),
	);
	for (const key of Object.keys(ENV)) {
		if (env) process.env[key] = env[key];
		else delete process.env[key];
	}
	return run().finally(() => {
		for (const [key, value] of Object.entries(previous)) {
			if (value === undefined) delete process.env[key];
			else process.env[key] = value;
		}
	});
}

async function withFetch<T>(impl: typeof fetch, run: () => Promise<T>) {
	const original = globalThis.fetch;
	globalThis.fetch = impl;
	try {
		return await run();
	} finally {
		globalThis.fetch = original;
	}
}

const json = (body: unknown, status = 200) =>
	new Response(JSON.stringify(body), {
		status,
		headers: { "content-type": "application/json" },
	});

function idToken(claims: Record<string, unknown>) {
	const part = (value: unknown) =>
		Buffer.from(JSON.stringify(value)).toString("base64url");
	return `${part({ alg: "RS256" })}.${part(claims)}.c2ln`;
}

const goodClaims = (over: Record<string, unknown> = {}) => ({
	iss: CFG.issuer,
	aud: "nabla-site",
	sub: "user-1",
	email: "a@b.test",
	email_verified: true,
	nonce: NONCE,
	exp: Math.floor(Date.now() / 1000) + 300,
	...over,
});

const flowOf = (): Flow => ({ ...newFlow(), nonce: NONCE });

function cookieOf(res: Response, name: string) {
	const line = res.headers.getSetCookie().find((c) => c.startsWith(`${name}=`));
	return line ? line.slice(name.length + 1, line.indexOf(";")) : null;
}

function callbackRequest(query: string, flowCookie?: string) {
	return new NextRequest(`https://site.test/api/auth/callback?${query}`, {
		headers: flowCookie ? { cookie: `${OIDC_FLOW_COOKIE}=${flowCookie}` } : {},
	});
}

const sealFlow = (flow: Flow, ttl = 600) =>
	seal("flow", { ...flow, locale: "en" }, CFG.secret, ttl);

function sameOriginPost(origin: string | null, query = "") {
	const headers = new Headers({ host: "site.test" });
	if (origin) headers.set("origin", origin);
	return new NextRequest(`https://site.test/api/auth/logout${query}`, {
		method: "POST",
		headers,
	});
}

test("la configuration OIDC exige https, une URL de retour exacte et un secret de 32 caractères", () => {
	assert.equal(CFG.issuer, "https://sso.example.test/realms/nabla");
	assert.equal(
		oidcConfig({ ...ENV, SITE_OIDC_ISSUER: `${ENV.SITE_OIDC_ISSUER}/` })
			?.issuer,
		CFG.issuer,
	);
	assert.ok(
		oidcConfig({
			...ENV,
			SITE_OIDC_ISSUER: "http://localhost:8080/realms/nabla",
			SITE_OIDC_REDIRECT_URI: "http://localhost:3000/api/auth/callback",
		}),
	);
	for (const bad of [
		{ SITE_OIDC_ISSUER: "http://sso.example.test/realms/nabla" },
		{ SITE_OIDC_ISSUER: "https://u:p@sso.example.test/realms/nabla" },
		{ SITE_OIDC_ISSUER: "https://sso.example.test/realms/nabla?x=1" },
		{ SITE_OIDC_REDIRECT_URI: "https://site.test/autre" },
		{ SITE_OIDC_REDIRECT_URI: "https://site.test/api/auth/callback/" },
		{ SITE_OIDC_REDIRECT_URI: "http://site.test/api/auth/callback" },
		{ SITE_OIDC_CLIENT_ID: "" },
		{ SITE_OIDC_CLIENT_ID: "id avec espace" },
		{ SITE_SESSION_SECRET: "x".repeat(31) },
	])
		assert.equal(oidcConfig({ ...ENV, ...bad }), null, JSON.stringify(bad));
	assert.equal(oidcConfig({}), null);
});

test("seal/unseal refuse falsification, expiration, autre type et autre clé", () => {
	const value = seal("session", { email: "a@b.test" }, CFG.secret, 60);
	assert.equal(unseal("session", value, CFG.secret)?.email, "a@b.test");
	const [body, signature] = value.split(".");
	const forged = Buffer.from(
		JSON.stringify({ email: "root@b.test", typ: "session", exp: 9e9 }),
	).toString("base64url");
	for (const bad of [
		`${forged}.${signature}`,
		`${body}.${signature}x`,
		`${body}.`,
		`${value}.extra`,
		"n'importe quoi",
		"",
	])
		assert.equal(unseal("session", bad, CFG.secret), null, bad);
	assert.equal(unseal("flow", value, CFG.secret), null);
	assert.equal(unseal("session", value, "y".repeat(40)), null);
	assert.equal(unseal("session", value, CFG.secret, Date.now() + 61_000), null);
});

test("PKCE S256 suit le vecteur de la RFC 7636 et l'URL d'autorisation n'envoie que le challenge", () => {
	assert.equal(
		pkceChallenge("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk"),
		"E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM",
	);
	const flow = flowOf();
	const url = new URL(authorizationUrl(CFG, flow));
	assert.equal(
		`${url.origin}${url.pathname}`,
		"https://sso.example.test/realms/nabla/protocol/openid-connect/auth",
	);
	const p = url.searchParams;
	assert.equal(p.get("response_type"), "code");
	assert.equal(p.get("client_id"), "nabla-site");
	assert.equal(p.get("redirect_uri"), CFG.redirectUri);
	assert.equal(p.get("code_challenge_method"), "S256");
	assert.equal(p.get("code_challenge"), pkceChallenge(flow.verifier));
	assert.equal(p.get("state"), flow.state);
	assert.equal(p.get("nonce"), flow.nonce);
	assert.equal(url.href.includes(flow.verifier), false);
	assert.equal(p.has("client_secret"), false);
});

test("l'ID token est refusé si iss, aud, azp, exp, nonce, sub ou e-mail sont incorrects", () => {
	const ok = identityFromIdToken(idToken(goodClaims()), CFG, NONCE);
	assert.deepEqual(ok, {
		ok: true,
		identity: { sub: "user-1", email: "a@b.test" },
	});
	assert.equal(
		identityFromIdToken(
			idToken(goodClaims({ aud: ["nabla-site"] })),
			CFG,
			NONCE,
		).ok,
		true,
	);
	for (const over of [
		{ iss: "https://evil.test/realms/nabla" },
		{ aud: "autre-client" },
		{ aud: ["nabla-site", "autre"] },
		{ aud: ["nabla-site", "autre"], azp: "autre" },
		{ exp: Math.floor(Date.now() / 1000) - 120 },
		{ exp: "demain" },
		{ nonce: "rejoue" },
		{ nonce: undefined },
		{ sub: "" },
		{ sub: undefined },
		{ email: "pas-un-email" },
		{ email: undefined },
	])
		assert.deepEqual(
			identityFromIdToken(idToken(goodClaims(over)), CFG, NONCE),
			{ ok: false, reason: "failed" },
			JSON.stringify(over),
		);
	for (const verified of [false, undefined, "true"])
		assert.deepEqual(
			identityFromIdToken(
				idToken(goodClaims({ email_verified: verified })),
				CFG,
				NONCE,
			),
			{ ok: false, reason: "email_not_verified" },
		);
	for (const bad of ["", "a.b", "a.b.c.d", "!!!.???.***"])
		assert.equal(identityFromIdToken(bad, CFG, NONCE).ok, false, bad);
});

test("exchangeCode envoie le verifier sans secret, sans suivre de redirection, et classe les échecs", async () => {
	let seen: { url: string; init?: RequestInit } | undefined;
	const reply = (res: Response) =>
		(async (url, init) => {
			seen = { url: String(url), init };
			return res;
		}) as typeof fetch;
	const result = await exchangeCode(
		CFG,
		"code-1",
		"verifier-1",
		reply(json({ id_token: "a.b.c" })),
	);
	assert.deepEqual(result, { ok: true, idToken: "a.b.c" });
	assert.equal(
		seen?.url,
		"https://sso.example.test/realms/nabla/protocol/openid-connect/token",
	);
	assert.equal(seen?.init?.redirect, "manual");
	const body = seen?.init?.body as URLSearchParams;
	assert.equal(body.get("grant_type"), "authorization_code");
	assert.equal(body.get("code_verifier"), "verifier-1");
	assert.equal(body.get("redirect_uri"), CFG.redirectUri);
	assert.equal(body.has("client_secret"), false);
	for (const [res, reason] of [
		[json({}, 400), "failed"],
		[json({}, 401), "failed"],
		[json({}, 502), "unavailable"],
		[json({}), "unavailable"],
	] as const)
		assert.deepEqual(await exchangeCode(CFG, "c", "v", reply(res)), {
			ok: false,
			reason,
		});
	const down = (async () => {
		throw new Error("réseau");
	}) as typeof fetch;
	assert.deepEqual(await exchangeCode(CFG, "c", "v", down), {
		ok: false,
		reason: "unavailable",
	});
});

test("sameOriginRequest refuse l'absence d'Origin et un autre hôte", () => {
	const make = (origin?: string) => {
		const headers = new Headers({ host: "site.test" });
		if (origin) headers.set("origin", origin);
		return new Request("https://site.test/x", { method: "POST", headers });
	};
	assert.equal(sameOriginRequest(make("https://site.test")), true);
	assert.equal(sameOriginRequest(make("https://evil.test")), false);
	assert.equal(sameOriginRequest(make()), false);
	assert.equal(sameOriginRequest(make("pas une url")), false);
});

test("sans configuration OIDC, les quatre routes répondent 404 no-store", async () => {
	await withEnv(null, async () => {
		for (const res of [
			await login(new NextRequest("https://site.test/api/auth/login")),
			await callback(callbackRequest("code=c&state=s")),
			await session(new NextRequest("https://site.test/api/auth/session")),
			await logout(sameOriginPost("https://site.test")),
		]) {
			assert.equal(res.status, 404);
			assert.equal(res.headers.get("cache-control"), "no-store");
		}
	});
});

test("login redirige vers Keycloak et garde le verifier dans un cookie signé HttpOnly Secure", async () => {
	await withEnv(ENV, async () => {
		const res = await login(
			new NextRequest("https://site.test/api/auth/login?locale=fr"),
		);
		assert.equal(res.status, 302);
		assert.equal(res.headers.get("cache-control"), "no-store");
		const target = new URL(res.headers.get("location") ?? "");
		assert.equal(target.origin, "https://sso.example.test");
		const raw = res.headers
			.getSetCookie()
			.find((c) => c.startsWith(`${OIDC_FLOW_COOKIE}=`));
		assert.match(raw ?? "", /HttpOnly/i);
		assert.match(raw ?? "", /Secure/i);
		assert.match(raw ?? "", /SameSite=lax/i);
		assert.match(raw ?? "", /Max-Age=600/i);
		assert.match(raw ?? "", /Path=\//);
		assert.doesNotMatch(raw ?? "", /Domain=/i);
		const flow = unseal(
			"flow",
			cookieOf(res, OIDC_FLOW_COOKIE) ?? "",
			CFG.secret,
		);
		assert.equal(flow?.locale, "fr");
		assert.equal(
			target.searchParams.get("code_challenge"),
			pkceChallenge(String(flow?.verifier)),
		);
		assert.equal(target.searchParams.get("state"), flow?.state);
		assert.equal(target.searchParams.get("nonce"), flow?.nonce);
	});
});

test("callback valide ouvre une session signée et efface le cookie de flux", async () => {
	const flow = flowOf();
	let body: URLSearchParams | undefined;
	const upstream = (async (_url, init) => {
		body = init?.body as URLSearchParams;
		return json({
			id_token: idToken(goodClaims()),
			access_token: "ne-pas-garder",
		});
	}) as typeof fetch;
	await withEnv(ENV, () =>
		withFetch(upstream, async () => {
			const res = await callback(
				callbackRequest(`code=abc&state=${flow.state}`, sealFlow(flow)),
			);
			assert.equal(res.status, 302);
			assert.equal(res.headers.get("location"), "https://site.test/account");
			assert.equal(body?.get("code_verifier"), flow.verifier);
			const raw = res.headers
				.getSetCookie()
				.find((c) => c.startsWith(`${SITE_SESSION_COOKIE}=`));
			assert.match(raw ?? "", /HttpOnly/i);
			assert.match(raw ?? "", /Secure/i);
			assert.match(raw ?? "", /Max-Age=3600/i);
			const sealed = unseal(
				"session",
				cookieOf(res, SITE_SESSION_COOKIE) ?? "",
				CFG.secret,
			);
			assert.deepEqual(
				{ sub: sealed?.sub, email: sealed?.email },
				{ sub: "user-1", email: "a@b.test" },
			);
			assert.equal(cookieOf(res, OIDC_FLOW_COOKIE), "");
			assert.equal(
				res.headers.getSetCookie().join().includes("ne-pas-garder"),
				false,
			);
		}),
	);
});

test("callback refuse sans ouvrir de session : flux absent, state faux, refus Keycloak, jeton invalide", async () => {
	const flow = flowOf();
	let calls = 0;
	const upstream = (reply: Response) =>
		(async () => {
			calls++;
			return reply;
		}) as typeof fetch;
	const good = json({ id_token: idToken(goodClaims()) });
	const cases: [string, string | undefined, Response, string][] = [
		["sans cookie de flux", undefined, good, "failed"],
		["cookie expiré", sealFlow(flow, -5), good, "failed"],
		[
			"cookie de session pris pour un flux",
			seal("session", { ...flow }, CFG.secret, 60),
			good,
			"failed",
		],
		["state faux", sealFlow(flow), good, "failed"],
		["refus Keycloak", sealFlow(flow), good, "denied"],
		["code rejoué", sealFlow(flow), json({}, 400), "failed"],
		["Keycloak en panne", sealFlow(flow), json({}, 502), "unavailable"],
		["nonce rejoué", sealFlow({ ...flow, nonce: "autre" }), good, "failed"],
		[
			"e-mail non vérifié",
			sealFlow(flow),
			json({ id_token: idToken(goodClaims({ email_verified: false })) }),
			"email_not_verified",
		],
	];
	const queries: Record<string, string> = {
		"state faux": "code=abc&state=autre",
		"refus Keycloak": `error=access_denied&state=${flow.state}`,
	};
	await withEnv(ENV, async () => {
		for (const [name, cookie, reply, error] of cases)
			await withFetch(upstream(reply), async () => {
				calls = 0;
				const res = await callback(
					callbackRequest(
						queries[name] ?? `code=abc&state=${flow.state}`,
						cookie,
					),
				);
				const target = new URL(res.headers.get("location") ?? "");
				assert.equal(target.pathname, "/account", name);
				assert.equal(target.searchParams.get("auth_error"), error, name);
				assert.equal(cookieOf(res, SITE_SESSION_COOKIE), null, name);
				if (
					[
						"sans cookie de flux",
						"cookie expiré",
						"state faux",
						"refus Keycloak",
					].includes(name)
				)
					assert.equal(calls, 0, `${name} : aucun appel à Keycloak`);
			});
	});
});

test("session lit uniquement un cookie de session valide, sans appeler Keycloak", async () => {
	let calls = 0;
	const upstream = (async () => {
		calls++;
		return json({});
	}) as typeof fetch;
	const request = (value?: string) =>
		new NextRequest("https://site.test/api/auth/session", {
			headers: value ? { cookie: `${SITE_SESSION_COOKIE}=${value}` } : {},
		});
	const valid = seal(
		"session",
		{ sub: "u", email: "a@b.test" },
		CFG.secret,
		60,
	);
	await withEnv(ENV, () =>
		withFetch(upstream, async () => {
			assert.deepEqual(await (await session(request(valid))).json(), {
				authenticated: true,
				email: "a@b.test",
			});
			for (const value of [
				undefined,
				`${valid}x`,
				seal("flow", { email: "a@b.test" }, CFG.secret, 60),
				seal("session", { email: "a@b.test" }, CFG.secret, -5),
			])
				assert.deepEqual(await (await session(request(value))).json(), {
					authenticated: false,
				});
			assert.equal(calls, 0);
		}),
	);
});

test("logout refuse l'inter-sites, efface le cookie et renvoie la fin de session Keycloak", async () => {
	await withEnv(ENV, async () => {
		assert.equal(
			(await logout(sameOriginPost("https://evil.test"))).status,
			403,
		);
		assert.equal((await logout(sameOriginPost(null))).status, 403);
		const res = await logout(sameOriginPost("https://site.test", "?locale=fr"));
		assert.equal(res.status, 200);
		assert.match(res.headers.get("set-cookie") ?? "", /Max-Age=0/i);
		const { logoutUrl } = (await res.json()) as { logoutUrl: string };
		const url = new URL(logoutUrl);
		assert.equal(
			`${url.origin}${url.pathname}`,
			"https://sso.example.test/realms/nabla/protocol/openid-connect/logout",
		);
		assert.equal(url.searchParams.get("client_id"), "nabla-site");
		assert.equal(
			url.searchParams.get("post_logout_redirect_uri"),
			"https://site.test/fr/account",
		);
	});
});
