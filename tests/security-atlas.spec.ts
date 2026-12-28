import { expect, test } from "@playwright/test";

for (const { prefix, title, query, type, tool, category, categoryLabel } of [
	{ prefix: "", title: "Cybersecurity Atlas", query: "Search", type: "Type", tool: "Specialized tools", category: "Network, SSE and browser", categoryLabel: "Category / family" },
	{ prefix: "/fr", title: "Atlas de cybersécurité", query: "Rechercher", type: "Type", tool: "Outils spécialisés", category: "Réseau, SSE et navigateur", categoryLabel: "Catégorie / famille" },
]) {
	test(`Atlas catalogue is usable on mobile (${prefix || "en"})`, async ({ page }) => {
		await page.setViewportSize({ width: 320, height: 640 });
		await page.goto(`${prefix}/security/atlas`);
		await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
		await expect(page.getByRole("link", { name: "CC BY 4.0" })).toBeVisible();
		await page.getByLabel(type, { exact: true }).selectOption({ label: tool });
		await page.getByLabel(categoryLabel, { exact: true }).selectOption({ label: category });
		await page.getByLabel(query, { exact: true }).fill("zeek");
		await expect(page.getByRole("link", { name: "Zeek", exact: true })).toBeVisible();
		await expect(page.getByRole("link", { name: "Zeek", exact: true })).toHaveAttribute("href", /security\.atlases\.dev\//);
	});
}
