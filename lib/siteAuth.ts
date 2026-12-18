import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

/**
 * Authentification du site via Keycloak (OIDC, code d'autorisation + PKCE S256).
 * Client public : aucun secret client. Le navigateur ne voit jamais de jeton :
 * Next.js échange le code côté serveur, ne garde que l'identité (sub, e-mail) et
 * la range dans un cookie HttpOnly `__Host-` signé (HMAC-SHA256). Sans
 * configuration complète, tout est désactivé (404) : aucune surface nouvelle.
 */
export const SITE_SESSION_COOKIE = "__Host-site-session";
export const OIDC_FLOW_COOKIE = "__Host-site-oidc";
export const SITE_SESSION_SECONDS = 3600;
export const OIDC_FLOW_SECONDS = 600;
const OIDC_CALLBACK_PATH = "/api/auth/callback";
const NO_STORE = { "Cache-Control": "no-store" } as const;

export type OidcConfig = {
	/** Émetteur Keycloak, ex. https://sso.example.test/realms/nabla (sans « / » final). */
	issuer: string;
	clientId: string;
	/** URL de retour exacte, enregistrée telle quelle dans le client Keycloak. */
	redirectUri: string;
	/** Clé HMAC des cookies de flux et de session (32 caractères minimum). */
	secret: string;
};

/** URL https (ou http://localhost en dev), sans identifiants, requête ni fragment. */
function secureUrl(raw: string | undefined): URL | null {
	if (!raw?.trim()) return null;
	try {
		const url = new URL(raw.trim());
		const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
		const secure =
			url.protocol === "https:" || (local && url.protocol === "http:");
		if (!secure || url.username || url.password || url.search || url.hash)
			return null;
		return url;
	} catch {
		return null;
	}
}

/** Configuration complète et valide, sinon null : la connexion reste désactivée. */
export function oidcConfig(
	env: Record<string, string | undefined> = process.env,
): OidcConfig | null {
	const issuer = secureUrl(env.SITE_OIDC_ISSUER);
	const redirect = secureUrl(env.SITE_OIDC_REDIRECT_URI);
	const clientId = env.SITE_OIDC_CLIENT_ID?.trim() ?? "";
	const secret = env.SITE_SESSION_SECRET ?? "";
	if (!issuer || !redirect || redirect.pathname !== OIDC_CALLBACK_PATH)
		return null;
	if (!/^[\w.-]{1,128}$/.test(clientId) || secret.length < 32) return null;
	return {
		issuer: `${issuer.origin}${issuer.pathname.replace(/\/+$/, "")}`,
		clientId,
		redirectUri: redirect.href,
		secret,
	};
}

type AuthLocale = "en" | "fr";
export type AuthError =
	| "failed"
	| "denied"
	| "unavailable"
	| "email_not_verified";

export const authLocale = (value: string | null): AuthLocale =>
	value === "fr" ? "fr" : "en";

/** Page de compte du site (hôte pris dans la configuration, jamais dans la requête). */
export function accountUrl(
	cfg: OidcConfig,
	locale: AuthLocale,
	error?: AuthError,
): URL {
	const url = new URL(
		locale === "fr" ? "/fr/account" : "/account",
		cfg.redirectUri,
	);
	if (error) url.searchParams.set("auth_error", error);
	return url;
}

export function authJson(body: unknown, status = 200): NextResponse {
	return NextResponse.json(body, { status, headers: NO_STORE });
}

/** Anti-CSRF : une écriture n'est acceptée que depuis le même hôte (cookie sans SameSite=None). */
export function sameOriginRequest(req: Request): boolean {
	const origin = req.headers.get("origin");
	const host = req.headers.get("host");
	if (!origin || !host) return false;
	try {
		return new URL(origin).host === host;
	} catch {
		return false;
	}
}

/** Lax (et non Strict) : le retour de Keycloak est une navigation inter-sites qui doit porter le cookie de flux. */
export function sessionCookieOptions(maxAge = SITE_SESSION_SECONDS) {
	return {
		httpOnly: true,
		secure: true,
		sameSite: "lax" as const,
		path: "/",
		maxAge,
	};
}

export function safeEqual(a: string, b: string): boolean {
	const x = Buffer.from(a);
	const y = Buffer.from(b);
	return x.length === y.length && timingSafeEqual(x, y);
}

const sign = (body: string, secret: string) =>
	createHmac("sha256", secret).update(body).digest("base64url");

type Sealed = "session" | "flow";

/** Charge utile signée (intégrité, pas confidentialité) ; `typ` empêche d'échanger session et flux. */
export function seal(
	typ: Sealed,
	payload: Record<string, unknown>,
	secret: string,
	ttlSeconds: number,
	now = Date.now(),
): string {
	const exp = Math.floor(now / 1000) + ttlSeconds;
	const body = Buffer.from(JSON.stringify({ ...payload, typ, exp })).toString(
		"base64url",
	);
	return `${body}.${sign(body, secret)}`;
}

/** Charge utile si signature, type et expiration sont valides ; sinon null. */
export function unseal(
	typ: Sealed,
	value: string | undefined,
	secret: string,
	now = Date.now(),
): Record<string, unknown> | null {
	if (!value || value.length > 4096) return null;
	const parts = value.split(".");
	if (parts.length !== 2) return null;
	const [body, signature] = parts;
	if (!safeEqual(signature, sign(body, secret))) return null;
	try {
		const payload = JSON.parse(
			Buffer.from(body, "base64url").toString("utf8"),
		) as Record<string, unknown> | null;
		const valid =
			payload?.typ === typ &&
			typeof payload.exp === "number" &&
			payload.exp * 1000 > now;
		return valid ? payload : null;
	} catch {
		return null;
	}
}
