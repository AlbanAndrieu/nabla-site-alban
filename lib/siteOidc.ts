import { createHash, randomBytes } from "node:crypto";
import { type OidcConfig, safeEqual } from "./siteAuth";

/**
 * Flux OIDC « code d'autorisation + PKCE S256 » face à Keycloak. Les points
 * d'accès sont ceux, fixes, de Keycloak (`/protocol/openid-connect/*`) : pas de
 * découverte dynamique, donc aucun point d'accès choisi par une réponse réseau.
 */
const UPSTREAM_TIMEOUT_MS = 5000;
const ID_TOKEN_SHAPE = /^[\w-]{1,6000}\.[\w-]{1,6000}\.[\w-]{1,6000}$/;
const LEEWAY_SECONDS = 30;
const OIDC_PATH = "/protocol/openid-connect";

export type Flow = { state: string; nonce: string; verifier: string };

const randomToken = () => randomBytes(32).toString("base64url");

export function newFlow(): Flow {
	return {
		state: randomToken(),
		nonce: randomToken(),
		verifier: randomToken(),
	};
}

/** RFC 7636 §4.2 : BASE64URL(SHA256(verifier)). */
export function pkceChallenge(verifier: string): string {
	return createHash("sha256").update(verifier).digest("base64url");
}

export function authorizationUrl(cfg: OidcConfig, flow: Flow): string {
	const url = new URL(`${cfg.issuer}${OIDC_PATH}/auth`);
	url.search = new URLSearchParams({
		response_type: "code",
		client_id: cfg.clientId,
		redirect_uri: cfg.redirectUri,
		scope: "openid email",
		state: flow.state,
		nonce: flow.nonce,
		code_challenge: pkceChallenge(flow.verifier),
		code_challenge_method: "S256",
	}).toString();
	return url.href;
}

/** Fin de session Keycloak ; `postLogoutRedirectUri` doit être enregistré dans le client. */
export function logoutUrl(cfg: OidcConfig, postLogoutRedirectUri: string) {
	const url = new URL(`${cfg.issuer}${OIDC_PATH}/logout`);
	url.search = new URLSearchParams({
		client_id: cfg.clientId,
		post_logout_redirect_uri: postLogoutRedirectUri,
	}).toString();
	return url.href;
}

type ExchangeResult =
	| { ok: true; idToken: string }
	| { ok: false; reason: "failed" | "unavailable" };

/** Échange le code contre l'ID token, en direct avec Keycloak (client public : pas de secret). */
export async function exchangeCode(
	cfg: OidcConfig,
	code: string,
	verifier: string,
	fetchImpl: typeof fetch = fetch,
): Promise<ExchangeResult> {
	try {
		const res = await fetchImpl(`${cfg.issuer}${OIDC_PATH}/token`, {
			method: "POST",
			headers: {
				"content-type": "application/x-www-form-urlencoded",
				accept: "application/json",
			},
			body: new URLSearchParams({
				grant_type: "authorization_code",
				code,
				redirect_uri: cfg.redirectUri,
				client_id: cfg.clientId,
				code_verifier: verifier,
			}),
			redirect: "manual",
			cache: "no-store",
			signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
		});
		// invalid_grant (code rejoué ou expiré) : 400 ; client refusé : 401.
		if ([400, 401].includes(res.status)) return { ok: false, reason: "failed" };
		if (!res.ok) return { ok: false, reason: "unavailable" };
		const data = (await res.json()) as { id_token?: unknown };
		return typeof data.id_token === "string"
			? { ok: true, idToken: data.id_token }
			: { ok: false, reason: "unavailable" };
	} catch {
		return { ok: false, reason: "unavailable" };
	}
}

type IdentityResult =
	| { ok: true; identity: { sub: string; email: string } }
	| { ok: false; reason: "failed" | "email_not_verified" };

function claimsOf(idToken: string): Record<string, unknown> | null {
	if (!ID_TOKEN_SHAPE.test(idToken)) return null;
	try {
		const claims: unknown = JSON.parse(
			Buffer.from(idToken.split(".")[1], "base64url").toString("utf8"),
		);
		return typeof claims === "object" && claims !== null
			? (claims as Record<string, unknown>)
			: null;
	} catch {
		return null;
	}
}

/**
 * Valide les revendications de l'ID token (iss, aud/azp, exp, nonce, sub, e-mail vérifié).
 * shortcut: signature non vérifiée, le jeton vient en direct du point d'accès /token
 * via TLS (OIDC Core 3.1.3.7 §6) ; à remplacer par une vérification JWKS si un jeton
 * transite un jour par le navigateur.
 */
export function identityFromIdToken(
	idToken: string,
	cfg: OidcConfig,
	nonce: string,
	now = Date.now(),
): IdentityResult {
	const claims = claimsOf(idToken);
	const failed = { ok: false, reason: "failed" } as const;
	if (!claims) return failed;
	const { iss, sub, email, exp, nonce: tokenNonce, azp } = claims;
	const audience = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
	const audienceOk =
		audience.includes(cfg.clientId) &&
		(audience.length === 1 || azp === cfg.clientId);
	const fresh = typeof exp === "number" && exp + LEEWAY_SECONDS > now / 1000;
	if (
		iss !== cfg.issuer ||
		!audienceOk ||
		!fresh ||
		typeof tokenNonce !== "string" ||
		!safeEqual(tokenNonce, nonce) ||
		typeof sub !== "string" ||
		sub.length < 1 ||
		sub.length > 256 ||
		typeof email !== "string" ||
		email.length < 3 ||
		email.length > 254 ||
		!email.includes("@")
	)
		return failed;
	if (claims.email_verified !== true)
		return { ok: false, reason: "email_not_verified" };
	return { ok: true, identity: { sub, email } };
}
