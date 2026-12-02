import { expect, test } from "@playwright/test";

test("compliance references filter by jurisdiction and role, then reset", async ({ page }) => {
	await page.goto("/fr/security/compliance");
	const links = page.locator("main .resource-list a");
	await expect(links).toHaveCount(20);
	// Retry the first choice until hydration has wired the select.
	await expect(async () => {
		await page.getByRole("combobox", { name: "Juridiction", exact: true }).selectOption("fr");
		await expect(links).toHaveCount(3, { timeout: 1_000 });
	}).toPass();
	await expect(page.getByText("3 références")).toBeVisible();
	await page.getByRole("combobox", { name: "Rôle", exact: true }).selectOption("dpo");
	await expect(links).toHaveText(["CNIL / AIPD"]);
	await page.getByRole("combobox", { name: "Domaine", exact: true }).selectOption("ai");
	await expect(page.getByText("Aucune référence ne correspond à ces filtres.")).toBeVisible();
	await page.getByRole("button", { name: "Réinitialiser les filtres" }).click();
	await expect(links).toHaveCount(20);
});
