import { expect, test } from "@playwright/test";

for (const locale of ["fr", "en"] as const) {
	test(`CTEM loop and compact profile (${locale})`, async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.route("**/api/auth/session", (route) =>
			route.fulfill({
				json: { authenticated: true, email: "fixture@example.test" },
			}),
		);
		await page.route("**/api/homelab-access", (route) =>
			route.fulfill({ json: { trusted: true, mode: "public-readonly" } }),
		);
		await page.goto(locale === "fr" ? "/fr/security/ctem" : "/security/ctem");
		await expect(page.locator(".react-flow__node")).toHaveCount(5);
		await expect(page.locator(".react-flow__edge")).toHaveCount(5);
		await page
			.getByRole("button", {
				name: locale === "fr" ? "Exemple Homelab" : "Homelab example",
			})
			.click();
		await expect(page.locator(".react-flow__node").first()).toContainText(
			"Backstage",
		);
		await page
			.getByRole("button", {
				name: locale === "fr" ? "Mettre en pause" : "Pause animation",
			})
			.click();
		await expect(page.locator(".react-flow__edge.animated")).toHaveCount(0);
		const trigger = page.getByRole("button", {
			name: locale === "fr" ? "Profil : Connecté" : "Profile: Signed in",
		});
		await trigger.click();
		const panel = page.locator("#site-profile-panel");
		await expect(panel).toContainText("fixture@example.test");
		await expect(panel).toContainText("SERVICE");
		await expect(panel).not.toContainText(
			locale === "fr"
				? "Diagnostics et sondes privées autorisés"
				: "Private diagnostics and probes authorized",
		);
		await trigger.press("Escape");
		await expect(panel).toBeHidden();
		await expect(trigger).toBeFocused();
		const theme = page.locator("#theme-toggle-root button[aria-expanded]");
		await theme.click();
		await page.locator('#theme-options button[data-theme="dark"]').click();
		await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
		await expect(page.locator("body")).toHaveJSProperty("scrollWidth", 390);
	});
}
