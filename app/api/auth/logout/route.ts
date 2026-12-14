import type { NextRequest } from "next/server";
import {
	authJson,
	SITE_SESSION_COOKIE,
	sameOriginRequest,
	sessionCookieOptions,
	siteAuthBaseUrl,
} from "@/lib/siteAuth";

export const runtime = "nodejs";

// JWT sans état côté FastAPI : on efface le cookie, le jeton expire seul (1 h).
export async function POST(req: NextRequest) {
	if (!siteAuthBaseUrl()) return authJson({ error: "disabled" }, 404);
	if (!sameOriginRequest(req)) return authJson({ error: "forbidden" }, 403);
	const response = authJson({ authenticated: false });
	response.cookies.set(SITE_SESSION_COOKIE, "", sessionCookieOptions(0));
	return response;
}
