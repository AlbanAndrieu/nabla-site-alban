/** Illustrative ordinal matrix, not a probability or a universal risk standard. */
export const RISK_LEVELS = [1, 2, 3, 4, 5] as const;
export type RiskLevel = (typeof RISK_LEVELS)[number];
export type RiskBand = "low" | "moderate" | "high" | "critical";

export function illustrativeRisk(likelihood: RiskLevel, impact: RiskLevel) {
	const score = likelihood * impact;
	const band: RiskBand =
		score >= 17
			? "critical"
			: score >= 10
				? "high"
				: score >= 5
					? "moderate"
					: "low";
	return { score, band };
}
