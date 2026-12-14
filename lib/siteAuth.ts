import { NextResponse } from "next/server";

/**
 * Authentification du site via FastAPI Sample (fastapi-users, JWT Bearer).
 * Le navigateur ne voit jamais le jeton : Next.js l'échange côté serveur et le
 * range dans un cookie HttpOnly `__Host-`. Sans SITE_AUTH_API_URL, tout est
 * désactivé (404) : aucune surface nouvelle tant que la configuration manque.
 */
export const SITE_SESSION_COOKIE = "__Host-site-session";
// Aligné sur JWTStrategy(lifetime_seconds=3600) côté FastAPI.
export const SITE_SESSION_SECONDS = 3600;
const UPSTREAM_TIMEOUT_MS = 5000;
const MAX_BODY_BYTES = 2048;
const JWT_SHAPE = /^[\w-]{1,2048}\.[\w-]{1,2048}\.[\w-]{1,2048}$/;
const NO_STORE = { "Cache-Control": "no-store" } as const;

/** URL de base de l'API ; absente ou non https (hors localhost) => désactivé. */
export function siteAuthBaseUrl(
	env: Record<string, string | undefined> = process.env,
): string | null {
	const raw = env.SITE_AUTH_API_URL?.trim();
	if (!raw) return null;
	try {
		const url = new URL(raw);
		const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
		const secure =
			url.protocol === "https:" || (local && url.protocol === "http:");
		if (!secure || url.username || url.password || url.search || url.hash)
			return null;
		return `${url.origin}${url.pathname.replace(/\/+$/, "")}`;
	} catch {
		return null;
	}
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

export function sessionCookieOptions(maxAge = SITE_SESSION_SECONDS) {
	return {
		httpOnly: true,
		secure: true,
		sameSite: "lax" as const,
		path: "/",
		maxAge,
	};
}

export type Credentials = { email: string; password: string };

export function parseCredentials(body: unknown): Credentials | null {
	if (typeof body !== "object" || body === null) return null;
	const { email, password } = body as Record<string, unknown>;
	if (typeof email !== "string" || typeof password !== "string") return null;
	const trimmed = email.trim();
	if (trimmed.length < 3 || trimmed.length > 254 || !trimmed.includes("@"))
		return null;
	if (password.length < 1 || password.length > 256) return null;
	return { email: trimmed, password };
}

/** Lit le corps JSON avec une borne de taille ; null si trop gros ou invalide. */
export async function readBoundedJson(req: Request): Promise<unknown | null> {
	const declared = Number(req.headers.get("content-length") ?? "0");
	if (declared > MAX_BODY_BYTES) return null;
	const text = await req.text().catch(() => "");
	if (text.length === 0 || text.length > MAX_BODY_BYTES) return null;
	try {
		return JSON.parse(text);
	} catch {
		return null;
	}
}

export type LoginResult =
	| { ok: true; token: string }
	| { ok: false; reason: "invalid" | "unavailable" };

export async function upstreamLogin(
	base: string,
	{ email, password }: Credentials,
	fetchImpl: typeof fetch = fetch,
): Promise<LoginResult> {
	try {
		const res = await fetchImpl(`${base}/auth/jwt/login`, {
			method: "POST",
			headers: {
				"content-type": "application/x-www-form-urlencoded",
				accept: "application/json",
			},
			body: new URLSearchParams({ username: email, password }),
			redirect: "manual",
			cache: "no-store",
			signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
		});
		// fastapi-users répond 400 LOGIN_BAD_CREDENTIALS ; 401/422 couverts par prudence.
		if ([400, 401, 422].includes(res.status))
			return { ok: false, reason: "invalid" };
		if (!res.ok) return { ok: false, reason: "unavailable" };
		const data = (await res.json()) as {
			access_token?: unknown;
			token_type?: unknown;
		};
		const token = data.access_token;
		if (
			typeof token !== "string" ||
			!JWT_SHAPE.test(token) ||
			String(data.token_type).toLowerCase() !== "bearer"
		)
			return { ok: false, reason: "unavailable" };
		return { ok: true, token };
	} catch {
		return { ok: false, reason: "unavailable" };
	}
}

/** Profil minimal du porteur du jeton, ou null (jeton refusé, expiré ou API indisponible). */
export async function upstreamMe(
	base: string,
	token: string,
	fetchImpl: typeof fetch = fetch,
): Promise<{ email: string } | null> {
	if (!JWT_SHAPE.test(token)) return null;
	try {
		const res = await fetchImpl(`${base}/users/me`, {
			headers: { authorization: `Bearer ${token}`, accept: "application/json" },
			redirect: "manual",
			cache: "no-store",
			signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
		});
		if (!res.ok) return null;
		const data = (await res.json()) as { email?: unknown };
		return typeof data.email === "string" ? { email: data.email } : null;
	} catch {
		return null;
	}
}
