import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import path from "node:path";

export type RouteVariant = { locale: string; path: string };

export type RouteReview = {
	template: string;
	review: "public-shell" | "manual";
	reason: string;
	variants: Array<{ locale: string; path: string | null; status: "NOT_RUN" }>;
};

export const UX_RECEPTION_MATRIX = {
	viewports: [320, 390, 768, 1024, 1440],
	themes: ["light", "dark", "auto"],
	systemThemes: ["light", "dark"],
	zoomPercent: [100, 200],
	minimum: {
		textContrast: 4.5,
		essentialGraphicsContrast: 3,
		nominalTargetPx: 44,
	},
	checks: [
		"contrast",
		"keyboard",
		"axe",
		"reflow",
		"navigation",
		"seo",
		"performance",
		"print",
		"reduced-motion",
	],
} as const;

// Only directory entries; never read page bodies, document metadata or private sources.
function walk(
	directory: string,
	visit: (segments: string[]) => void,
	segments: string[] = [],
	excludedTopDirectories: readonly string[] = [],
) {
	for (const entry of readdirSync(directory, { withFileTypes: true })) {
		if (
			entry.isSymbolicLink() ||
			entry.name.startsWith(".") ||
			(segments.length === 0 && excludedTopDirectories.includes(entry.name))
		)
			continue;
		const next = [...segments, entry.name];
		if (entry.isDirectory())
			walk(
				path.join(directory, entry.name),
				visit,
				next,
				excludedTopDirectories,
			);
		else if (entry.isFile()) visit(next);
	}
}

export function scanPageTemplates(root: string): string[] {
	const templates = new Set<string>();
	walk(path.join(root, "app"), (segments) => {
		if (!/^page\.(tsx?|jsx?)$/.test(segments.at(-1) ?? "")) return;
		const route = segments
			.slice(0, -1)
			.filter((segment) => !/^\([^)]*\)$/.test(segment));
		templates.add(`/${route.join("/")}`);
	});
	return [...templates].sort();
}

export function countLegacyHtml(root: string): number {
	let total = 0;
	walk(
		path.join(root, "public"),
		(segments) => {
			if (/\.html?$/i.test(segments.at(-1) ?? "")) total++;
		},
		[],
		["assets", "private", "protected"],
	);
	return total;
}

function sourceRevision(root: string) {
	try {
		const head = execFileSync("git", ["rev-parse", "--verify", "HEAD"], {
			cwd: root,
			encoding: "utf8",
			stdio: ["ignore", "pipe", "ignore"],
		}).trim();
		if (!/^[0-9a-f]{40}$/.test(head))
			return { head: null, workingTree: "unknown" };
		const status = execFileSync(
			"git",
			["status", "--porcelain", "--untracked-files=normal"],
			{ cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
		);
		return { head, workingTree: status.trim() ? "dirty" : "clean" };
	} catch {
		return { head: null, workingTree: "unknown" };
	}
}

export function buildUxRouteInventory({
	root,
	locales,
	publicPaths,
	manualReasons = {},
	legacyRedirectAliases = [],
}: {
	root: string;
	locales: readonly string[];
	publicPaths: ReadonlyMap<string, readonly RouteVariant[]>;
	manualReasons?: Record<string, string>;
	legacyRedirectAliases?: readonly string[];
}) {
	const templates = scanPageTemplates(root);
	const known = new Set(templates);
	const urls = new Set<string>();
	for (const [template, variants] of publicPaths) {
		if (!known.has(template))
			throw new Error(`Public catalog template missing: ${template}`);
		for (const variant of variants) {
			if (
				!locales.includes(variant.locale) ||
				!variant.path.startsWith("/") ||
				variant.path.startsWith("//") ||
				urls.has(variant.path)
			) {
				throw new Error(`Invalid or duplicate public route: ${template}`);
			}
			urls.add(variant.path);
		}
	}
	const routes: RouteReview[] = templates.map((template) => {
		const variants = publicPaths.get(template);
		if (variants) {
			return {
				template,
				review: "public-shell",
				reason: "catalogued-public-surface-only",
				variants: variants.map((variant) => ({
					...variant,
					status: "NOT_RUN",
				})),
			};
		}
		// Unknown templates, protected flows and dynamic params are never expanded into addresses.
		return {
			template,
			review: "manual",
			reason: manualReasons[template] ?? "requires-explicit-route-review",
			variants: (template.startsWith("/[locale]") ? locales : ["n/a"]).map(
				(locale) => ({ locale, path: null, status: "NOT_RUN" }),
			),
		};
	});
	return {
		schemaVersion: 1,
		source: sourceRevision(root),
		locales,
		reception: "NOT_RUN",
		matrix: UX_RECEPTION_MATRIX,
		routes,
		legacy: {
			htmlFileCount: countLegacyHtml(root),
			// Aliases are explicit source contracts, not verified remote redirects.
			declaredRedirectAliases: legacyRedirectAliases,
			review: "manual",
			status: "NOT_RUN",
			pathsFromDiskExposed: false,
		},
	};
}
