import type { CtidItem, PrioritySignal } from "./ctidDigest";
import { type NewsType, newsType, newsTypes } from "./newsType";

import {
	type NewsCategory,
	newsCategories,
	type SourceKind,
} from "./securityTaxonomy";

const severityRank: Record<PrioritySignal, number> = {
	critical: 4,
	high: 3,
	medium: 2,
	informational: 1,
};

export type NewsFilters = {
	query: string;
	source?: string;
	sourceKind?: SourceKind | "all";
	category: NewsCategory | "all";
	type?: NewsType | "all";
	severity: PrioritySignal | "all";
	days: number;
	sort: "risk" | "date";
};

export function filterNews(
	items: CtidItem[],
	filters: NewsFilters,
	now: number,
) {
	const published = (item: CtidItem) => Date.parse(item.pubDate ?? "") || 0;
	const cutoff = now - filters.days * 86_400_000;
	const query = filters.query.trim().toLowerCase();
	return items
		.filter((item) => {
			const time = published(item);
			if (filters.days && (!time || time < cutoff || time > now)) return false;
			if (filters.source && item.source !== filters.source) return false;
			if (
				filters.sourceKind &&
				filters.sourceKind !== "all" &&
				(item.sourceKind ?? "security") !== filters.sourceKind
			)
				return false;
			if (
				filters.category !== "all" &&
				!newsCategories(item).includes(filters.category)
			)
				return false;
			if (filters.severity !== "all" && item.severity !== filters.severity)
				return false;
			if (
				filters.type &&
				filters.type !== "all" &&
				newsType(item) !== filters.type
			)
				return false;
			const aliases = item.technologies.flatMap((name) => {
				if (name === "Azure API Management") return ["APIM"];
				if (name === "Microsoft Entra ID")
					return ["Azure AD", "Azure Active Directory"];
				return [];
			});
			return [
				item.title,
				item.summary,
				item.source,
				...item.technologies,
				...aliases,
			]
				.join(" ")
				.toLowerCase()
				.includes(query);
		})
		.sort(
			(a, b) =>
				(filters.sort === "risk"
					? severityRank[b.severity] - severityRank[a.severity]
					: 0) ||
				published(b) - published(a) ||
				b.priority - a.priority,
		);
}

/** Counts are restricted to the actual retrieved batch, not the entire web. */
export function recentSummary(items: CtidItem[], now: number) {
	const recent = filterNews(
		items,
		{
			query: "",
			category: "all",
			severity: "all",
			days: 1,
			sort: "risk",
		},
		now,
	);
	return {
		total: recent.length,
		critical: recent.filter((item) => item.severity === "critical").length,
		high: recent.filter((item) => item.severity === "high").length,
	};
}

/** Count each article once per category in the current query, period and source. */
export function categoryCounts(
	items: CtidItem[],
	filters: NewsFilters,
	now: number,
) {
	const counts: Partial<Record<NewsCategory, number>> = {};
	for (const item of filterNews(items, { ...filters, category: "all" }, now)) {
		for (const category of newsCategories(item))
			counts[category] = (counts[category] ?? 0) + 1;
	}
	return counts;
}

/** Count each article once by type, keeping every other active filter. */
export function typeCounts(
	items: CtidItem[],
	filters: NewsFilters,
	now: number,
) {
	const counts = Object.fromEntries(
		newsTypes.map((type) => [type, 0]),
	) as Record<NewsType, number>;
	for (const item of filterNews(items, { ...filters, type: "all" }, now))
		counts[newsType(item)] += 1;
	return counts;
}
