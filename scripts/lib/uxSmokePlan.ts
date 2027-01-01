import type { RouteReview } from "./uxRouteInventory";

// A bounded first pass, not the Cartesian product of the reception matrix.
export const UX_SMOKE_PROFILES = [
	{ width: 320, theme: "light", system: "dark", textScale: 2 },
	{ width: 390, theme: "dark", system: "light", textScale: 1 },
	{ width: 768, theme: "auto", system: "dark", textScale: 1 },
	{ width: 1024, theme: "auto", system: "light", textScale: 1 },
	{ width: 1440, theme: "auto", system: "dark", textScale: 1 },
] as const;

export function uxSmokeCases(routes: readonly RouteReview[]) {
	return routes.flatMap((route) =>
		route.review === "public-shell"
			? route.variants.flatMap((variant) => {
					if (!variant.path) throw new Error("Missing public-shell path");
					const pathname = variant.path;
					if (!/^\/(?:[a-zA-Z0-9_~-]+(?:\/[a-zA-Z0-9_~-]+)*)?$/.test(pathname))
						throw new Error("Noncanonical public-shell path");
					return UX_SMOKE_PROFILES.map((profile) => ({
						locale: variant.locale,
						path: pathname,
						profile,
					}));
				})
			: [],
	);
}

export function uxAuditOrigin(port = "3000") {
	if (!/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535)
		throw new Error("UX_AUDIT_PORT must be an integer from 1 to 65535");
	return `http://127.0.0.1:${Number(port)}`;
}

// Browser allowlist for a synthetic local instance. Navigation never leaves the
// approved canonical path; no interactive/API traffic or external asset fetch.
export function isUxAuditRequestAllowed(
	origin: string,
	pathname: string,
	request: {
		url: string;
		method: string;
		navigation: boolean;
		resourceType: string;
	},
) {
	const url = new URL(request.url);
	if (url.origin !== origin || !["GET", "HEAD"].includes(request.method))
		return false;
	if (request.navigation) return url.pathname === pathname && !url.search;
	return (
		["script", "stylesheet", "font", "image", "media"].includes(
			request.resourceType,
		) && !/^\/(?:[a-z]{2}\/)?api(?:\/|$)/.test(url.pathname)
	);
}
