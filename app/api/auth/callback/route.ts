import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
	type AuthError,
	accountUrl,
	authJson,
	authLocale,
	OIDC_FLOW_COOKIE,
	oidcConfig,
	SITE_SESSION_COOKIE,
	SITE_SESSION_SECONDS,
	safeEqual,
	seal,
	sessionCookieOptions,
	unseal,
} from "@/lib/siteAuth";
import { exchangeCode, identityFromIdToken } from "@/lib/siteOidc";

export const runtime = "nodejs";

const text = (value: unknown) => (typeof value === "string" ? value : "");

// Retour de Keycloak : on ne crée une session que si state, code PKCE et ID token concordent.
export async function GET(req: NextRequest) {
	const cfg = oidcConfig();
	if (!cfg) return authJson({ error: "disabled" }, 404);

	const flow = unseal(
		"flow",
		req.cookies.get(OIDC_FLOW_COOKIE)?.value,
		cfg.secret,
	);
	const locale = authLocale(text(flow?.locale));

	// Le cookie de flux est à usage unique : effacé quelle que soit l'issue.
	const done = (error?: AuthError, sessionValue?: string) => {
		const target =
			!error &&
			sessionValue &&
			(flow?.returnPage === "services" || flow?.returnPage === "truenas")
				? new URL(
						`${locale === "fr" ? "/fr" : ""}/${flow.returnPage}`,
						cfg.redirectUri,
					)
				: accountUrl(cfg, locale, error);
		const response = NextResponse.redirect(target, 302);
		response.headers.set("Cache-Control", "no-store");
		response.cookies.set(OIDC_FLOW_COOKIE, "", sessionCookieOptions(0));
		if (sessionValue)
			response.cookies.set(
				SITE_SESSION_COOKIE,
				sessionValue,
				sessionCookieOptions(),
			);
		return response;
	};

	const params = req.nextUrl.searchParams;
	if (!flow || !safeEqual(params.get("state") ?? "", text(flow.state)))
		return done("failed");
	// Refus ou annulation côté Keycloak : la valeur de `error` n'est ni reprise ni affichée.
	if (params.has("error")) return done("denied");
	const code = params.get("code") ?? "";
	if (code.length < 1 || code.length > 2048) return done("failed");

	const exchanged = await exchangeCode(cfg, code, text(flow.verifier));
	if (!exchanged.ok) return done(exchanged.reason);
	const result = identityFromIdToken(exchanged.idToken, cfg, text(flow.nonce));
	if (!result.ok) return done(result.reason);

	return done(
		undefined,
		seal(
			"session",
			{ ...result.identity, issuer: cfg.issuer, clientId: cfg.clientId },
			cfg.secret,
			SITE_SESSION_SECONDS,
		),
	);
}
