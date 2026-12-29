/** Editorial type of a news item: what to do with it, independent of its domain.
 * Deterministic fallback only; an AI decision from fastapi-sample may replace it later.
 */
export const newsTypes = ["vulnerability", "incident", "watch"] as const;
export type NewsType = (typeof newsTypes)[number];

// Advisory feeds publish vulnerabilities by construction, whatever the wording.
const ADVISORY_LINK =
	/^https:\/\/(?:cert\.cyber\.gouv\.fr\/(?:avis|alerte)\/|msrc\.microsoft\.com\/update-guide\/|security\.paloaltonetworks\.com\/|nodejs\.org\/en\/blog\/vulnerability\/|www\.kb\.cert\.org\/vuls\/|www\.exploit-db\.com\/exploits\/|github\.com\/advisories\/|kubernetes\.io\/docs\/reference\/issues-security\/)/i;
const VULNERABILITY_ID =
	/\b(?:CVE-\d{4}-\d{4,}|GHSA(?:-[23456789cfghjmpqrvwx]{4}){3})\b/i;
const INCIDENT =
	/\b(?:breach(?:ed)?|data leak|leaked|hacked|compromised|cyber.?attack|ransomware attack|extortion|stolen data|incident|fuite de données|piratage|cyberattaque|compromission|rançongiciel)\b/i;
const VULNERABILITY =
	/\b(?:vulnerabilit(?:y|ies)|vulnérabilités?|zero.day|security (?:advisory|update|fix(?:es)?|patch(?:es)?)|patch tuesday|actively exploited|remote code execution|avis de sécurité|correctif de sécurité|faille)\b/i;

export function newsType(article: {
	title: string;
	summary?: string;
	link?: string;
}): NewsType {
	const text = article.title + " " + (article.summary ?? "");
	// A precise identifier or advisory source wins over incident wording.
	if (ADVISORY_LINK.test(article.link ?? "") || VULNERABILITY_ID.test(text))
		return "vulnerability";
	if (INCIDENT.test(text)) return "incident";
	return VULNERABILITY.test(text) ? "vulnerability" : "watch";
}
