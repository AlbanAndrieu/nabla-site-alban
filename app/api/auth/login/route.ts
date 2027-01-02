import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import {
	authJson,
	authLocale,
	OIDC_FLOW_COOKIE,
	OIDC_FLOW_SECONDS,
	oidcConfig,
	seal,
	sessionCookieOptions,
} from "@/lib/siteAuth";
import { authorizationUrl, newFlow } from "@/lib/siteOidc";

export const runtime = "nodejs";

// Départ du flux : state, nonce et verifier PKCE sont tirés ici et gardés dans un
// cookie signé ; seul le « challenge » part chez Keycloak.
export async function GET(req: NextRequest) {
	const cfg = oidcConfig();
	if (!cfg) return authJson({ error: "disabled" }, 404);
	const flow = newFlow();
	const locale = authLocale(req.nextUrl.searchParams.get("locale"));
	const requestedPage = req.nextUrl.searchParams.get("returnPage");
	const returnPage =
		requestedPage === "services" || requestedPage === "truenas"
			? requestedPage
			: null;
	const response = NextResponse.redirect(authorizationUrl(cfg, flow), 302);
	response.headers.set("Cache-Control", "no-store");
	response.cookies.set(
		OIDC_FLOW_COOKIE,
		seal(
			"flow",
			{ ...flow, locale, returnPage },
			cfg.secret,
			OIDC_FLOW_SECONDS,
		),
		sessionCookieOptions(OIDC_FLOW_SECONDS),
	);
	return response;
}
