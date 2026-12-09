import assert from "node:assert/strict";
import test from "node:test";
import { GET as getRss } from "../app/security-feed.xml/route";
import { fetchFreshRssPublicSelection } from "../lib/server/freshRssPublic";

test("CTID includes authorized project news, CISO and RSS retain only security signals", async () => {
	const restore = { ...process.env };
	const oldFetch = globalThis.fetch;
	try {
		process.env.FRESHRSS_PUBLICATION_ENABLED = "true";
		process.env.FRESHRSS_GREADER_AUTH = "dummy-fixture";
		delete process.env.FRESHRSS_AI_SELECTION_ENABLED;
		globalThis.fetch = async (input) => {
			if (String(input).includes("/subscription/list")) {
				return Response.json({
					subscriptions: [
						{
							id: "feed/project",
							url: "https://github.com/BerriAI/litellm/releases.atom",
						},
						{ id: "feed/news", url: "https://cert.cyber.gouv.fr/feed/" },
						{ id: "feed/private", url: "https://private.example.com/" },
					],
				});
			}
			const entry = (title: string, streamId: string, slug: string) => ({
				title,
				origin: { title: "Untrusted title", streamId },
				canonical: [{ href: "https://example.com/" + slug }],
				published: 1_800_000_000,
			});
			return Response.json({
				items: [
					entry("Version 2.0", "feed/project", "normal"),
					entry(
						"Version 2.1: security fix CVE-2026-1234",
						"feed/project",
						"fix",
					),
					entry("Security research", "feed/news", "news"),
					entry("Secret vulnerability", "feed/private", "private"),
				],
			});
		};
		const ctid = await fetchFreshRssPublicSelection("all");
		assert.equal(ctid?.items.length, 3);
		const project = ctid?.items.find((item) => item.title === "Version 2.0");
		assert.equal(project?.sourceKind, "project");
		assert.equal(project?.sourceCategory, "ai");
		assert.equal(project?.source, "LiteLLM — releases");
		const curated = await fetchFreshRssPublicSelection();
		assert.equal(curated?.items.length, 2);
		assert.ok(!curated?.items.some((item) => item.title === "Version 2.0"));
		const rss = await getRss();
		assert.equal(rss.status, 200);
		const xml = await rss.text();
		assert.match(
			xml,
			/<category domain="nabla:source-kind">project<\/category>/,
		);
		assert.match(xml, /<category domain="nabla:catalog">ai<\/category>/);
		assert.match(xml, /CVE-2026-1234/);
		assert.doesNotMatch(xml, /Version 2\.0|Secret vulnerability|dummy-fixture/);
	} finally {
		globalThis.fetch = oldFetch;
		for (const key of [
			"FRESHRSS_PUBLICATION_ENABLED",
			"FRESHRSS_GREADER_AUTH",
			"FRESHRSS_AI_SELECTION_ENABLED",
		]) {
			if (restore[key] === undefined) delete process.env[key];
			else process.env[key] = restore[key];
		}
	}
});
