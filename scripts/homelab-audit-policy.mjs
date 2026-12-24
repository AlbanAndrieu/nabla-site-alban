/** Security helpers for a real-network Playwright homelab audit. */
export function auditHeadersForUrl(
	requestUrl,
	expectedOrigin,
	jwt,
	existingHeaders = {},
) {
	const target = new URL(requestUrl);
	if (target.origin !== expectedOrigin || !jwt) return { ...existingHeaders };
	return { ...existingHeaders, "cf-access-jwt-assertion": jwt };
}
export function expectedAccessMode(body) {
	if (!body || typeof body !== "object" || body.trusted !== true)
		return "denied";
	return body.mode === "public-readonly" ? "service" : "owner";
}
export function auditStoredEntries(entries, storageName) {
	const findings = [];
	const allowed = /^nabla:homelab:(catalog-public-v2:4|health-public-v2:1)$/;
	const scoped = /homelab|(?:^|[:_-])(owner|truenas|diagnostic)(?:$|[:_-])/i;
	const secrets =
		/172\.17\.|10\.254\.|cf-access|x-diagnostics-key|(?:access|refresh)[_-]?token|private_inventory|internalHost|service_token|BEGIN (?:[A-Z]+ )*PRIVATE KEY/i;
	for (const [key, value] of entries) {
		if (scoped.test(key) && !allowed.test(key))
			findings.push(`${storageName}: unexpected operational key`);
		if (scoped.test(key) && secrets.test(value))
			findings.push(`${storageName}: private data pattern`);
	}
	return findings;
}

/** 429 is a transport/rate-limit block, never an identity decision. */
export function classifyAuditAccess(status, body) {
	if (status === 429) return { ok: false, reason: "rate_limited", mode: null };
	if (status !== 200)
		return {
			ok: false,
			reason: "http_" + (Number.isInteger(status) ? status : "unknown"),
			mode: null,
		};
	if (!body || typeof body !== "object" || typeof body.trusted !== "boolean")
		return { ok: false, reason: "invalid_access_payload", mode: null };
	return { ok: true, reason: "evaluated", mode: expectedAccessMode(body) };
}

/** Only vetted metadata: no cookies, authorization or arbitrary server headers. */
export function safeRateLimitMetadata(headers = {}) {
	const get = (name) =>
		typeof headers[name] === "string" ? headers[name] : "";
	const retry = get("retry-after");
	const vercelId = get("x-vercel-id");
	const ray = get("cf-ray");
	const data = {};
	if (/^\d{1,5}$/.test(retry) && Number(retry) <= 86400)
		data.retryAfterSeconds = Number(retry);
	if (/^[a-z0-9:.-]{3,100}$/i.test(vercelId)) data.vercelRequestId = vercelId;
	if (/^[a-f0-9-]{8,50}$/i.test(ray)) data.cloudflareRay = ray;
	// Vercel documents x-vercel-mitigated for its security checkpoint.
	// Do not echo other/raw header values: they could contain arbitrary data.
	const mitigated = get("x-vercel-mitigated");
	if (mitigated === "challenge") data.vercelMitigation = "challenge";
	else if (mitigated) data.vercelMitigation = "other";
	return data;
}

/** Project only the documented, privacy-safe access diagnostic DTO. */
export function safeAccessDiagnostic(value) {
	if (!value || typeof value !== "object") return null;
	const reasons = new Set([
		"runtime-unverified",
		"authorized-remote-identity",
		"trusted-cidrs-not-configured",
		"client-ip-unavailable",
		"client-ip-outside-trusted-cidrs",
		"identity-not-authorized",
		"authorized",
	]);
	const result = {};
	if (reasons.has(value.reason)) result.reason = value.reason;
	if (["ipv4", "ipv6", "unknown"].includes(value.sourceFamily))
		result.sourceFamily = value.sourceFamily;
	for (const key of [
		"trustedCidrsConfigured",
		"networkAllowed",
		"identityRequired",
	]) {
		if (typeof value[key] === "boolean") result[key] = value[key];
	}
	return Object.keys(result).length ? result : null;
}

export function classifyAuditDeployment(status, body, expectedSha) {
	const isFullSha = (value) =>
		typeof value === "string" &&
		value.length === 40 &&
		/^[a-f0-9]{40}$/i.test(value);
	if (!isFullSha(expectedSha))
		return { ok: false, reason: "invalid_expected_sha" };
	if (status !== 200)
		return { ok: false, reason: "deployment_http_error" };
	if (
		!body ||
		typeof body !== "object" ||
		Array.isArray(body) ||
		!isFullSha(body.gitSha)
	)
		return { ok: false, reason: "invalid_deployment_payload" };
	if (body.gitSha.toLowerCase() !== expectedSha.toLowerCase())
		return { ok: false, reason: "deployment_sha_mismatch" };
	return { ok: true, reason: "matched", gitSha: body.gitSha.toLowerCase() };
}
