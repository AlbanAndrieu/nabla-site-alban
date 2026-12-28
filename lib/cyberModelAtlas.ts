export const cyberAxes = [
	"vulnerability",
	"remediation",
	"intelligence",
	"soc",
	"governance",
	"validation",
] as const;
export type CyberAxis = (typeof cyberAxes)[number];
export type EvidenceLevel = "declared" | "evaluated";
export type Access = "restricted" | "open-weights" | "permissive";
export type AccessFilter = Access | "all" | "local";
export type CyberModel = {
	id: string;
	name: string;
	provider: string;
	scope: "specialized" | "general";
	access: Access;
	license: string;
	licenseSource: string;
	source: string;
	domains: {
		axis: CyberAxis;
		level: EvidenceLevel;
		evidence: string;
		source: string;
	}[];
	forecastScoreAvailable: boolean | null;
};

export const quadrants = [
	"focusedEvaluated",
	"broadEvaluated",
	"focusedDocumented",
	"broadDocumented",
] as const;
export type Quadrant = (typeof quadrants)[number];

export function evidenceCoverage(model: CyberModel) {
	return {
		documented: model.domains.length,
		evaluated: model.domains.filter((domain) => domain.level === "evaluated")
			.length,
	};
}

export function quadrant(model: CyberModel): Quadrant {
	const { documented, evaluated } = evidenceCoverage(model);
	if (evaluated >= 2)
		return documented >= 4 ? "broadEvaluated" : "focusedEvaluated";
	return documented >= 4 ? "broadDocumented" : "focusedDocumented";
}

export function matchesAccess(model: CyberModel, filter: string) {
	return (
		filter === "all" ||
		(filter === "local"
			? model.access !== "restricted"
			: model.access === filter)
	);
}

export function pointOnRadar(index: number, level: number) {
	const angle = (index / cyberAxes.length) * Math.PI * 2 - Math.PI / 2;
	const radius = 72 * level;
	return {
		x: 180 + Math.cos(angle) * radius,
		y: 180 + Math.sin(angle) * radius,
	};
}
