/** Filter facets of the compliance references, keyed by the reference name (same in FR and EN). */
export const complianceRoles = ["ciso", "dpo", "engineering", "risk"] as const;
export const complianceDomains = [
	"governance",
	"privacy",
	"resilience",
	"ai",
	"appsec",
	"threat",
	"financial",
] as const;
export const complianceJurisdictions = [
	"eu",
	"fr",
	"uk",
	"us",
	"international",
] as const;

export type ComplianceRole = (typeof complianceRoles)[number];
export type ComplianceDomain = (typeof complianceDomains)[number];
export type ComplianceJurisdiction = (typeof complianceJurisdictions)[number];
export type ComplianceTags = {
	roles: ComplianceRole[];
	domains: ComplianceDomain[];
	jurisdiction: ComplianceJurisdiction;
};

export const complianceTags: Record<string, ComplianceTags> = {
	DORA: {
		roles: ["ciso", "risk"],
		domains: ["resilience", "financial"],
		jurisdiction: "eu",
	},
	"RGPD / GDPR": {
		roles: ["dpo", "ciso"],
		domains: ["privacy"],
		jurisdiction: "eu",
	},
	NIS2: {
		roles: ["ciso", "risk"],
		domains: ["governance", "resilience"],
		jurisdiction: "eu",
	},
	"AI Act": {
		roles: ["dpo", "risk", "engineering"],
		domains: ["ai"],
		jurisdiction: "eu",
	},
	CRA: {
		roles: ["engineering", "ciso"],
		domains: ["appsec"],
		jurisdiction: "eu",
	},
	"ISO/IEC 27001 · 27002 · 27005": {
		roles: ["ciso", "risk"],
		domains: ["governance"],
		jurisdiction: "international",
	},
	"ISO/IEC 27701 · 27017 · 27018": {
		roles: ["dpo", "ciso"],
		domains: ["privacy"],
		jurisdiction: "international",
	},
	"ISO 22301 · ISO/IEC 27035": {
		roles: ["ciso", "risk"],
		domains: ["resilience"],
		jurisdiction: "international",
	},
	"ISO/IEC 42001 · 23894": {
		roles: ["risk", "engineering"],
		domains: ["ai"],
		jurisdiction: "international",
	},
	"NIST CSF / AI RMF / SSDF": {
		roles: ["ciso", "engineering"],
		domains: ["governance", "ai", "appsec"],
		jurisdiction: "us",
	},
	"CIS Controls": {
		roles: ["ciso", "engineering"],
		domains: ["governance"],
		jurisdiction: "international",
	},
	"OWASP SAMM / ASVS": {
		roles: ["engineering"],
		domains: ["appsec"],
		jurisdiction: "international",
	},
	"MITRE ATT&CK / ATLAS": {
		roles: ["engineering", "ciso"],
		domains: ["threat", "ai"],
		jurisdiction: "international",
	},
	"PCI DSS": {
		roles: ["ciso", "engineering"],
		domains: ["financial"],
		jurisdiction: "international",
	},
	"SOC 2": {
		roles: ["ciso", "risk"],
		domains: ["governance"],
		jurisdiction: "us",
	},
	"CNIL / AIPD": { roles: ["dpo"], domains: ["privacy"], jurisdiction: "fr" },
	"ANSSI / SecNumCloud": {
		roles: ["ciso"],
		domains: ["governance"],
		jurisdiction: "fr",
	},
	ACPR: { roles: ["risk"], domains: ["financial"], jurisdiction: "fr" },
	PRA: { roles: ["risk"], domains: ["financial"], jurisdiction: "uk" },
	EIOPA: { roles: ["risk"], domains: ["financial"], jurisdiction: "eu" },
};

export type ComplianceFilter = {
	role: ComplianceRole | "all";
	domain: ComplianceDomain | "all";
	jurisdiction: ComplianceJurisdiction | "all";
};

export function matchesCompliance(
	name: string,
	filter: ComplianceFilter,
): boolean {
	const tags = complianceTags[name];
	// An untagged reference stays visible only while no filter is set.
	if (!tags)
		return (
			filter.role === "all" &&
			filter.domain === "all" &&
			filter.jurisdiction === "all"
		);
	return (
		(filter.role === "all" || tags.roles.includes(filter.role)) &&
		(filter.domain === "all" || tags.domains.includes(filter.domain)) &&
		(filter.jurisdiction === "all" || tags.jurisdiction === filter.jurisdiction)
	);
}
