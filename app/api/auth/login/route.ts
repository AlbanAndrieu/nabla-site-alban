import type { NextRequest } from "next/server";
import {
	authJson,
	parseCredentials,
	readBoundedJson,
	SITE_SESSION_COOKIE,
	sameOriginRequest,
	sessionCookieOptions,
	siteAuthBaseUrl,
	upstreamLogin,
} from "@/lib/siteAuth";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
	const base = siteAuthBaseUrl();
	if (!base) return authJson({ error: "disabled" }, 404);
	if (!sameOriginRequest(req)) return authJson({ error: "forbidden" }, 403);
	const credentials = parseCredentials(await readBoundedJson(req));
	if (!credentials) return authJson({ error: "bad_request" }, 400);

	const result = await upstreamLogin(base, credentials);
	if (!result.ok)
		return authJson(
			{ error: result.reason },
			result.reason === "invalid" ? 401 : 503,
		);

	const response = authJson({ authenticated: true });
	response.cookies.set(
		SITE_SESSION_COOKIE,
		result.token,
		sessionCookieOptions(),
	);
	return response;
}
