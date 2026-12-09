import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { rankArticles } from "../lib/cisoThreatFeed";
import { selectCtidDigest } from "../lib/ctidDigest";
import { categoryCounts, filterNews, type NewsFilters } from "../lib/ctidView";
import {
	catalogCategories,
	classifyNews,
	isSecurityNews,
	newsCategories,
	securityTopics,
} from "../lib/securityTaxonomy";

test("catalog categories and security topics are bilingual and exhaustive", () => {
	for (const locale of ["fr", "en"]) {
		const messages = JSON.parse(
			readFileSync(
				new URL(`../messages/security/${locale}.json`, import.meta.url),
				"utf8",
			),
		);
		assert.deepEqual(
			Object.keys(messages.ctidView.filters.categories).sort(),
			[...catalogCategories, ...securityTopics, "other"].sort(),
		);
	}
	assert.equal(catalogCategories.length, 12);
});

test("a vulnerability can have multiple catalog domains and transverse topics", () => {
	assert.deepEqual(
		classifyNews({ title: "PostgreSQL CVE-2026-1234 exploit" }),
		{
			domains: ["data", "security"],
			topics: ["vulnerability"],
		},
	);
	const article = {
		title: "LiteLLM and Kubernetes supply-chain vulnerability",
	};
	assert.deepEqual(newsCategories(article), [
		"ai",
		"development",
		"infrastructure",
		"security",
		"vulnerability",
	]);
	assert.deepEqual(classifyNews({ title: "YubiKey post-quantum PKI" }), {
		domains: ["security"],
		topics: ["crypto"],
	});
});

test("all domains are reachable; unknown tags and misleading source labels do not invent impact", () => {
	for (const [title, domain] of [
		["Home Assistant release", "automation"],
		["Sonoff update", "iot"],
		["Immich release", "media"],
		["Dockhand release", "operations"],
		["FreshRSS release", "productivity"],
		["Grafana release", "observability"],
		["APISIX release", "network"],
	])
		assert.ok(
			newsCategories({ title }).includes(
				domain as (typeof catalogCategories)[number],
			),
			title,
		);
	assert.deepEqual(
		newsCategories({
			title: "Research note",
			technologies: ["unknown-service"],
		}),
		["other"],
	);
	assert.deepEqual(
		newsCategories({ title: "Research note", sourceCategory: "security" }),
		["security"],
	);
	assert.ok(
		!newsCategories({
			title: "PostgreSQL release",
			sourceCategory: "infrastructure",
		}).includes("infrastructure"),
	);
	assert.ok(
		!newsCategories({ title: "Cisco Talos threat research" }).includes(
			"infrastructure",
		),
	);
});

test("known lowercase AI tags are classified without creating service evidence", () => {
	const [article] = rankArticles([
		{
			title: "Research note",
			link: "https://example.com/note",
			source: "CERT",
			aiTechnologies: ["ai", "langfuse-web", "data"],
		},
	]);
	assert.deepEqual(classifyNews(article).domains, ["ai", "data"]);
});

test("both matching category filters retain the same article without duplication", () => {
	const digest = selectCtidDigest([
		{
			title: "PostgreSQL CVE-2026-1234",
			link: "https://example.com/cve",
			source: "CERT",
		},
	]);
	const items = [...digest.homelab, ...digest.global, ...digest.other];
	const filters: NewsFilters = {
		query: "",
		category: "all",
		severity: "all",
		days: 0,
		sort: "risk",
	};
	for (const category of ["data", "security", "vulnerability"] as const) {
		assert.equal(
			filterNews(items, { ...filters, category }, Date.now()).length,
			1,
		);
	}
	assert.deepEqual(
		categoryCounts(items, { ...filters, category: "data" }, Date.now()),
		{ data: 1, security: 1, vulnerability: 1 },
	);
});

test("project context preserves the declared catalog domain, never service-impact evidence", () => {
	const note = {
		title: "Version 2.3.4",
		summary: "Security fix for a vulnerability",
		sourceKind: "project",
		sourceCategory: "ai",
	} as const;
	assert.deepEqual(classifyNews(note), {
		domains: ["ai", "security"],
		topics: ["vulnerability"],
	});
	assert.equal(isSecurityNews(note), true);
	const ordinary = {
		title: "Version 2.3.5",
		sourceKind: "project",
		sourceCategory: "ai",
		technologies: ["security"],
	} as const;
	assert.equal(
		isSecurityNews({ ...ordinary, technologies: [...ordinary.technologies] }),
		false,
	);
	assert.deepEqual(
		newsCategories({
			title: ordinary.title,
			sourceKind: "project",
			sourceCategory: "ai",
		}),
		["ai"],
	);
	assert.equal(
		isSecurityNews({ title: "Research note", sourceCategory: "security" }),
		true,
	);
});

test("source kind filter separates project announcements and existing security news", () => {
	const digest = selectCtidDigest([
		{
			title: "Version 2.3.4",
			link: "https://example.com/version",
			source: "LiteLLM",
			sourceKind: "project",
			sourceCategory: "ai",
		},
		{
			title: "Security research",
			link: "https://example.com/research",
			source: "CERT",
		},
	]);
	const items = [...digest.homelab, ...digest.global, ...digest.other];
	const filters: NewsFilters = {
		query: "",
		category: "all",
		severity: "all",
		days: 0,
		sort: "risk",
	};
	assert.equal(
		filterNews(items, { ...filters, sourceKind: "project" }, 0).length,
		1,
	);
	assert.equal(
		filterNews(items, { ...filters, sourceKind: "security" }, 0).length,
		1,
	);
	assert.deepEqual(
		categoryCounts(items, { ...filters, sourceKind: "project" }, 0),
		{ ai: 1 },
	);
	assert.deepEqual(
		items.find((item) => item.sourceKind === "project")?.serviceIds,
		[],
	);
});
