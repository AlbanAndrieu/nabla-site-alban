import { createHash } from "node:crypto";
import {
	mkdir,
	mkdtemp,
	readdir,
	readFile,
	rm,
	writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync, gzipSync } from "node:zlib";

const archiveRoot = fileURLToPath(
	new URL("../data/security/atlas/sources/", import.meta.url),
);
export const atlases = {
	security: "Atlas AI Security",
	agents: "Atlas AI Agents",
	sdlc: "Atlas AI SDLC",
	data: "Atlas AI Data",
};
export const locales = ["en", "fr"];
const collections = [
	"tools",
	"platforms",
	"concepts",
	"criteria",
	"glossary",
	"toolCategories",
];
const maxRawBytes = 5 * 1024 * 1024;
// Keep each independent gzip member small enough for repository file limits.
const maxMemberBytes = 110 * 1024;
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const sourceUrl = (atlas, locale) =>
	`https://${atlas}.atlases.dev/${locale}/index.json`;

function validateSource(bytes, atlas, locale) {
	if (
		!Object.hasOwn(atlases, atlas) ||
		!locales.includes(locale) ||
		bytes.length > maxRawBytes
	) {
		throw new Error("Invalid Atlas archive input");
	}
	const data = JSON.parse(bytes.toString("utf8"));
	if (
		data.name !== atlases[atlas] ||
		data.language !== locale ||
		data.url !== sourceUrl(atlas, locale).replace("index.json", "") ||
		data.license !== "CC-BY-4.0" ||
		!/^\d{4}-\d{2}-\d{2}$/.test(data.dateModified) ||
		!Number.isFinite(Date.parse(data.dateModified))
	) {
		throw new Error(`Invalid source metadata: ${atlas}/${locale}`);
	}
	for (const kind of collections) {
		const items = data[kind];
		if (!Array.isArray(items) || items.length === 0 || items.length > 2000) {
			throw new Error(`Invalid collection: ${atlas}/${locale}/${kind}`);
		}
		if (kind !== "glossary") {
			const ids = items.map((item) => item.id);
			if (
				ids.some((id) => typeof id !== "string" || !id) ||
				new Set(ids).size !== ids.length
			) {
				throw new Error(`Invalid identifiers in ${atlas}/${locale}/${kind}`);
			}
		}
	}
	return data;
}

function verifyParity(en, fr) {
	if (en.dateModified !== fr.dateModified)
		throw new Error("Atlas locale revision mismatch");
	for (const kind of collections) {
		if (en[kind].length !== fr[kind].length)
			throw new Error(`Atlas locale count mismatch: ${kind}`);
		if (kind !== "glossary") {
			const ids = (data) =>
				data[kind]
					.map((item) => item.id)
					.sort()
					.join(",");
			if (ids(en) !== ids(fr))
				throw new Error(`Atlas locale identifiers mismatch: ${kind}`);
		}
	}
}

function compress(bytes) {
	const members = [];
	for (let offset = 0; offset < bytes.length; ) {
		let end = Math.min(offset + 512 * 1024, bytes.length);
		let member = gzipSync(bytes.subarray(offset, end), { level: 9 });
		while (member.length > maxMemberBytes) {
			end = offset + Math.floor((end - offset) / 2);
			member = gzipSync(bytes.subarray(offset, end), { level: 9 });
		}
		members.push(member);
		offset = end;
	}
	return members;
}

export async function archiveSources(inputDir) {
	const entries = [];
	for (const atlas of Object.keys(atlases)) {
		const raw = {};
		for (const locale of locales) {
			const bytes = await readFile(
				join(inputDir, atlas, `${locale}-index.json`),
			);
			const data = validateSource(bytes, atlas, locale);
			raw[locale] = data;
			const members = compress(bytes);
			entries.push({
				atlas,
				locale,
				source: sourceUrl(atlas, locale),
				dateModified: data.dateModified,
				license: data.license,
				bytes: bytes.length,
				sha256: sha256(bytes),
				counts: Object.fromEntries(
					collections.map((kind) => [kind, data[kind].length]),
				),
				parts: members.map((member, index) => ({
					file: `part-${String(index + 1).padStart(3, "0")}.json.gz`,
					sha256: sha256(member),
					bytes: member.length,
				})),
				members,
			});
		}
		verifyParity(raw.en, raw.fr);
	}
	// Validate all eight exports before replacing any committed archive.
	for (const { atlas, locale, parts, members } of entries) {
		const dir = join(archiveRoot, atlas, locale);
		await mkdir(dir, { recursive: true });
		for (const old of await readdir(dir)) {
			if (
				/^part-\d{3}\.json\.gz$/.test(old) &&
				!parts.some((part) => part.file === old)
			) {
				await rm(join(dir, old));
			}
		}
		for (const [index, part] of parts.entries()) {
			await writeFile(join(dir, part.file), members[index]);
		}
	}
	const manifest = {
		version: 1,
		format: "gzip-members",
		sources: entries.map((entry) => ({
			atlas: entry.atlas,
			locale: entry.locale,
			source: entry.source,
			dateModified: entry.dateModified,
			license: entry.license,
			bytes: entry.bytes,
			sha256: entry.sha256,
			counts: entry.counts,
			parts: entry.parts,
		})),
	};
	await writeFile(
		join(archiveRoot, "manifest.json"),
		`${JSON.stringify(manifest, null, "\t")}\n`,
	);
}

export async function restoreSource(atlas, locale) {
	if (!Object.hasOwn(atlases, atlas) || !locales.includes(locale))
		throw new Error("Unknown Atlas source");
	const manifest = JSON.parse(
		await readFile(join(archiveRoot, "manifest.json"), "utf8"),
	);
	const matches = manifest.sources.filter(
		(entry) => entry.atlas === atlas && entry.locale === locale,
	);
	if (
		manifest.version !== 1 ||
		manifest.format !== "gzip-members" ||
		matches.length !== 1
	) {
		throw new Error("Invalid Atlas archive manifest");
	}
	const entry = matches[0];
	if (
		entry.source !== sourceUrl(atlas, locale) ||
		entry.license !== "CC-BY-4.0" ||
		!Number.isSafeInteger(entry.bytes) ||
		entry.bytes <= 0 ||
		entry.bytes > maxRawBytes ||
		!Array.isArray(entry.parts) ||
		entry.parts.length === 0 ||
		entry.parts.length > 100
	) {
		throw new Error("Invalid Atlas archive entry");
	}
	const chunks = [];
	let size = 0;
	for (const [index, part] of entry.parts.entries()) {
		if (part.file !== `part-${String(index + 1).padStart(3, "0")}.json.gz`) {
			throw new Error("Invalid Atlas archive member path");
		}
		const compressed = await readFile(
			join(archiveRoot, atlas, locale, part.file),
		);
		if (
			compressed.length !== part.bytes ||
			compressed.length > maxMemberBytes ||
			sha256(compressed) !== part.sha256
		) {
			throw new Error("Atlas archive member integrity failure");
		}
		const chunk = gunzipSync(compressed, {
			maxOutputLength: maxRawBytes - size,
		});
		size += chunk.length;
		if (size > entry.bytes)
			throw new Error("Atlas archive exceeds declared size");
		chunks.push(chunk);
	}
	const bytes = Buffer.concat(chunks);
	if (bytes.length !== entry.bytes || sha256(bytes) !== entry.sha256)
		throw new Error("Atlas export integrity failure");
	const data = validateSource(bytes, atlas, locale);
	if (
		data.dateModified !== entry.dateModified ||
		collections.some((kind) => data[kind].length !== entry.counts[kind])
	) {
		throw new Error("Atlas archive metadata mismatch");
	}
	return bytes;
}

export async function fetchSources() {
	const dir = await mkdtemp(join(tmpdir(), "atlas-sources-"));
	try {
		for (const atlas of Object.keys(atlases)) {
			await mkdir(join(dir, atlas), { recursive: true });
			for (const locale of locales) {
				const response = await fetch(sourceUrl(atlas, locale), {
					redirect: "error",
					signal: AbortSignal.timeout(30000),
					headers: { Accept: "application/json" },
				});
				if (
					!response.ok ||
					!response.headers.get("content-type")?.includes("json")
				) {
					throw new Error(`Atlas export unavailable: ${atlas}/${locale}`);
				}
				const chunks = [];
				let size = 0;
				for await (const chunk of response.body) {
					size += chunk.length;
					if (size > maxRawBytes)
						throw new Error("Atlas export exceeds size limit");
					chunks.push(chunk);
				}
				const bytes = Buffer.concat(chunks);
				validateSource(bytes, atlas, locale);
				await writeFile(join(dir, atlas, `${locale}-index.json`), bytes);
			}
		}
		await archiveSources(dir);
	} finally {
		await rm(dir, { recursive: true, force: true });
	}
}

async function main() {
	const [mode, dir, ...extra] = process.argv.slice(2);
	if (mode === "--fetch" && !dir && !extra.length) {
		await fetchSources();
		console.log("All eight Atlas sources validated and archived.");
		return;
	}
	if (!dir || extra.length || !["--archive", "--restore"].includes(mode)) {
		throw new Error(
			"Usage: node scripts/atlas-source-archive.mjs --fetch | --archive INPUT_DIR | --restore OUTPUT_DIR",
		);
	}
	if (mode === "--archive") {
		await archiveSources(dir);
	} else {
		for (const atlas of Object.keys(atlases)) {
			const entries = await Promise.all(
				locales.map((locale) => restoreSource(atlas, locale)),
			);
			verifyParity(
				...entries.map((bytes) => JSON.parse(bytes.toString("utf8"))),
			);
			await mkdir(join(dir, atlas), { recursive: true });
			for (const [index, locale] of locales.entries()) {
				await writeFile(
					join(dir, atlas, `${locale}-index.json`),
					entries[index],
				);
			}
		}
	}
	console.log("All eight Atlas sources validated.");
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1])
	await main();
