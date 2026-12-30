import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const localizedRoutePairs = [
	["/", "/fr"],
	["/contact", "/fr/contact"],
	["/policy", "/fr/policy"],
	["/security", "/fr/security"],
	["/security/atlas", "/fr/security/atlas"],
	["/security/atlas/models", "/fr/security/atlas/models"],
	["/architecture", "/fr/architecture"],
	["/truenas", "/fr/truenas"],
	["/nabla", "/fr/nabla"],
	["/ai", "/fr/ai"],
	["/expertise", "/fr/expertise"],
	["/security/ciso", "/fr/security/ciso"],
	["/security/ctid", "/fr/security/ctid"],
	["/security/ctem", "/fr/security/ctem"],
	["/security/risk-management", "/fr/security/risk-management"],
	["/security/methodology", "/fr/security/methodology"],
	["/security/compliance", "/fr/security/compliance"],
	["/security/dsomm", "/fr/security/dsomm"],
	["/security/lexique", "/fr/security/lexique"],
	["/security/yubikey", "/fr/security/yubikey"],
	["/cv", "/fr/cv"],
	["/jm", "/fr/jm"],
	["/quality-glossary", "/fr/quality-glossary"],
] as const;

function formatViolations(
	violations: Awaited<ReturnType<AxeBuilder["analyze"]>>["violations"],
): string {
	return violations
		.map((violation) => {
			const nodes = violation.nodes.slice(0, 4).map((node) => {
				const message = [...node.any, ...node.all, ...node.none]
					.map((check) => check.message)
					.filter(Boolean)
					.join("; ");
				return `${node.target.join(" ")} => ${message}`;
			});
			const overflow =
				violation.nodes.length > 4
					? ` (+${violation.nodes.length - 4} more)`
					: "";

			return `${violation.id} [${violation.impact ?? "unknown"}] ${violation.help} :: ${nodes.join(" | ")}${overflow}`;
		})
		.join("\n");
}

test.describe("axe accessibility audit EN/FR", () => {
	for (const [englishRoute, frenchRoute] of localizedRoutePairs) {
		for (const route of [englishRoute, frenchRoute]) {
			test(`${route} has no WCAG A/AA axe violations`, async ({ page }) => {
				await page.emulateMedia({ reducedMotion: "reduce" });
				await page.goto(route, { waitUntil: "domcontentloaded" });
				await expect(page.locator("main#main-content")).toHaveCount(1);
				if (route.includes("/security/yubikey")) {
					await expect(page.locator(".react-flow")).toBeVisible();
				}

				const results = await new AxeBuilder({ page })
					.withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
					.analyze();

				if (results.violations.length > 0) {
					throw new Error(formatViolations(results.violations));
				}
			});
		}
	}
});
