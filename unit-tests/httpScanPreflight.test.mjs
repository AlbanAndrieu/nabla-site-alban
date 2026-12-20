import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { classifyPreflight } from "../scripts/security/http-scan-preflight.mjs";

const response = (status, headers = "") => `HTTP/2 ${status}\r\n${headers}\r\n`;
for (const [status, headers, mode, verdict] of [
	["200", "", "exact200", "OK"],
	["200", "X-Vercel-Mitigated: none\r\n", "exact200", "OK"],
	["204", "", "preview", "OK"],
	["204", "", "exact200", "HTTP_BLOCKED"],
	[
		"302",
		"Location: https://vercel.com/login?private=x\r\n",
		"preview",
		"AUTH_REJECTED",
	],
	["302", "Location: https://example.org/\r\n", "preview", "HTTP_BLOCKED"],
	["401", "WWW-Authenticate: Basic\r\n", "preview", "AUTH_REJECTED"],
	["403", "", "preview", "AUTH_REJECTED"],
	["402", "", "exact200", "QUOTA_BLOCKED"],
	["429", "", "preview", "WAF_BLOCKED"],
	["403", "x-vercel-mitigated: challenge\r\n", "preview", "WAF_BLOCKED"],
	[
		"200",
		"x-vercel-mitigated: none\r\nX-Vercel-Mitigated: challenge\r\n",
		"exact200",
		"WAF_BLOCKED",
	],
	["200", "retry-after: 60\r\n", "exact200", "WAF_BLOCKED"],
	["200", "www-authenticate: Basic\r\n", "exact200", "HTTP_BLOCKED"],
	["200", " x-vercel-mitigated: challenge\r\n", "exact200", "INVALID_HEADERS"],
	["200", "x-test: secret\x00\r\n", "exact200", "INVALID_HEADERS"],
]) {
	test(`${mode} ${status} ${verdict} ${headers.split(":")[0]}`, () => {
		assert.equal(
			classifyPreflight(status, response(status, headers), mode),
			verdict,
		);
	});
}

test("final response only, not a proxy CONNECT", () => {
	const proxy = "HTTP/1.1 200 Connection established\r\n\r\n";
	assert.equal(classifyPreflight("200", proxy + response("200")), "OK");
	assert.equal(
		classifyPreflight("200", proxy + response("429")),
		"INVALID_HEADERS",
	);
	assert.equal(classifyPreflight("200", proxy), "INVALID_HEADERS");
	assert.equal(classifyPreflight("200", "x".repeat(16_385)), "INVALID_INPUT");
});

test("CLI emits only constant verdicts, including on invalid files", () => {
	const dir = mkdtempSync(join(tmpdir(), "scan-preflight-"));
	try {
		const file = join(dir, "PRIVATE_PATH");
		writeFileSync(
			file,
			response("200", "x-vercel-mitigated: PRIVATE_SECRET\r\n"),
			{ mode: 0o600 },
		);
		const script = new URL(
			"../scripts/security/http-scan-preflight.mjs",
			import.meta.url,
		).pathname;
		for (const path of [file, `${file}.missing`]) {
			const run = spawnSync(
				process.execPath,
				[script, "200", path, "exact200"],
				{ encoding: "utf8" },
			);
			assert.equal(run.status, 1);
			assert.doesNotMatch(run.stdout + run.stderr, /PRIVATE|HTTP\/2/);
			assert.match(run.stdout, /^(WAF_BLOCKED|INVALID_INPUT)\n$/);
		}
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test("truncated, ambiguous and non-string responses fail closed", () => {
	assert.equal(classifyPreflight(200, response("200")), "INVALID_INPUT");
	assert.equal(classifyPreflight("200", "HTTP/2 200\r\n"), "INVALID_HEADERS");
	assert.equal(
		classifyPreflight("200", response("403") + response("200")),
		"INVALID_HEADERS",
	);
	assert.equal(
		classifyPreflight("200", response("103") + response("200")),
		"OK",
	);
	assert.equal(
		classifyPreflight(
			"302",
			response(
				"302",
				"Location: https://vercel.com/login\r\nLocation: https://example.invalid/\r\n",
			),
			"preview",
		),
		"INVALID_HEADERS",
	);
	assert.equal(
		classifyPreflight("402", response("402", "Retry-After: 120\r\n")),
		"QUOTA_BLOCKED",
	);
});

test("Cloudflare and Vercel access signals agree with the Compose policy", () => {
	for (const name of [
		"CF-Mitigated",
		"X-Vercel-Mitigated",
		"CF-Chl-Out",
		"X-Vercel-Challenge-Token",
	]) {
		assert.equal(
			classifyPreflight("200", response("200", `${name}: challenge\r\n`)),
			"WAF_BLOCKED",
		);
	}
	assert.equal(
		classifyPreflight("200", response("200", "cf-mitigated: none\r\n")),
		"OK",
	);
	assert.equal(
		classifyPreflight(
			"200",
			response("200", "cf-mitigated: none\r\nCF-Mitigated: none\r\n"),
		),
		"INVALID_HEADERS",
	);
	assert.equal(
		classifyPreflight(
			"403",
			response("403", "Proxy-Authenticate: Basic\r\n"),
			"preview",
		),
		"HTTP_BLOCKED",
	);
});

test("A1 : rejeter tous les contrôles C0 interdits et DEL sans désactiver ESLint", () => {
	for (const code of [...Array(32).keys(), 127]) {
		if (code === 9) continue;
		const char = String.fromCharCode(code);
		for (const raw of [
			response("200", `X-Test: avant${char}après\r\n`),
			`HTTP/2 200 avant${char}après\r\n\r\n`,
			response("103", `X-Test: avant${char}après\r\n`) + response("200"),
		]) {
			assert.equal(
				classifyPreflight("200", raw),
				"INVALID_HEADERS",
				`code=${code}`,
			);
		}
	}
	assert.equal(
		classifyPreflight("200", response("200", "X-Test: avant\taprès\r\n")),
		"OK",
	);
});
