import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { classifyNews, newsCategories, catalogCategories, securityTopics } from "../lib/securityTaxonomy";
import { rankArticles } from "../lib/cisoThreatFeed";
import { selectCtidDigest } from "../lib/ctidDigest";
import { categoryCounts, filterNews, type NewsFilters } from "../lib/ctidView";

test("catalog categories and security topics are bilingual and exhaustive", () => {
	for (const locale of ["fr", "en"]) {
		const messages = JSON.parse(readFileSync(new URL(`../messages/security/${locale}.json`, import.meta.url), "utf8"));
		assert.deepEqual(Object.keys(messages.ctidView.filters.categories).sort(), [...catalogCategories, ...securityTopics, "other"].sort());
	}
	assert.equal(catalogCategories.length, 12);
});

test("a vulnerability can have multiple catalog domains and transverse topics", () => {
	assert.deepEqual(classifyNews({ title: "PostgreSQL CVE-2026-1234 exploit" }), {
		domains: ["data", "security"], topics: ["vulnerability"],
	});
	const article = {title: "LiteLLM and Kubernetes supply-chain vulnerability"};
	assert.deepEqual(newsCategories(article), ["ai", "development", "infrastructure", "security", "vulnerability"]);
	assert.deepEqual(classifyNews({ title: "YubiKey post-quantum PKI" }), {
		domains: ["security"], topics: ["crypto"],
	});
});

test("all domains are reachable; unknown tags and misleading source labels do not invent impact", () => {
	for (const [title, domain] of [
		["Home Assistant release", "automation"], ["Sonoff update", "iot"],
		["Immich release", "media"], ["Dockhand release", "operations"],
		["FreshRSS release", "productivity"], ["Grafana release", "observability"],
		["APISIX release", "network"],
	]) assert.ok(newsCategories({title}).includes(domain as (typeof catalogCategories)[number]), title);
	assert.deepEqual(newsCategories({ title: "Research note", technologies: ["unknown-service"] }), ["other"]);
	assert.deepEqual(newsCategories({ title: "Research note", sourceCategory: "security" }), ["security"]);
	assert.ok(!newsCategories({ title: "PostgreSQL release", sourceCategory: "infrastructure" }).includes("infrastructure"));
	assert.ok(!newsCategories({ title: "Cisco Talos threat research" }).includes("infrastructure"));
});

test("known lowercase AI tags are classified without creating service evidence", () => {
	const [article] = rankArticles([{ title: "Research note", link: "https://example.com/note", source: "CERT", aiTechnologies: ["ai", "langfuse-web", "data"] }]);
	assert.deepEqual(classifyNews(article).domains, ["ai", "data"]);
});

test("both matching category filters retain the same article without duplication", () => {
	const digest = selectCtidDigest([{ title: "PostgreSQL CVE-2026-1234", link: "https://example.com/cve", source: "CERT" }]);
	const items = [...digest.homelab, ...digest.global, ...digest.other];
	const filters: NewsFilters = { query: "", category: "all", severity: "all", days: 0, sort: "risk" };
	for (const category of ["data", "security", "vulnerability"] as const) {
		assert.equal(filterNews(items, { ...filters, category }, Date.now()).length, 1);
	}
	assert.deepEqual(categoryCounts(items, { ...filters, category: "data" }, Date.now()), { data: 1, security: 1, vulnerability: 1 });
});
