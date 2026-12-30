/** Public editorial taxonomy. No Notion identifiers, runtime or private data. */
export const METHODOLOGY_GROUPS = [
	{
		id: "governance",
		methods: [
			{
				id: "csf",
				href: "https://www.nist.gov/publications/nist-cybersecurity-framework-csf-20",
			},
			{ id: "iso27001", href: "https://www.iso.org/standard/27001" },
			{
				id: "threeLines",
				href: "https://www.theiia.org/en/resources/statements-of-position",
			},
			{
				id: "risk",
				href: "https://cyber.gouv.fr/securisation/analyse-des-risques/methode-ebios-rm/",
				page: "security/risk-management",
			},
		],
	},
	{
		id: "exposure",
		methods: [
			{
				id: "cis",
				href: "https://www.cisecurity.org/controls/implementation-groups",
			},
			{
				id: "ctem",
				href: "https://ctem.org/docs/stages/",
				page: "security/ctem",
			},
		],
	},
	{
		id: "appsec",
		methods: [
			{ id: "samm", href: "https://owaspsamm.org/model/" },
			{
				id: "dsomm",
				href: "https://dsomm.owasp.org/usage/",
				page: "security/dsomm",
			},
			{ id: "ssdf", href: "https://csrc.nist.gov/pubs/sp/800/218/final" },
			{ id: "asvs", href: "https://owasp.org/projects/asvs/" },
			{ id: "wstg", href: "https://wstg.owasp.org/" },
		],
	},
	{
		id: "operations",
		methods: [
			{ id: "attack", href: "https://attack.mitre.org/detectionstrategies/" },
			{ id: "incident", href: "https://csrc.nist.gov/pubs/sp/800/61/r3/final" },
			{ id: "continuity", href: "https://www.iso.org/standard/22301" },
		],
	},
	{
		id: "enablement",
		methods: [
			{
				id: "champions",
				href: "https://github.com/c0rdis/security-champions-playbook",
			},
			{ id: "belts", href: "https://github.com/AppSecure-nrw/security-belts" },
			{ id: "dora", href: "https://dora.dev/guides/dora-metrics/" },
			{
				id: "ai",
				href: "https://www.nist.gov/itl/ai-risk-management-framework",
				page: "ai",
			},
			{ id: "mcp", href: "https://modelcontextprotocol.io/specification/" },
		],
	},
] as const;

export const CSF_FUNCTIONS = [
	"govern",
	"identify",
	"protect",
	"detect",
	"respond",
	"recover",
] as const;
export const METHODOLOGY_PHASES = ["baseline", "pilot", "standardize"] as const;

export type MethodologyMethod =
	(typeof METHODOLOGY_GROUPS)[number]["methods"][number];
export const METHODOLOGY_METHODS =
	METHODOLOGY_GROUPS.flatMap<MethodologyMethod>((group) => group.methods);

export function methodologyAnchor(id: MethodologyMethod["id"]) {
	return `method-${id}`;
}
