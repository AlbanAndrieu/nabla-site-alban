import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
	buildPublicTools,
	projectCatalog,
	projectHomelabStatus,
	searchGlossary,
} from "../lib/webmcp/publicTools";
import frSecurity from "../messages/security/fr.json";

const revision = `sha256:${"a".repeat(64)}`;

describe("WebMCP public tools", () => {
	it("searches the localized glossary and links the term anchor", () => {
		const [rto] = searchGlossary(frSecurity, "fr", "rto");
		assert.equal(rto?.acronym, "RTO");
		assert.match(rto?.url ?? "", /^\/fr\/security\/lexique#term-rto$/);
		assert.deepEqual(searchGlossary(frSecurity, "fr", "  "), []);
	});

	it("keeps only entityRef and state from the public health projection", () => {
		const status = projectHomelabStatus(
			{
				schemaVersion: 2,
				model: "backstage-health",
				catalogRevision: revision,
				boardState: "fresh",
				services: [
					{ entityRef: "component:default/a", state: "ok" },
					{
						entityRef: "component:default/b",
						state: "unknown",
						reason: "no_evidence",
					},
				],
				observations: [
					{
						entityRef: "component:default/a",
						state: "ok",
						source: "truenas-relay",
						freshness: "fresh",
						ageSeconds: 12,
					},
				],
			},
			"unknown",
		);
		assert.deepEqual(status, {
			available: true,
			boardState: "fresh",
			services: [{ entityRef: "component:default/b", state: "unknown" }],
		});
		// A gated 404 (null body) is reported as unavailable, never as DOWN.
		assert.deepEqual(projectHomelabStatus(null), { available: false });
	});

	it("drops source paths and labels from the catalog projection", () => {
		const result = projectCatalog({
			schemaVersion: 2,
			model: "backstage",
			catalogRevision: revision,
			entities: [
				{
					apiVersion: "backstage.io/v1alpha1",
					kind: "Component",
					entityRef: "component:default/cartography",
					sourcePath: "apps/cartography/catalog-info.yaml",
					metadata: { name: "cartography", title: "Cartography" },
					spec: { type: "job", lifecycle: "production" },
				},
			],
		});
		assert.equal(result.available, true);
		assert.equal(result.services.length, 1);
		assert.equal(JSON.stringify(result).includes("sourcePath"), false);
		assert.equal(JSON.stringify(result).includes("catalog-info"), false);
	});

	it("reads only anonymous public routes", async () => {
		const paths: string[] = [];
		const tools = buildPublicTools("en", async (path) => {
			paths.push(path);
			return null;
		});
		for (const tool of tools) await tool.execute({});
		assert.deepEqual(paths.sort(), [
			"/api/ciso/threat-feed?view=ctid",
			"/api/homelab-catalog-v2",
			"/api/homelab-health-v2",
			"/ciso-rss-feeds.json",
		]);
		assert.ok(
			tools.every((tool) => /^[a-z_]{1,128}$/.test(tool.name)),
			"tool names follow the WebMCP name grammar",
		);
	});
});
