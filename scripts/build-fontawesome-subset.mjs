#!/usr/bin/env node
// Génère public/assets/fontawesome/css/subset.css : les trois feuilles Font Awesome
// du layout Next en une seule, réduite aux icônes citées dans le code.
// Usage : node scripts/build-fontawesome-subset.mjs [--check]
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const cssDir = path.join(root, "public/assets/fontawesome/css");
const target = path.join(cssDir, "subset.css");

// Les noms d'icône sont toujours écrits en entier (jamais `fa-${nom}`), y compris
// dans site-widgets.js et les données : une recherche littérale suffit. Les pages
// public/**/*.html comptent aussi : cvFromPublic et htmlFromPublic les injectent.
function usedIcons() {
	const files = execFileSync(
		"git",
		[
			"ls-files",
			"--cached",
			"--others",
			"--exclude-standard",
			"--deduplicate",
			"app",
			"components",
			"lib",
			"data",
			"messages",
			"public/*.js",
			"public/*.html",
		],
		{ cwd: root, encoding: "utf8" },
	)
		.split("\n")
		.filter(
			(file) =>
				/\.(tsx?|m?js|json|html)$/.test(file) &&
				!file.startsWith("public/assets/"),
		);
	const names = new Set();
	for (const file of files) {
		let source;
		try {
			source = readFileSync(path.join(root, file), "utf8");
		} catch (error) {
			if (error.code === "ENOENT") continue; // suppression pas encore indexée
			throw error;
		}
		for (const [name] of source.matchAll(/\bfa-[a-z0-9-]+/g)) names.add(name);
	}
	return names;
}

function buildSubset(names = usedIcons()) {
	const css = ["fontawesome", "brands", "solid"]
		.map((name) => readFileSync(path.join(cssDir, `${name}.css`), "utf8"))
		.join("\n")
		// Règle d'icône : uniquement des sélecteurs .fa-* et la variable --fa.
		.replace(
			/((?:\.fa-[a-z0-9-]+,?\s*)+)\{\s*(--fa: "[^"]*";)\s*\}/g,
			(_rule, selectors, value) => {
				const kept = selectors
					.split(",")
					.map((selector) => selector.trim())
					.filter((selector) => names.has(selector.slice(1)));
				return kept.length ? `${kept.join(",")}{${value}}` : "";
			},
		);
	const [license] = css.match(/\/\*![\s\S]*?\*\//);
	const body = css
		.replace(/\/\*[\s\S]*?\*\//g, "")
		.replace(/^\s+|[ \t]+$/gm, "") // le hook trailing-whitespace retoucherait le fichier
		.trim();
	return `${license}\n/* Généré par scripts/build-fontawesome-subset.mjs : ne pas modifier. */\n${body}\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const css = buildSubset();
	if (!process.argv.includes("--check")) {
		writeFileSync(target, css);
	} else if (readFileSync(target, "utf8") !== css) {
		console.error(
			"subset.css périmé : lancer node scripts/build-fontawesome-subset.mjs",
		);
		process.exit(1);
	}
}
