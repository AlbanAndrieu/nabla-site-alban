import type { NextRequest } from "next/server";
import {
	authJson,
	SITE_SESSION_COOKIE,
	siteAuthBaseUrl,
	upstreamMe,
} from "@/lib/siteAuth";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
	const base = siteAuthBaseUrl();
	if (!base) return authJson({ error: "disabled" }, 404);
	const token = req.cookies.get(SITE_SESSION_COOKIE)?.value;
	const me = token ? await upstreamMe(base, token) : null;
	return authJson(
		me ? { authenticated: true, email: me.email } : { authenticated: false },
	);
}
