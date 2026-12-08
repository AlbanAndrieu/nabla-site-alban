/** Name-only stack hints from nabla-compose catalog. NOT a runtime inventory or a vulnerability assessment. */
import {
	type CatalogCategory,
	isCatalogCategory,
	type SourceKind,
	technologyNames,
} from "./securityTaxonomy";

export type FeedItem = {
	title: string;
	link: string;
	source: string;
	sourceCategory?: CatalogCategory;
	sourceKind?: SourceKind;
	pubDate?: string;
	summary?: string;
	/** SHA-256 of FreshRSS streamId + NUL + article id; no credentials. */
	rssId?: string;
	/** Trusted, versioned Langfuse/LiteLLM tags joined server-side. */
	aiTechnologies?: string[];
};

export type RankedFeedItem = FeedItem & {
	technologies: string[];
	priority: number;
	urgent: boolean;
};

const urgency =
	/\b(CVE-\d{4}-\d{4,}|actively exploited|exploited in the wild|zero.day|remote code execution|ransomware|critical vulnerability|supply.chain attack)\b/i;

export function safeArticleUrl(input: unknown): string | null {
	if (typeof input !== "string") return null;
	try {
		const url = new URL(input);
		const host = url.hostname.toLowerCase();
		if (
			url.protocol !== "https:" ||
			url.username ||
			url.password ||
			host === "localhost" ||
			host.endsWith(".local") ||
			host.endsWith(".internal") ||
			host.endsWith(".int.albandrieu.com") ||
			/^(127|10|192\.168)\./.test(host) ||
			/^172\.(1[6-9]|2\d|3[01])\./.test(host)
		)
			return null;
		url.hash = "";
		for (const key of Array.from(url.searchParams.keys())) {
			if (/^utm_/i.test(key) || ["fbclid", "gclid"].includes(key))
				url.searchParams.delete(key);
		}
		return url.href;
	} catch {
		return null;
	}
}

export function plainText(input: unknown, maxLength = 220): string {
	if (typeof input !== "string") return "";
	return input
		.replace(/<[^>]*>/g, " ")
		.replace(/&(?:amp|#38);/gi, "&")
		.replace(/&(?:lt|#60);/gi, "<")
		.replace(/&(?:gt|#62);/gi, ">")
		.replace(/&(?:quot|#34);/gi, '"')
		.replace(/&(?:apos|#39);/gi, "'")
		.replace(/\s+/g, " ")
		.trim()
		.slice(0, maxLength);
}

export function normalizeArticle(input: Partial<FeedItem>): FeedItem | null {
	const link = safeArticleUrl(input.link);
	const title = plainText(input.title, 240);
	if (!link || !title) return null;
	const source = plainText(input.source, 90) || new URL(link).hostname;
	const summary = plainText(input.summary, 260);
	const aiTechnologies = Array.isArray(input.aiTechnologies)
		? input.aiTechnologies
				.filter(
					(value) =>
						typeof value === "string" &&
						/^[a-z0-9][a-z0-9-]{1,63}$/.test(value),
				)
				.slice(0, 8)
		: undefined;
	const time =
		typeof input.pubDate === "string" ? Date.parse(input.pubDate) : NaN;
	return {
		link,
		title,
		source,
		...(isCatalogCategory(input.sourceCategory)
			? { sourceCategory: input.sourceCategory }
			: {}),
		...(input.sourceKind === "project"
			? { sourceKind: "project" as const }
			: {}),
		...(Number.isFinite(time) ? { pubDate: new Date(time).toISOString() } : {}),
		...(summary ? { summary } : {}),
		...(aiTechnologies ? { aiTechnologies } : {}),
	};
}

export function rankArticles(input: FeedItem[]): RankedFeedItem[] {
	const seen = new Set<string>();
	const ranked: RankedFeedItem[] = [];
	for (const raw of input) {
		const item = normalizeArticle(raw);
		if (!item) continue;
		const identity = item.link.toLowerCase();
		const titleKey = item.title.toLowerCase().replace(/[^a-z0-9]/g, "");
		if (
			seen.has(identity) ||
			(titleKey.length > 40 && seen.has("title:" + titleKey))
		)
			continue;
		seen.add(identity);
		if (titleKey.length > 40) seen.add("title:" + titleKey);
		const corpus = item.title + " " + (item.summary ?? "");
		const technologies = Array.from(
			new Set([...(item.aiTechnologies ?? []), ...technologyNames(corpus)]),
		);
		const urgent = urgency.test(corpus);
		ranked.push({
			...item,
			technologies,
			urgent,
			priority: technologies.length * 3 + (urgent ? 2 : 0),
		});
	}
	return ranked.sort(
		(a, b) =>
			b.priority - a.priority ||
			(Date.parse(b.pubDate ?? "") || 0) - (Date.parse(a.pubDate ?? "") || 0),
	);
}
