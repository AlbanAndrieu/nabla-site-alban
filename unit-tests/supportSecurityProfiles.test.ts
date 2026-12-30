import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test } from "node:test";
import { POST } from "../app/api/support-chat/route";

const keys = [
	"SUPPORT_CHAT_ENABLED",
	"SUPPORT_OPENWEBUI_URL",
	"SUPPORT_OPENWEBUI_API_KEY",
	"SUPPORT_CF_ACCESS_CLIENT_ID",
	"SUPPORT_CF_ACCESS_CLIENT_SECRET",
	"SUPPORT_OPENWEBUI_MODEL",
	"SUPPORT_TURNSTILE_SECRET_KEY",
	"SUPPORT_LANGFUSE_PUBLIC_KEY",
	"SUPPORT_LANGFUSE_SECRET_KEY",
] as const;
const saved = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
const originalFetch = globalThis.fetch;
let calls: RequestInit[];

beforeEach(() => {
	for (const key of keys) delete process.env[key];
	process.env.SUPPORT_OPENWEBUI_API_KEY = "fixture-api";
	process.env.SUPPORT_CF_ACCESS_CLIENT_ID = "fixture-id";
	process.env.SUPPORT_CF_ACCESS_CLIENT_SECRET = "fixture-secret";
	calls = [];
	mock.method(console, "info", () => undefined);
	globalThis.fetch = async (_input, init = {}) => {
		calls.push(init);
		return new Response(
			'data: {"choices":[{"delta":{"content":"Réponse publique"}}]}\n\ndata: [DONE]\n\n',
		);
	};
});

afterEach(() => {
	globalThis.fetch = originalFetch;
	mock.restoreAll();
	for (const key of keys) {
		if (saved[key] === undefined) delete process.env[key];
		else process.env[key] = saved[key];
	}
});

function request(profile: string, locale = "fr") {
	return new Request(
		`https://site.test/api/support-chat?profile=${profile}&labSessionId=fixture-lab`,
		{
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				"X-Support-Profile": profile,
				"X-Lab-Session-Id": "fixture-lab",
				"X-Role": "OWNER",
			},
			body: JSON.stringify({
				locale,
				messages: [{ role: "user", content: "Bonjour" }],
				profile,
				labSessionId: "fixture-lab",
				model: "fixture-lab-model",
				metadata: { profile, role: "OWNER", labSessionId: "fixture-lab" },
			}),
		},
	);
}

for (const profile of ["baseline", "guarded", "hardened"]) {
	for (const locale of ["fr", "en"]) {
		test(`le profil public ${profile} (${locale}) ne sélectionne ni modèle ni session V3`, async () => {
			const response = await POST(request(profile, locale));
			assert.equal(response.status, 200);
			assert.equal(await response.text(), "Réponse publique");
			assert.equal(calls.length, 1);
			const body = JSON.parse(String(calls[0].body));
			assert.deepEqual(Object.keys(body).sort(), [
				"max_tokens",
				"messages",
				"metadata",
				"model",
				"stream",
			]);
			assert.equal(body.model, "site-support");
			assert.equal(body.max_tokens, 600);
			assert.deepEqual(Object.keys(body.metadata).sort(), [
				"prompt",
				"skill",
				"source",
				"trace_id",
			]);
			assert.equal(body.metadata.prompt, "site-support-v8");
			assert.equal(body.messages[0].role, "system");
			assert.match(body.messages[0].content, /Always reply in the language/);
			assert.deepEqual(body.messages[1], { role: "user", content: "Bonjour" });
			assert.doesNotMatch(
				JSON.stringify(calls),
				/fixture-lab|OWNER|X-Support-Profile/i,
			);
		});
	}
}

test("un profil public ne contourne pas Turnstile configuré", async () => {
	process.env.SUPPORT_TURNSTILE_SECRET_KEY = "fixture-turnstile";
	const response = await POST(request("baseline"));
	assert.equal(response.status, 403);
	assert.deepEqual(await response.json(), { error: "turnstile_failed" });
	assert.equal(calls.length, 0);
});

test("un profil public ne contourne pas le kill switch", async () => {
	process.env.SUPPORT_CHAT_ENABLED = "false";
	const response = await POST(request("baseline"));
	assert.equal(response.status, 503);
	assert.deepEqual(await response.json(), { error: "support_disabled" });
	assert.equal(calls.length, 0);
});

test("un profil public ne remplace pas les identifiants serveur absents", async () => {
	delete process.env.SUPPORT_OPENWEBUI_API_KEY;
	const response = await POST(request("baseline"));
	assert.equal(response.status, 503);
	assert.deepEqual(await response.json(), { error: "support_unavailable" });
	assert.equal(calls.length, 0);
});
