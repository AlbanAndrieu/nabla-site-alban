import type { SiteSearchPage } from "./siteSearch";

export type SiteSearchResult = {
	title: string;
	description: string;
	href: string;
	pageTitle: string;
};

function normalizeSearchText(value: string): string {
	return value
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase();
}

export function searchSitePages(
	index: readonly SiteSearchPage[],
	query: string,
): SiteSearchResult[] {
	const words = [
		...new Set(normalizeSearchText(query).split(/\s+/).filter(Boolean)),
	];
	if (words.length === 0) return [];

	const matches: { result: SiteSearchResult; score: number }[] = [];
	for (const page of index) {
		for (const entry of [page, ...page.sections]) {
			const fields = [
				page.title,
				entry === page ? "" : entry.title,
				entry.description,
			].map(normalizeSearchText);
			const weights = words.map((word) => {
				const field = fields.findIndex((text) => text.includes(word));
				return field === -1 ? 0 : 3 - field;
			});
			if (weights.some((weight) => weight === 0)) continue;
			matches.push({
				result: {
					title: entry.title,
					description: entry.description,
					href: entry.href,
					pageTitle: page.title,
				},
				score: weights.reduce((sum, weight) => sum + weight, 0),
			});
		}
	}
	return matches.sort((a, b) => b.score - a.score).map(({ result }) => result);
}
