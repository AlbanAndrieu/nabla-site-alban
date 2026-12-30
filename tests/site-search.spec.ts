import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const locale of ["en", "fr"] as const) {
	for (const width of [320, 390]) {
		test(`recherche privée ${locale}, ${width}px`, async ({ page }) => {
			await page.setViewportSize({ width, height: 800 });
			// Sans transition : axe lirait sinon des couleurs intermédiaires au changement de thème.
			await page.emulateMedia({ reducedMotion: "reduce" });
			const urls: string[] = [];
			page.on("request", (request) => urls.push(request.url()));
			await page.goto(locale === "fr" ? "/fr" : "/");
			expect(urls.some((url) => url.includes("/api/site-search/"))).toBe(false);
			const trigger = page.getByRole("button", {
				name: locale === "fr" ? "Rechercher dans le site" : "Search this site",
			});
			await trigger.focus();
			await page.keyboard.press("Control+k");
			const dialog = page.getByRole("dialog");
			const input = dialog.getByRole("searchbox");
			await expect(input).toBeFocused();
			await input.fill(locale === "fr" ? "securite" : "security");
			const result = dialog
				.getByRole("link", { name: locale === "fr" ? /Sécurité/ : /Security/ })
				.first();
			await expect(result).toBeVisible();
			await expect(result).toHaveAttribute(
				"href",
				locale === "fr" ? /^\/fr\// : /^\/(?!fr\/)/,
			);
			await input.fill("requetepriveeunique");
			await expect(dialog.getByRole("status")).toContainText(
				locale === "fr" ? "Aucun résultat" : "No results",
			);
			expect(urls.some((url) => url.includes("requetepriveeunique"))).toBe(
				false,
			);
			for (const theme of ["light", "dark"]) {
				await page.evaluate(
					(value) => document.documentElement.setAttribute("data-theme", value),
					theme,
				);
				const audit = await new AxeBuilder({ page })
					.include("dialog")
					.analyze();
				expect(audit.violations).toEqual([]);
			}
			expect(
				await dialog.evaluate(
					(element) => element.scrollWidth <= element.clientWidth,
				),
			).toBe(true);
			await page.keyboard.press("Escape");
			await expect(dialog).not.toBeVisible();
			await expect(trigger).toBeFocused();
		});
	}
}

test("échec de l’index distinct du résultat vide et reprise", async ({
	page,
}) => {
	await page.route("**/api/site-search/en", (route) =>
		route.fulfill({ status: 503 }),
	);
	await page.goto("/");
	await page.getByRole("button", { name: "Search this site" }).click();
	await expect(page.getByRole("status")).toContainText("Index unavailable");
	await page.unroute("**/api/site-search/en");
	await page.getByRole("button", { name: "Retry" }).click();
	await expect(page.getByRole("status")).toContainText("Enter words");
});
