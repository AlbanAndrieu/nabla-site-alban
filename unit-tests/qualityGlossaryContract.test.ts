import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import test from "node:test";

import {
	QUALITY_GLOSSARY_GROUPS,
	QUALITY_GLOSSARY_TERMS,
	qualityGlossaryUrl,
} from "../lib/qualityGlossary";
import { SITE_PAGES } from "../lib/sitePageCatalog";

const load = async (locale: "en" | "fr") =>
	JSON.parse(await readFile(`messages/${locale}.json`, "utf8")).qualityGlossary;

test("chaque définition existe en anglais et en français", async () => {
	for (const locale of ["en", "fr"] as const) {
		const copy = await load(locale);
		for (const term of QUALITY_GLOSSARY_TERMS) {
			assert.ok(copy.terms[term]?.title, `${locale}: titre de ${term}`);
			assert.ok(copy.terms[term]?.text, `${locale}: texte de ${term}`);
		}
		for (const group of Object.keys(QUALITY_GLOSSARY_GROUPS)) {
			assert.ok(copy.groups[group]?.title, `${locale}: groupe ${group}`);
		}
		assert.deepEqual(
			Object.keys(copy.terms).sort(),
			[...QUALITY_GLOSSARY_TERMS].sort(),
			`${locale}: aucun terme orphelin`,
		);
	}
});

test("les ancres sont uniques et la page est déclarée sans SEO", () => {
	const ids = [
		...QUALITY_GLOSSARY_TERMS,
		...Object.keys(QUALITY_GLOSSARY_GROUPS),
	];
	assert.equal(new Set(ids).size, ids.length);
	assert.deepEqual(SITE_PAGES["quality-glossary"], {
		category: "technicalFlow",
	});
});

test("le moteur de passe et le modèle de PR ne pointent que sur des ancres existantes", async () => {
	const engine = await readFile("scripts/agent-pass-triage.py", "utf8");
	const template = await readFile(".github/PULL_REQUEST_TEMPLATE.md", "utf8");
	assert.ok(engine.includes(`GLOSSARY = "${qualityGlossaryUrl()}"`));
	const anchors = [
		...engine.matchAll(/help_link\('([a-z0-9-]+)'/g),
		...template.matchAll(/quality-glossary#([a-z0-9-]+)/g),
	].map((match) => match[1]);
	assert.ok(anchors.length >= 5, "liens attendus dans le moteur et le modèle");
	for (const anchor of anchors) {
		assert.ok(
			(QUALITY_GLOSSARY_TERMS as string[]).includes(anchor),
			`ancre inconnue : ${anchor}`,
		);
	}
});

test("le moteur imprime des liens Slack et Markdown qui valident le contrat", () => {
	const run = (style: string) =>
		execFileSync(
			"python3",
			[
				"-I",
				"-c",
				`import importlib.util,sys;s=importlib.util.spec_from_file_location('t','scripts/agent-pass-triage.py');m=importlib.util.module_from_spec(s);s.loader.exec_module(m);print(m.help_link('porte-qualite','${style}'))`,
			],
			{ encoding: "utf8" },
		).trim();
	assert.equal(run("markdown"), `[?](${qualityGlossaryUrl("porte-qualite")})`);
	assert.equal(run("slack"), `<${qualityGlossaryUrl("porte-qualite")}|?>`);
});
