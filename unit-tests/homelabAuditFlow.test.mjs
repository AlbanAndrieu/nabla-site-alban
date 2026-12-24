import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const source = readFileSync(
	new URL("../scripts/audit-homelab-access.mjs", import.meta.url),
	"utf8",
)
	// Le formateur coupe les appels longs : comparer sans la mise en page.
	.replace(/\s+/g, " ")
	.replace(/\( /g, "(")
	.replace(/,? \)/g, ")");

test("rate-limited access gate aborts before OWNER probes and page navigation", () => {
	const gate = source.indexOf("if (!gate.ok)");
	const stopped = source.indexOf(
		"throw new AuditPreflightBlocked(gate.reason)",
		gate,
	);
	const probes = source.indexOf("const privatePaths");
	assert.ok(gate >= 0 && stopped > gate && probes > stopped);
	assert.match(source, /process.exitCode = 4/);
	assert.match(source, /safeRateLimitMetadata\(decision.headers\)/);
});

test("audit does not spoof IP or share JWT with foreign domains", () => {
	assert.doesNotMatch(source, /extraHTTPHeaders|X-Forwarded-For|x-real-ip/);
	assert.match(
		source,
		/new URL\(route.request\(\).url\(\)\).origin !== origin.origin/,
	);
	assert.match(source, /maxRedirects: 0/);
});

test("audit pins deployment before access and rechecks after browser persistence", () => {
	const initial = source.indexOf('await checkDeployment("start")');
	const access = source.indexOf(
		'const decision = await request("/api/homelab-access?diagnose=1")',
	);
	const persistence = source.indexOf('audit("browser persistence (reload)"');
	const final = source.indexOf('await checkDeployment("end")');
	assert.ok(initial >= 0 && initial < access);
	assert.ok(final > persistence && persistence > access);
	assert.match(
		source,
		/classifyAuditDeployment\(response.status, response.body, expectedSha\)/,
	);
	assert.match(
		source,
		/if \(!receipt.ok\) throw new AuditPreflightBlocked\(receipt.reason\)/,
	);
	assert.match(source, /const response = await request\("\/api\/deployment"\)/);
	assert.match(source, /HOMELAB_AUDIT_SHA/);
});
