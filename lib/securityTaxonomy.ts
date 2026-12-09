import catalogTaxonomy from "../data/security/catalog-taxonomy.json";

// Editorial vocabulary aligned with Backstage V2, not an inventory or evidence
// of installed versions, exposures or impact. Source commit is in the JSON.
export type CatalogCategory = keyof typeof catalogTaxonomy.categories;
export const catalogCategories = Object.keys(
	catalogTaxonomy.categories,
) as CatalogCategory[];
export const securityTopics = [
	"api",
	"identity",
	"crypto",
	"vulnerability",
	"threat",
	"governance",
] as const;
export type SecurityTopic = (typeof securityTopics)[number];
export type NewsCategory = CatalogCategory | SecurityTopic | "other";
export type SourceKind = "security" | "project";

export function isCatalogCategory(value: unknown): value is CatalogCategory {
	return (
		typeof value === "string" &&
		Object.hasOwn(catalogTaxonomy.categories, value)
	);
}

type Signal = { name: string; terms: string[]; domains: CatalogCategory[] };
const TECHNOLOGIES: Signal[] = [
	{
		name: "Azure API Management",
		terms: ["azure api management", "apim"],
		domains: ["network", "security"],
	},
	{
		name: "Microsoft Entra ID",
		terms: ["entra id", "entra-id", "azure active directory", "azure ad"],
		domains: ["security"],
	},
	{
		name: "Kubernetes",
		terms: ["kubernetes", "k8s"],
		domains: ["infrastructure"],
	},
	{
		name: "Talos",
		terms: ["talos linux", "talos os"],
		domains: ["infrastructure"],
	},
	{
		name: "Docker",
		terms: ["docker", "containerd"],
		domains: ["infrastructure"],
	},
	{ name: "Traefik", terms: ["traefik"], domains: ["network"] },
	{
		name: "Cloudflare",
		terms: ["cloudflare"],
		domains: ["network", "security"],
	},
	{
		name: "pfSense",
		terms: ["pfsense", "pf sense"],
		domains: ["network", "security"],
	},
	{ name: "TrueNAS", terms: ["truenas"], domains: ["infrastructure"] },
	{
		name: "ZFS",
		terms: ["openzfs", "zfs"],
		domains: ["data", "infrastructure"],
	},
	{ name: "PostgreSQL", terms: ["postgresql", "postgres"], domains: ["data"] },
	{ name: "Redis", terms: ["redis"], domains: ["data"] },
	{ name: "ClickHouse", terms: ["clickhouse"], domains: ["data"] },
	{ name: "Kafka", terms: ["apache kafka", "kafka"], domains: ["data"] },
	{ name: "OpenSearch", terms: ["opensearch"], domains: ["data"] },
	{ name: "Nginx", terms: ["nginx"], domains: ["network"] },
	{ name: "Grafana", terms: ["grafana"], domains: ["observability"] },
	{ name: "Prometheus", terms: ["prometheus"], domains: ["observability"] },
	{ name: "Loki", terms: ["grafana loki", "loki"], domains: ["observability"] },
	{ name: "Sentry", terms: ["sentry"], domains: ["observability"] },
	{ name: "LiteLLM", terms: ["litellm"], domains: ["ai"] },
	{ name: "Ollama", terms: ["ollama"], domains: ["ai"] },
	{
		name: "Langfuse",
		terms: ["langfuse", "langfuse-web", "langfuse-worker"],
		domains: ["ai"],
	},
	{ name: "Vaultwarden", terms: ["vaultwarden"], domains: ["security"] },
	{
		name: "DefectDojo",
		terms: ["defectdojo", "defectdojo-api"],
		domains: ["security"],
	},
	{ name: "FreshRSS", terms: ["freshrss"], domains: ["productivity"] },
	{ name: "Next.js", terms: ["next.js", "nextjs"], domains: ["development"] },
	{ name: "React", terms: ["react", "reactjs"], domains: ["development"] },
	{
		name: "GitHub Actions",
		terms: ["github actions"],
		domains: ["development"],
	},
	{
		name: "FastAPI",
		terms: ["fastapi", "fastapi-sample"],
		domains: ["development"],
	},
	{
		name: "Nexus",
		terms: ["sonatype nexus", "nexus repository"],
		domains: ["development"],
	},
	{ name: "Keycloak", terms: ["keycloak"], domains: ["security"] },
	{ name: "YubiKey", terms: ["yubikey", "yubico"], domains: ["security"] },
	{ name: "CrowdSec", terms: ["crowdsec"], domains: ["security"] },
	{
		name: "Dependency-Track",
		terms: ["dependency-track", "dependency track"],
		domains: ["security"],
	},
	{ name: "OpenClaw", terms: ["openclaw"], domains: ["ai"] },
	{ name: "Open WebUI", terms: ["open webui", "openwebui"], domains: ["ai"] },
	{ name: "n8n", terms: ["n8n"], domains: ["automation"] },
	{
		name: "Home Assistant",
		terms: ["home assistant", "homeassistant"],
		domains: ["automation", "iot"],
	},
	{ name: "Immich", terms: ["immich"], domains: ["media"] },
	{ name: "Jellyfin", terms: ["jellyfin"], domains: ["media"] },
	{ name: "Sonoff", terms: ["sonoff", "sonoff-zigbee"], domains: ["iot"] },
	{ name: "NetBox", terms: ["netbox"], domains: ["infrastructure"] },
	{ name: "APISIX", terms: ["apisix"], domains: ["network"] },
	{ name: "Dockhand", terms: ["dockhand"], domains: ["operations"] },
	{
		name: "Paperless-ngx",
		terms: ["paperless-ngx"],
		domains: ["productivity"],
	},
];

const patternFor = (term: string) =>
	new RegExp(
		"(^|[^a-z0-9])" +
			term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") +
			"(?=$|[^a-z0-9])",
		"i",
	);

const signals = TECHNOLOGIES.map((signal) => ({
	...signal,
	patterns: signal.terms.map(patternFor),
}));

export function technologyNames(text: string): string[] {
	return signals
		.filter(({ patterns }) => patterns.some((pattern) => pattern.test(text)))
		.map(({ name }) => name);
}

const domainRules: Partial<Record<CatalogCategory, RegExp>> = {
	ai: /\b(ai|ia|llm|genai|generative ai|artificial intelligence|machine learning|prompt injection|mcp|gpu|nvidia|pytorch)\b/i,
	automation:
		/\b(workflow automation|home automation|domotique|automatisation)\b/i,
	data: /\b(database|databases|data storage|s3 storage|base de données|sql injection|backup|sauvegarde)\b/i,
	development:
		/\b(python|npm|node\.js|typescript|javascript|github|gitlab|ci\/cd|supply.chain|dependency|software development|sbom|sast|dast)\b/i,
	infrastructure:
		/\b(azure|aws|cloud|linux|terraform|ansible|hypervisor|virtualization|container)\b/i,
	iot: /\b(iot|zigbee|z-wave|enocean|smart home|objet connecté)\b/i,
	media: /\b(media server|photo management|streaming media)\b/i,
	network:
		/\b(network|networking|dns|firewall|vpn|proxy|router|réseau|pare-feu|tls|ssh|sftp|ftps)\b/i,
	observability:
		/\b(observability|monitoring|opentelemetry|telemetry|logging|observabilité|télémétrie)\b/i,
	operations:
		/\b(incident management|disaster recovery|finops|operations|business continuity|continuité d'activité)\b/i,
	productivity:
		/\b(document management|rss reader|collaboration|email client)\b/i,
	security:
		/\b(security|cybersécurité|cybersecurity|sécurité|siem|xdr|edr|ctem|pentest|threat intelligence)\b/i,
};
const topicRules: Record<SecurityTopic, RegExp> = {
	api: /\b(apim|api management|api gateway|api security|apisix|sécurité des api)\b/i,
	identity:
		/\b(entra(?:[ -]id)?|azure ad|azure active directory|oauth|oidc|saml|identity|iam|jwt|keycloak|vaultwarden|fido2|passkey|identité)\b/i,
	crypto:
		/\b(cryptography|cryptographic|cryptographie|chiffrement|encryption|post.quantum|pqc|tls|ssh|sftp|ftps|pki|yubikey|certificate|certificat)\b/i,
	vulnerability:
		/\b(cve-\d{4}-\d+|vulnerability|vulnerabilities|vulnérabilité|zero.day|patch|security fixes?|security advisory|correctif de sécurité|avis de sécurité|exploit(?:ed|ation)?|kev|epss|cvss)\b/i,
	threat:
		/\b(ransomware|malware|phishing|incident|breach|threat|menace|rançongiciel|hameçonnage)\b/i,
	governance:
		/\b(dora|nis2|gdpr|rgpd|iso[ -]27001|ai act|compliance|conformité|governance|gouvernance|risk management)\b/i,
};

type Article = {
	title: string;
	summary?: string;
	technologies?: string[];
	sourceCategory?: CatalogCategory;
	sourceKind?: SourceKind;
};

export function classifyNews(article: Article): {
	domains: (CatalogCategory | "other")[];
	topics: SecurityTopic[];
} {
	const corpus = [
		article.title,
		article.summary ?? "",
		...(article.technologies ?? []),
	].join(" ");
	const domains = new Set<CatalogCategory>();
	for (const tag of article.technologies ?? []) {
		if (isCatalogCategory(tag)) domains.add(tag);
		if (tag === "talos") domains.add("infrastructure");
		if (tag === "nexus") domains.add("development");
	}
	for (const signal of signals) {
		if (
			(article.technologies ?? []).some(
				(name) => name.toLowerCase() === signal.name.toLowerCase(),
			) ||
			signal.patterns.some((pattern) => pattern.test(corpus))
		)
			for (const category of signal.domains) domains.add(category);
	}
	for (const category of catalogCategories)
		if (domainRules[category]?.test(corpus)) domains.add(category);
	const topics = securityTopics.filter((topic) =>
		topicRules[topic].test(corpus),
	);
	if (topics.includes("api")) domains.add("network");
	if (topics.length) domains.add("security");
	// An explicit project subscription is itself editorial context (e.g. "v2.0").
	// General news feeds remain a fallback, not an assertion of service impact.
	if (
		(article.sourceKind === "project" || !domains.size) &&
		isCatalogCategory(article.sourceCategory)
	)
		domains.add(article.sourceCategory);
	return {
		domains: domains.size
			? catalogCategories.filter((category) => domains.has(category))
			: ["other"],
		topics,
	};
}

export function newsCategories(article: Article): NewsCategory[] {
	const { domains, topics } = classifyNews(article);
	return [...domains, ...topics];
}

/** Security digest keeps the existing sources; ordinary project releases stay in CTID.
 * Require a specific textual security signal, not source metadata or AI tags.
 */
export function isSecurityNews(article: Article): boolean {
	if (article.sourceKind !== "project") return true;
	return /\b(cve-\d{4}-\d{4,}|vulnerabilit(?:y|ies)|vulnérabilité|security (?:fix(?:es)?|patch(?:es)?|advisory|update|release|issue)|correctif de sécurité|ransomware|actively exploited|remote code execution|zero.day)\b/i.test(
		article.title + " " + (article.summary ?? ""),
	);
}
