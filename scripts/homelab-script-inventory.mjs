#!/usr/bin/env node
import { readdirSync, readFileSync, realpathSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HOMELAB_PATTERN = /(homelab|truenas|architecture|catalog|access)/i;
const SCRIPT_PATH_PATTERN = /scripts\/[a-z0-9._-]+\.mjs/gi;

export function buildHomelabScriptInventory(npmScripts = {}, scriptFiles = []) {
	const referencesByFile = new Map();
	for (const [name, command] of Object.entries(npmScripts)) {
		for (const match of String(command).matchAll(SCRIPT_PATH_PATTERN)) {
			const file = match[0].replace(/^scripts\//, "");
			const refs = referencesByFile.get(file) ?? [];
			refs.push(name);
			referencesByFile.set(file, refs);
		}
	}

	return scriptFiles
		.filter((file) => file.endsWith(".mjs"))
		.filter((file) => HOMELAB_PATTERN.test(file) || referencesByFile.has(file))
		.map((file) => {
			const npmRefs = [...new Set(referencesByFile.get(file) ?? [])].sort();
			const inferredDomain = HOMELAB_PATTERN.test(file)
				? "homelab"
				: "indirect";
			return {
				file,
				inferredDomain,
				npmRefs,
				referenced: npmRefs.length > 0,
			};
		})
		.sort((a, b) => a.file.localeCompare(b.file));
}

function parseArgs(argv) {
	return {
		check: argv.includes("--check"),
		json: argv.includes("--json"),
		onlyUnreferenced: argv.includes("--only-unreferenced"),
	};
}

// realpath: on macOS the temp dir /var is a symlink to /private/var.
if (realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
	const args = parseArgs(process.argv.slice(2));
	const scriptDir = path.dirname(fileURLToPath(import.meta.url));
	const repoRoot = path.resolve(scriptDir, "..");
	const packageJsonPath = path.join(repoRoot, "package.json");
	const packageJson = JSON.parse(readFileSync(packageJsonPath, "utf8"));
	const scriptFiles = readdirSync(scriptDir, { withFileTypes: true })
		.filter((entry) => entry.isFile())
		.map((entry) => entry.name);

	const inventory = buildHomelabScriptInventory(
		packageJson.scripts ?? {},
		scriptFiles,
	);

	const entries = args.onlyUnreferenced
		? inventory.filter((item) => !item.referenced)
		: inventory;

	if (args.json) {
		console.log(JSON.stringify(entries, null, 2));
	} else {
		for (const item of entries) {
			const refs = item.npmRefs.length ? item.npmRefs.join(",") : "none";
			console.log(
				`INVENTORY ${item.file} refs=${refs} domain=${item.inferredDomain}`,
			);
		}
	}

	if (args.check && inventory.length === 0) {
		console.error("No homelab script inventory entries found");
		process.exitCode = 1;
	}
}
