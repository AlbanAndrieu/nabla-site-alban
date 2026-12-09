import { createHash } from "node:crypto";
import { type FeedItem, normalizeArticle } from "@/lib/cisoThreatFeed";
import {
	type CatalogCategory,
	isCatalogCategory,
	isSecurityNews,
	type SourceKind,
} from "@/lib/securityTaxonomy";
import approvedSources from "../../public/ciso-rss-feeds.json";
import {
	fetchClassifiedFeed,
	joinClassifiedArticles,
} from "./rssRelevancePublic";

const FRESHRSS_ORIGIN = "https://freshrss.albandrieu.com";
const CONTENT_LIMIT = 1_500_000;

type GReaderEntry = {
	id?: string;
	title?: string;
	canonical?: Array<{ href?: string }>;
	alternate?: Array<{ href?: string }>;
	origin?: { title?: string; streamId?: string };
	published?: number;
	summary?: { content?: string };
	content?: { content?: string };
};

/** Only a purpose-built public security account may ever be used here. */
export async function fetchFreshRssPublicArticles(): Promise<
	FeedItem[] | null
> {
	const auth = process.env.FRESHRSS_GREADER_AUTH;
	if (!auth || process.env.FRESHRSS_PUBLICATION_ENABLED !== "true") return null;

	const headers: Record<string, string> = {
		Authorization: "GoogleLogin auth=" + auth,
		Accept: "application/json",
	};
	const id = process.env.FRESHRSS_CF_ACCESS_CLIENT_ID;
	const secret = process.env.FRESHRSS_CF_ACCESS_CLIENT_SECRET;
	if (id && secret) {
		headers["CF-Access-Client-Id"] = id;
		headers["CF-Access-Client-Secret"] = secret;
	}
	const request = (resource: string) =>
		fetch(
			`${FRESHRSS_ORIGIN}/api/greader.php/reader/api/0/${resource}?output=json`,
			{
				headers,
				redirect: "error",
				cache: "no-store",
				signal: AbortSignal.timeout(8500),
			},
		);
	const [response, subscriptionResponse] = await Promise.all([
		fetch(
			`${FRESHRSS_ORIGIN}/api/greader.php/reader/api/0/stream/contents/reading-list?output=json&n=100`,
			{
				headers,
				redirect: "error",
				cache: "no-store",
				signal: AbortSignal.timeout(8500),
			},
		),
		request("subscription/list"),
	]);
	if (
		!response.ok ||
		Number(response.headers.get("content-length") || "0") > CONTENT_LIMIT
	) {
		throw new Error("Public security feed upstream unavailable");
	}
	const raw = await response.text();
	if (raw.length > CONTENT_LIMIT)
		throw new Error("Public security feed exceeds size budget");
	const data = JSON.parse(raw) as { items?: GReaderEntry[] };
	if (!Array.isArray(data.items))
		throw new Error("Invalid public security feed response");
	const subscriptionsRaw = await subscriptionResponse.text();
	if (!subscriptionResponse.ok || subscriptionsRaw.length > CONTENT_LIMIT) {
		throw new Error("Public feed subscription list unavailable");
	}
	const subscriptions = JSON.parse(subscriptionsRaw) as {
		subscriptions?: Array<{ id?: string; url?: string }>;
	};
	if (!Array.isArray(subscriptions.subscriptions)) {
		throw new Error("Public feed subscriptions malformed");
	}
	const allowed = new Map(
		approvedSources.sources.map((source) => [new URL(source.url).href, source]),
	);
	const approvedStreamIds = new Map<
		string,
		{ category: CatalogCategory; kind: SourceKind; title: string }
	>();
	const seen = new Set<string>();
	for (const subscription of subscriptions.subscriptions) {
		if (!subscription.id) continue;
		if (seen.has(subscription.id)) {
			approvedStreamIds.delete(subscription.id);
			continue;
		}
		seen.add(subscription.id);
		try {
			const source = subscription.url
				? allowed.get(new URL(subscription.url).href)
				: undefined;
			if (
				source &&
				isCatalogCategory(source.category) &&
				(source.kind === "project" || source.kind === "security")
			)
				approvedStreamIds.set(subscription.id, {
					category: source.category,
					kind: source.kind,
					title: source.title,
				});
		} catch {
			// Malformed/unapproved subscriptions never enter the public mapping.
		}
	}
	return data.items.slice(0, 100).flatMap((entry) => {
		// Fail closed: an account with extra private feeds cannot publish them.
		if (
			!entry.origin?.streamId ||
			!approvedStreamIds.has(entry.origin.streamId)
		)
			return [];
		const published =
			typeof entry.published === "number"
				? new Date(entry.published * 1000)
				: null;
		const source = approvedStreamIds.get(entry.origin.streamId);
		if (!source) return [];
		const article = normalizeArticle({
			title: entry.title,
			link: entry.canonical?.[0]?.href ?? entry.alternate?.[0]?.href,
			source: source.kind === "project" ? source.title : entry.origin?.title,
			sourceCategory: source.category,
			sourceKind: source.kind,
			pubDate:
				published && Number.isFinite(published.getTime())
					? published.toISOString()
					: undefined,
			summary: entry.summary?.content ?? entry.content?.content,
		});
		if (!article) return [];
		// The legacy GReader reader remains usable when an item lacks an ID.
		if (typeof entry.id !== "string" || !entry.id || entry.id.length > 1024)
			return [article];
		const rssId = createHash("sha256")
			.update(entry.origin.streamId + "\0" + entry.id, "utf8")
			.digest("hex");
		return [{ ...article, rssId }];
	});
}

/** Distinguish an AI-curated batch from FreshRSS's existing lexical fallback. */
export async function fetchFreshRssPublicSelection(
	view: "curated" | "all" = "curated",
): Promise<{
	items: FeedItem[];
	mode: "freshrss" | "ai-filtered" | "freshrss-enriched";
} | null> {
	const articles = await fetchFreshRssPublicArticles();
	if (!articles) return null;
	const items = view === "all" ? articles : articles.filter(isSecurityNews);
	const classified = await fetchClassifiedFeed();
	if (classified) {
		return {
			items: joinClassifiedArticles(items, classified, view === "all"),
			mode: view === "all" ? "freshrss-enriched" : "ai-filtered",
		};
	}
	return { items, mode: "freshrss" };
}
