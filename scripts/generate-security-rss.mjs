import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import taxonomy from "../data/security/catalog-taxonomy.json" with {
	type: "json",
};

const source = new URL("../data/security/security-feeds.opml", import.meta.url);
const destination = new URL("../public/ciso-rss-feeds.json", import.meta.url);
const ctidDestination = new URL(
	"../public/ciso-security-sources.json",
	import.meta.url,
);
const opmlDestination = new URL(
	"../public/security-sources.opml",
	import.meta.url,
);

function decodeXmlEntities(value) {
	return value.replace(
		/&(#x[0-9a-f]+|#\d+|amp|quot|apos|lt|gt);/gi,
		(match, entity) => {
			const named = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">" };
			if (Object.hasOwn(named, entity)) return named[entity];
			if (entity.startsWith("#")) {
				const radix = entity[1]?.toLowerCase() === "x" ? 16 : 10;
				const numeric = Number.parseInt(
					entity.slice(radix === 16 ? 2 : 1),
					radix,
				);
				if (
					numeric > 0 &&
					numeric <= 0x10ffff &&
					!(numeric >= 0xd800 && numeric <= 0xdfff)
				) {
					return String.fromCodePoint(numeric);
				}
			}
			throw new Error(`Invalid XML entity: ${match}`);
		},
	);
}

export function opmlToSources(xml, requireCategories = true) {
	if (!/<opml\s[^>]*version="2\.0"/i.test(xml) || !/<body\s*>/i.test(xml)) {
		throw new Error("Expected OPML 2.0 document with a body");
	}
	const sources = [];
	const seen = new Set();
	for (const match of xml.matchAll(
		/<outline\b[^>]*\bxmlUrl="([^"]+)"[^>]*\/?\s*>/gi,
	)) {
		const value = decodeXmlEntities(match[1]);
		const url = new URL(value);
		if (url.protocol !== "https:" || url.username || url.password || url.hash) {
			throw new Error(`Unsafe or non-HTTPS RSS URL: ${value}`);
		}
		if (seen.has(url.href)) throw new Error(`Duplicate RSS URL: ${value}`);
		seen.add(url.href);
		const attributes = Object.fromEntries(
			[...match[0].matchAll(/([A-Za-z][A-Za-z0-9]*)="([^"]*)"/g)].map(
				([, key, value]) => [key, decodeXmlEntities(value)],
			),
		);
		const category = attributes.category;
		if (
			(requireCategories || category) &&
			!Object.hasOwn(taxonomy.categories, category)
		)
			throw new Error("Unknown or missing catalog category");
		const kind = attributes.nablaKind ?? "security";
		if (kind !== "security" && kind !== "project")
			throw new Error("Unknown RSS source kind");
		const priority = attributes.nablaCtidPriority;
		if (priority && kind === "project")
			throw new Error(
				"Project feeds cannot displace security fallback sources",
			);
		if (
			priority &&
			(!/^(?:[1-9]|10)$/.test(priority) ||
				!["global", "homelab"].includes(attributes.nablaScope))
		)
			throw new Error("Invalid CTID fallback priority or scope");
		sources.push({
			url: url.href,
			title: attributes.text || url.hostname,
			category,
			kind,
			...(priority
				? { priority: Number(priority), scope: attributes.nablaScope }
				: {}),
		});
	}
	if (!sources.length) throw new Error("No RSS feeds found in OPML");
	return sources;
}

export function opmlToFeedUrls(xml) {
	return opmlToSources(xml, false).map(({ url }) => url);
}

const json = (value) => `${JSON.stringify(value, null, "\t")}\n`;
const escapeXml = (value) =>
	value.replace(
		/[&<>"']/g,
		(char) =>
			({
				"&": "&amp;",
				"<": "&lt;",
				">": "&gt;",
				'"': "&quot;",
				"'": "&apos;",
			})[char],
	);

export function generateFeedsJson(xml) {
	const sources = opmlToSources(xml);
	return json({
		feeds: sources.map(({ url }) => url),
		sources: sources.map(({ url, title, category, kind }) => ({
			url,
			title,
			category,
			kind,
		})),
	});
}

export function generateCtidJson(xml) {
	const selected = opmlToSources(xml)
		.filter((row) => row.priority)
		.sort((a, b) => a.priority - b.priority);
	if (
		selected.length !== 10 ||
		selected.some((row, i) => row.priority !== i + 1)
	)
		throw new Error("CTID fallback requires unique priorities 1–10");
	return json({
		schemaVersion: 1,
		purpose: "public-security-intelligence-only",
		sources: selected.map(({ title, url, scope, category }) => ({
			title,
			url,
			scope,
			category,
		})),
	});
}

export function generateGroupedOpml(xml) {
	const sources = opmlToSources(xml);
	const folders = Object.keys(taxonomy.categories).flatMap((category) => {
		const feeds = sources.filter((row) => row.category === category);
		if (!feeds.length) return [];
		return [
			`    <outline text="${category}" title="${category}">\n${feeds
				.map(
					({ title, url, kind }) =>
						`      <outline type="rss" text="${escapeXml(title)}" title="${escapeXml(title)}" xmlUrl="${escapeXml(url)}" category="${category}" nablaKind="${kind}" />`,
				)
				.join("\n")}\n    </outline>`,
		];
	});
	return `<?xml version="1.0" encoding="UTF-8"?>\n<opml version="2.0">\n  <head><title>Nabla — Security RSS by catalog domain</title></head>\n  <body>\n${folders.join("\n")}\n  </body>\n</opml>\n`;
}

const invoked =
	process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (invoked) {
	const xml = readFileSync(source, "utf8");
	const artifacts = [
		[destination, generateFeedsJson(xml)],
		[ctidDestination, generateCtidJson(xml)],
		[opmlDestination, generateGroupedOpml(xml)],
	];
	for (const [file, output] of artifacts) {
		if (process.argv.includes("--check")) {
			if (readFileSync(file, "utf8") !== output) {
				console.error(`RSS artifact differs: ${fileURLToPath(file)}`);
				process.exitCode = 1;
			}
		} else {
			writeFileSync(file, output);
			console.log(`Generated ${fileURLToPath(file)}`);
		}
	}
}
