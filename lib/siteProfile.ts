export type ProfileSession =
	| { kind: "loading" | "anonymous" | "expired" | "unavailable" | "disabled" }
	| { kind: "connected"; email: string };

export function parseProfileSession(
	status: number,
	data: unknown,
): ProfileSession {
	if (status === 404) return { kind: "disabled" };
	if (status === 401) return { kind: "expired" };
	if (status !== 200 || !data || typeof data !== "object")
		return { kind: "unavailable" };
	if ("authenticated" in data && data.authenticated === false)
		return { kind: "anonymous" };
	if (
		"authenticated" in data &&
		data.authenticated === true &&
		"email" in data &&
		typeof data.email === "string" &&
		data.email.trim()
	)
		return { kind: "connected", email: data.email };
	return { kind: "unavailable" };
}

export function parseProfileRole(
	data: unknown,
): "owner" | "service" | "public" {
	if (
		!data ||
		typeof data !== "object" ||
		!("trusted" in data) ||
		data.trusted !== true
	)
		return "public";
	if (!("mode" in data)) return "owner";
	return data.mode === "public-readonly" ? "service" : "public";
}
