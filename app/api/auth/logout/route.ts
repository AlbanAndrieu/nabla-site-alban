import type { NextRequest } from "next/server";
import {
	accountUrl,
	authJson,
	authLocale,
	oidcConfig,
	SITE_SESSION_COOKIE,
	sameOriginRequest,
	sessionCookieOptions,
} from "@/lib/siteAuth";
import { logoutUrl } from "@/lib/siteOidc";

export const runtime = "nodejs";

// On efface le cookie du site et on renvoie l'URL de fin de session Keycloak : sans elle,
// la session SSO survit et la connexion suivante serait silencieuse.
export async function POST(req: NextRequest) {
	const cfg = oidcConfig();
	if (!cfg) return authJson({ error: "disabled" }, 404);
	if (!sameOriginRequest(req)) return authJson({ error: "forbidden" }, 403);
	const locale = authLocale(req.nextUrl.searchParams.get("locale"));
	const response = authJson({
		authenticated: false,
		logoutUrl: logoutUrl(cfg, accountUrl(cfg, locale).href),
	});
	response.cookies.set(SITE_SESSION_COOKIE, "", sessionCookieOptions(0));
	return response;
}
