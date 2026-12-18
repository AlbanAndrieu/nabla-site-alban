import type { NextRequest } from "next/server";
import {
	authJson,
	oidcConfig,
	SITE_SESSION_COOKIE,
	unseal,
} from "@/lib/siteAuth";

export const runtime = "nodejs";

// Session = cookie signé par ce site : aucun appel à Keycloak, donc disponible même s'il est hors ligne.
export async function GET(req: NextRequest) {
	const cfg = oidcConfig();
	if (!cfg) return authJson({ error: "disabled" }, 404);
	const session = unseal(
		"session",
		req.cookies.get(SITE_SESSION_COOKIE)?.value,
		cfg.secret,
	);
	return authJson(
		typeof session?.email === "string"
			? { authenticated: true, email: session.email }
			: { authenticated: false },
	);
}
