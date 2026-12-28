import { expect, test } from "@playwright/test";

const locales = [
	{
		prefix: "",
		title: "AI models for cybersecurity",
		access: "License / access",
		search: "Search models",
		radar: "Cybersecurity capability evidence radar",
		unknown: "Not documented",
		back: "Back to the Cybersecurity Atlas",
	},
	{
		prefix: "/fr",
		title: "Modèles IA pour la cybersécurité",
		access: "Licence / accès",
		search: "Rechercher un modèle",
		radar: "Radar des preuves de compétences cyber",
		unknown: "Non documenté",
		back: "Retour à l’Atlas de cybersécurité",
	},
] as const;

for (const copy of locales) {
	test(`Cyber Atlas filters, radar and sources (${copy.prefix || "en"})`, async ({
		page,
	}) => {
		await page.setViewportSize({ width: 320, height: 640 });
		await page.goto(`${copy.prefix}/security/atlas/models`);
		await expect(
			page.getByRole("heading", { name: copy.title, exact: true }),
		).toBeVisible();
		await expect(page.getByRole("link", { name: copy.back })).toHaveAttribute(
			"href",
			`${copy.prefix}/security/atlas`,
		);
		await expect(
			page.getByRole("heading", { name: "GPT-6.2 Cyber", exact: true }),
		).toBeVisible();
		const filter = page.getByLabel(copy.access, { exact: true });
		await filter.selectOption("local");
		await expect(
			page.getByRole("button", { name: /GPT-6.2 Cyber/ }),
		).toHaveCount(0);
		await expect(
			page.getByRole("button", { name: /Foundation-Sec-8B-Reasoning/ }),
		).toBeVisible();
		await page
			.getByRole("button", { name: /Foundation-Sec-8B-Reasoning/ })
			.click();
		await expect(
			page.getByRole("img", {
				name: `${copy.radar}: Foundation-Sec-8B-Reasoning`,
			}),
		).toBeVisible();
		await expect(page.getByText(copy.unknown, { exact: true })).toBeVisible();
		await filter.selectOption("permissive");
		await expect(
			page.getByRole("button", { name: /Qwen3.8-27B/ }),
		).toBeVisible();
		await expect(
			page.getByRole("button", { name: /Foundation-Sec/ }),
		).toHaveCount(0);
		await expect(page.getByRole("button", { name: /MiST-8B/ })).toBeVisible();
		await expect(
			page.getByRole("button", { name: /CyberPal 2.0-20B/ }),
		).toBeVisible();
		await page.getByRole("button", { name: /Qwen3.8-27B/ }).click();
		await expect(
			page.getByRole("img", { name: `${copy.radar}: Qwen3.8-27B` }),
		).toBeVisible();
		await expect(
			page.getByRole("row", { name: /CyberSOCEval — CTI reasoning/ }),
		).toBeVisible();
		await page
			.getByLabel(copy.search, { exact: true })
			.fill("no-such-model-xyz");
		await expect(
			page.getByRole("img", { name: new RegExp(copy.radar) }),
		).toHaveCount(0);
	});
}
