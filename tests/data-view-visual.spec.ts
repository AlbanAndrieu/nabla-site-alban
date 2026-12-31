import { expect, type Locator, test } from "@playwright/test";

async function expectReadable(locator: Locator, minimum = 4.5) {
	const ratio = await locator.evaluate((element) => {
		const style = getComputedStyle(element);
		function luminance(color: string) {
			const channels = color.match(/rgba?\((\d+)[, ]+(\d+)[, ]+(\d+)/);
			if (!channels) throw new Error(`Invalid color: ${color}`);
			const linear = channels.slice(1).map((channel) => {
				const value = Number(channel) / 255;
				return value <= 0.04045
					? value / 12.92
					: ((value + 0.055) / 1.055) ** 2.4;
			});
			return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
		}
		const first = luminance(style.color);
		const second = luminance(style.backgroundColor);
		return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
	});
	expect(ratio).toBeGreaterThanOrEqual(minimum);
}

for (const prefix of ["", "/fr"] as const) {
	for (const theme of ["light", "dark"] as const) {
		test(`security data views ${prefix || "en"} / ${theme}`, async ({
			page,
		}) => {
			await page.setViewportSize({ width: 320, height: 844 });
			await page.emulateMedia({
				colorScheme: theme === "light" ? "dark" : "light",
			});
			await page.addInitScript((selected) => {
				localStorage.setItem("site-theme-preference", selected);
			}, theme);
			await page.goto(`${prefix}/security/atlas/models`);
			await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
			const search = page.locator('main input[type="search"]').first();
			await expect(search).toBeVisible();
			await expectReadable(search);
			expect((await search.boundingBox())?.height).toBeGreaterThanOrEqual(44);
			await page.keyboard.press("Tab");
			await search.focus();
			expect(
				await search.evaluate((el) => getComputedStyle(el).outlineWidth),
			).toBe("3px");

			const models = page.locator(
				'[aria-labelledby="cyber-matrix-heading"] button[aria-pressed]',
			);
			await expect(models.first()).toBeVisible();
			await models.last().click();
			await expect(models.last()).toHaveAttribute("aria-pressed", "true");
			await expectReadable(models.last());
			await expect(
				page.locator('[aria-labelledby="cyber-radar-heading"] svg[role="img"]'),
			).toBeVisible();
			const access = page
				.locator("select")
				.filter({ has: page.locator('option[value="permissive"]') });
			await access.selectOption("permissive");
			await expect(access).toHaveValue("permissive");
			await expectReadable(access);

			const benchmarks = page.locator(
				'[aria-labelledby="cyber-benchmarks"] [role="region"]',
			);
			await expect(benchmarks).toBeVisible();
			await expectReadable(benchmarks.locator("thead th").first());
			await expect(benchmarks).toHaveAttribute("tabindex", "0");
			expect(
				await benchmarks.evaluate((el) => el.scrollWidth > el.clientWidth),
			).toBe(true);
			expect(
				await page.evaluate(() => document.documentElement.scrollWidth),
			).toBeLessThanOrEqual(321);

			await page.goto(`${prefix}/security/risk-management`);
			const matrix = page.locator(
				'[role="region"][aria-labelledby="risk-matrix"]',
			);
			await expect(matrix.locator("td")).toHaveCount(25);
			for (const cell of await matrix.locator("td").all())
				await expectReadable(cell);
			await expect(matrix).toHaveAttribute("tabindex", "0");
			await matrix.focus();
			await page.keyboard.press("ArrowRight");
			await expect
				.poll(() => matrix.evaluate((el) => el.scrollLeft))
				.toBeGreaterThan(0);
			expect(
				await page.evaluate(() => document.documentElement.scrollWidth),
			).toBeLessThanOrEqual(321);
		});
	}
}
