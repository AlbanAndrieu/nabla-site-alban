import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const origin = "https://security.atlases.dev";
const output = fileURLToPath(new URL("../data/security/atlas/", import.meta.url));
const maxBytes = 5 * 1024 * 1024;
const locales = ["en", "fr"];

function requireText(value) {
	if (typeof value !== "string" || !value.trim() || value.length > 2000) {
		throw new Error("Invalid Atlas text");
	}
	return value;
}

function id(value) {
	if (!/^[a-z0-9][a-z0-9-]*$/.test(requireText(value))) {
		throw new Error("Invalid Atlas identifier");
	}
	return value;
}

function httpsUrl(value, atlasOnly = false) {
	const url = new URL(requireText(value));
	if (
		url.protocol !== "https:" ||
		url.username ||
		url.password ||
		(atlasOnly && url.origin !== origin)
	) {
		throw new Error("Invalid Atlas URL");
	}
	return url.href;
}

function uniqueIds(items) {
	if (!Array.isArray(items) || items.length === 0 || items.length > 2000) {
		throw new Error("Invalid Atlas collection");
	}
	const ids = items.map((item) => id(item.id));
	if (new Set(ids).size !== ids.length) {
		throw new Error("Duplicate Atlas identifiers");
	}
	return items;
}

export function projectAtlas(raw, locale) {
	if (
		!locales.includes(locale) ||
		raw.name !== "Atlas AI Security" ||
		raw.language !== locale ||
		raw.url !== `${origin}/${locale}/` ||
		raw.license !== "CC-BY-4.0" ||
		typeof raw.dateModified !== "string" ||
		!/^\d{4}-\d{2}-\d{2}$/.test(raw.dateModified) ||
		!Number.isFinite(Date.parse(raw.dateModified))
	) {
		throw new Error("Unexpected Atlas source metadata or license");
	}
	const categories = Object.fromEntries(
		uniqueIds(raw.toolCategories).map((item) => [id(item.id), requireText(item.label)]),
	);
	const concepts = uniqueIds(raw.concepts).map((item) => ({
		id: id(item.id),
		name: requireText(item.title),
		description: requireText(item.summary),
		source: httpsUrl(item.page, true),
	}));
	const tools = uniqueIds(raw.tools).map((item) => {
		if (
			!Array.isArray(item.categories) ||
			item.categories.length === 0 ||
			item.categories.some((category) => !Object.hasOwn(categories, category))
		) {
			throw new Error("Unknown Atlas tool category");
		}
		return {
			id: id(item.id),
			name: requireText(item.name),
			description: requireText(item.note),
			categories: item.categories.map((category) => categories[category]),
			official: httpsUrl(item.url),
			source: `${origin}/${locale}/${locale === "fr" ? "ecosysteme" : "ecosystem"}/${id(item.id)}/`,
		};
	});
	const platforms = uniqueIds(raw.platforms).map((item) => ({
		id: id(item.id),
		name: requireText(item.name),
		description: requireText(item.fit),
		categories: [requireText(item.family)],
		official: httpsUrl(item.official_url),
		source: httpsUrl(item.page, true),
		license: requireText(item.license),
	}));
	return {
		metadata: {
			source: raw.url,
			dateModified: raw.dateModified,
			license: raw.license,
			exportUrl: `${origin}/${locale}/index.json`,
		},
		concepts,
		tools,
		platforms,
	};
}

export function validateParity(en, fr) {
	if (en.metadata.dateModified !== fr.metadata.dateModified) {
		throw new Error("Atlas exports use different revisions");
	}
	for (const kind of ["concepts", "tools", "platforms"]) {
		const ids = (data) => data[kind].map((item) => item.id).sort().join(",");
		if (ids(en) !== ids(fr)) {
			throw new Error(`Atlas FR/EN mismatch: ${kind}`);
		}
	}
}

async function fetchExport(locale) {
	const response = await fetch(`${origin}/${locale}/index.json`, {
		redirect: "error",
		signal: AbortSignal.timeout(30000),
		headers: { Accept: "application/json" },
	});
	if (!response.ok || !response.headers.get("content-type")?.includes("json")) {
		throw new Error("Atlas export unavailable");
	}
	const chunks = [];
	let size = 0;
	for await (const chunk of response.body) {
		size += chunk.length;
		if (size > maxBytes) {
			throw new Error("Atlas export exceeds size limit");
		}
		chunks.push(chunk);
	}
	return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

async function main() {
	const args = process.argv.slice(2);
	if (args.length !== 0 && (args.length !== 2 || args[0] !== "--input-dir")) {
		throw new Error("Usage: node scripts/sync-security-atlas.mjs [--input-dir DIR]");
	}
	const snapshots = {};
	for (const locale of locales) {
		const raw = args.length
			? JSON.parse(await readFile(join(args[1], `${locale}-index.json`), "utf8"))
			: await fetchExport(locale);
		snapshots[locale] = projectAtlas(raw, locale);
	}
	validateParity(snapshots.en, snapshots.fr);
	const files = [];
	for (const locale of locales) {
		const data = snapshots[locale];
		for (const [filename, value] of Object.entries({
			"concepts.json": { metadata: data.metadata, concepts: data.concepts },
			"tools-a.json": data.tools.slice(0, Math.ceil(data.tools.length / 2)),
			"tools-b.json": data.tools.slice(Math.ceil(data.tools.length / 2)),
			"platforms.json": data.platforms,
		})) {
			const content = `${JSON.stringify(value, null, "\t")}\n`;
			if (Buffer.byteLength(content) > 120 * 1024) {
				throw new Error(`Atlas snapshot too large: ${locale}/${filename}`);
			}
			files.push([locale, filename, content]);
		}
	}
	// Both languages are validated before replacing any checked-in data.
	for (const [locale, filename, content] of files) {
		await mkdir(join(output, locale), { recursive: true });
		await writeFile(join(output, locale, filename), content);
	}
	console.log("Atlas FR/EN snapshots generated; review diff before committing.");
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
	await main();
}
