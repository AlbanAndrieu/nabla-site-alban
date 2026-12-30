import assert from "node:assert/strict";
import test from "node:test";
import { selectCtidDigest } from "../lib/ctidDigest";
import { filterNews, type NewsFilters, recentSummary } from "../lib/ctidView";
import { newsCategories } from "../lib/securityTaxonomy";

const now = Date.parse("2026-11-28T12:00:00Z");
const filters: NewsFilters = {
	query: "",
	category: "all",
	severity: "all",
	days: 7,
	sort: "risk",
};

test("CTID sorts critical recent APIM and Entra ID before informational news", () => {
	const digest = selectCtidDigest([
		{
			title: "Microsoft Entra ID critical vulnerability",
			source: "Example",
			link: "https://example.com/entra",
			pubDate: "2026-11-27T12:00:00Z",
		},
		{
			title: "Azure API Management actively exploited",
			source: "Example",
			link: "https://example.com/apim",
			pubDate: "2026-11-28T10:00:00Z",
		},
		{
			title: "Kubernetes release",
			source: "Example",
			link: "https://example.com/k8s",
			pubDate: "2026-11-28T11:00:00Z",
		},
		{
			title: "Old critical vulnerability",
			source: "Example",
			link: "https://example.com/old",
			pubDate: "2026-10-01T00:00:00Z",
		},
		{
			title: "Undated critical vulnerability",
			source: "Example",
			link: "https://example.com/unknown",
		},
	]);
	const all = [...digest.homelab, ...digest.global, ...digest.other];
	const visible = filterNews(all, filters, now);
	assert.deepEqual(
		visible.map((item) => newsCategories(item)),
		[
			["infrastructure", "network", "security", "api", "vulnerability"],
			["security", "identity", "vulnerability"],
			["infrastructure"],
		],
	);
	assert.deepEqual(
		visible.slice(0, 2).map((item) => item.severity),
		["critical", "critical"],
	);
	assert.equal(
		filterNews(all, { ...filters, category: "identity" }, now).length,
		1,
	);
	assert.equal(filterNews(all, { ...filters, query: "apim" }, now).length, 1);
	assert.equal(filterNews(all, { ...filters, days: 0 }, now).length, 5);
	assert.equal(
		filterNews(all, { ...filters, sort: "date" }, now)[0].link,
		"https://example.com/k8s",
	);
});

test("24-hour counters and source filters count only the retrieved recent articles", () => {
	const digest = selectCtidDigest([
		{
			title: "APIM critical vulnerability",
			link: "https://example.com/api",
			source: "Microsoft",
			pubDate: "2026-11-28T10:00:00Z",
		},
		{
			title: "Entra ID CVE-2026-1234",
			link: "https://example.com/id",
			source: "CERT",
			pubDate: "2026-11-28T09:00:00Z",
		},
		{
			title: "Old critical vulnerability",
			link: "https://example.com/old",
			source: "CERT",
			pubDate: "2026-11-25T09:00:00Z",
		},
	]);
	const all = [...digest.homelab, ...digest.global, ...digest.other];
	assert.deepEqual(recentSummary(all, now), {
		total: 2,
		critical: 1,
		high: 1,
	});
	assert.equal(
		filterNews(all, { ...filters, source: "Microsoft" }, now).length,
		1,
	);
});

test("CTID splits news into vulnerability, incident and watch like the Slack digest", async () => {
	const { newsType } = await import("../lib/newsType");
	const { typeCounts } = await import("../lib/ctidView");
	assert.equal(
		newsType({ title: "Ransomware gang exploits CVE-2026-12345" }),
		"vulnerability",
	);
	assert.equal(
		newsType({
			title: "Multiples vulnérabilités",
			link: "https://cert.cyber.gouv.fr/avis/CERTFR-2026-AVI-0001/",
		}),
		"vulnerability",
	);
	assert.equal(
		newsType({ title: "Retailer confirms data breach after cyberattack" }),
		"incident",
	);
	assert.equal(newsType({ title: "Kubernetes v1.36 release" }), "watch");
	const digest = selectCtidDigest([
		{
			title: "CVE-2026-10001 in Grafana",
			source: "A",
			link: "https://example.com/a",
			pubDate: "2026-11-28T10:00:00Z",
		},
		{
			title: "Hospital hit by ransomware attack",
			source: "B",
			link: "https://example.com/b",
			pubDate: "2026-11-28T10:00:00Z",
		},
		{
			title: "Zero trust guidance",
			source: "C",
			link: "https://example.com/c",
			pubDate: "2026-11-28T10:00:00Z",
		},
	]);
	const all = [...digest.homelab, ...digest.global, ...digest.other];
	assert.deepEqual(typeCounts(all, filters, now), {
		vulnerability: 1,
		incident: 1,
		watch: 1,
	});
	assert.deepEqual(
		filterNews(all, { ...filters, type: "incident" }, now).map(
			(item) => item.source,
		),
		["B"],
	);
});
