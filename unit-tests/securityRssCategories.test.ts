import assert from "node:assert/strict";
import test from "node:test";
import { GET } from "../app/security-feed.xml/route";
import { classifyNews } from "../lib/securityTaxonomy";

test("RSS emits the same stable catalog domains and security topics as CTID", async () => {
	const before = { ...process.env };
	const oldFetch = globalThis.fetch;
	try {
		process.env.FRESHRSS_PUBLICATION_ENABLED = "true";
		process.env.FRESHRSS_GREADER_AUTH = "dummy-fixture-value";
		delete process.env.FRESHRSS_AI_SELECTION_ENABLED;
		globalThis.fetch = async (input) => {
			if (String(input).includes("/subscription/list"))
				return Response.json({
					subscriptions: [
						{ id: "feed/public", url: "https://cert.cyber.gouv.fr/feed/" },
					],
				});
			return Response.json({
				items: [
					{
						title: "PostgreSQL & Kubernetes CVE-2026-1234",
						canonical: [{ href: "https://example.com/public" }],
						origin: { title: "CERT", streamId: "feed/public" },
						published: 1_800_000_000,
					},
				],
			});
		};
		const response = await GET();
		assert.equal(response.status, 200);
		const xml = await response.text();
		assert.match(xml, /PostgreSQL &amp; Kubernetes/);
		assert.deepEqual(
			[
				...xml.matchAll(
					/<category domain="nabla:catalog">([^<]+)<\/category>/g,
				),
			].map((m) => m[1]),
			classifyNews({ title: "PostgreSQL & Kubernetes CVE-2026-1234" }).domains,
		);
		assert.deepEqual(
			[
				...xml.matchAll(
					/<category domain="nabla:security-topic">([^<]+)<\/category>/g,
				),
			].map((m) => m[1]),
			["vulnerability"],
		);
		assert.ok(!xml.includes("dummy-fixture-value"));
	} finally {
		globalThis.fetch = oldFetch;
		for (const key of [
			"FRESHRSS_PUBLICATION_ENABLED",
			"FRESHRSS_GREADER_AUTH",
			"FRESHRSS_AI_SELECTION_ENABLED",
		]) {
			if (before[key] === undefined) delete process.env[key];
			else process.env[key] = before[key];
		}
	}
});
