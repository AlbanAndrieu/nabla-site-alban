import { SITE_ORIGIN } from "@/lib/socialMetadata";

/**
 * Définitions des preuves, passes et portes (page /quality-glossary). Les ancres sont
 * un contrat : les rapports du moteur de passe, les descriptions de PR et les messages
 * Slack pointent dessus par `#<ancre>` ; ne jamais en renommer une sans migrer ces liens.
 */
export const QUALITY_GLOSSARY_GROUPS = {
	levels: ["l0", "l1", "l2", "l3", "preuve-l3"],
	pass: ["passe", "verdict", "statuts"],
	doors: ["porte-qualite", "porte-fusion", "rayon-impact"],
} as const;

export type QualityGlossaryGroup = keyof typeof QUALITY_GLOSSARY_GROUPS;
export type QualityGlossaryTerm =
	(typeof QUALITY_GLOSSARY_GROUPS)[QualityGlossaryGroup][number];

export const QUALITY_GLOSSARY_TERMS = Object.values(
	QUALITY_GLOSSARY_GROUPS,
).flat() as QualityGlossaryTerm[];

/** URL absolue d'une définition, pour un « ? » placé hors du site (PR, Slack, rapport). */
export function qualityGlossaryUrl(
	term?: QualityGlossaryTerm,
	locale: "en" | "fr" = "fr",
): string {
	const base = `${SITE_ORIGIN}${locale === "fr" ? "/fr" : ""}/quality-glossary`;
	return term ? `${base}#${term}` : base;
}
