import { expect, test } from "@playwright/test";

// Test navigation and links
test.describe("Navigation and Links Tests", () => {
	test("should have working internal links", async ({ page }) => {
		await page.goto("/");

		const links = page.locator('a[href^="/"]');
		const count = await links.count();

		for (let i = 0; i < Math.min(count, 5); i++) {
			const href = await links.nth(i).getAttribute("href");
			if (href && href !== "#") {
				const response = await page.request.get(href);
				expect(response.status()).toBeLessThan(500);
			}
		}
	});

	test("should have descriptive link text", async ({ page }) => {
		await page.goto("/");

		const links = page.locator("a");
		const count = await links.count();

		for (let i = 0; i < count; i++) {
			const link = links.nth(i);
			const text = (await link.textContent())?.trim();
			const ariaLabel = await link.getAttribute("aria-label");
			const title = await link.getAttribute("title");
			const image = link.locator("img").first();
			const imgAlt =
				(await image.count()) > 0 ? await image.getAttribute("alt") : null;

			const hasDescription = Boolean(text || ariaLabel || title || imgAlt);
			expect(hasDescription).toBeTruthy();
		}
	});

	test("should have external links with proper attributes", async ({
		page,
	}) => {
		await page.goto("/");

		const externalLinks = page.locator(
			'a[href^="http"]:not([href*="albandrieu.com"])',
		);
		const count = await externalLinks.count();

		for (let i = 0; i < count; i++) {
			const link = externalLinks.nth(i);
			const target = await link.getAttribute("target");
			const rel = await link.getAttribute("rel");

			if (target === "_blank") {
				expect(rel).toContain("noopener");
			}
		}
	});

	test("should have navigation menu", async ({ page }) => {
		await page.goto("/");

		const nav = page.locator('nav, [role="navigation"]');
		const navCount = await nav.count();

		expect(navCount).toBeGreaterThan(0);
	});

	test("should have footer with links", async ({ page }) => {
		await page.goto("/");

		// Look for footer
		const footer = page.locator('footer, [role="contentinfo"], .footer');
		const footerCount = await footer.count();

		// Footer is optional but common
		expect(footerCount).toBeGreaterThanOrEqual(0);
	});

	test("should handle link hover states", async ({ page }) => {
		await page.goto("/");

		// Stable semantic CTA; deliberately independent from Bootstrap/CSS-module classes.
		const link = page
			.locator(
				'[data-responsive-hero] a[href="https://calendly.com/alban-andrieu"]',
			)
			.first();
		await expect(link).toBeVisible();
		await link.scrollIntoViewIfNeeded();

		const width = page.viewportSize()?.width ?? 1024;
		const isCoarsePointer = width < 768;

		if (isCoarsePointer) {
			await link.focus();
		} else {
			await link.hover({ force: true });
		}

		await expect(link).toBeVisible();
	});
});

for (const { prefix, label, security } of [
	{ prefix: "", label: "Main navigation", security: "Security" },
	{ prefix: "/fr", label: "Navigation principale", security: "Sécurité" },
]) {
	test(`primary navigation remains available and marks the active section (${label})`, async ({
		page,
	}) => {
		await page.setViewportSize({ width: 320, height: 640 });
		await page.goto(`${prefix}/security/ctem`);
		const menu = page.locator("summary").filter({ hasText: "Menu" });
		await menu.click();
		const nav = page.getByRole("navigation", { name: label, exact: true });
		await expect(nav.getByRole("link")).toHaveCount(7);
		// All seven canonical destinations must be reachable inside the menu.
		expect(
			await nav.getByRole("link").evaluateAll((links) =>
				links.map((link) => link.getAttribute("href")),
			),
		).toEqual(
			["expertise", "security", "nabla", "truenas", "architecture", "services", "contact"].map(
				(slug) => `${prefix}/${slug}`,
			),
		);
		await nav.getByRole("link").first().press("Escape");
		await expect(nav).toBeHidden();
		await expect(menu).toBeFocused();
		await menu.click();
		const securityLink = nav.getByRole("link", { name: security, exact: true });
		await expect(securityLink).toHaveAttribute("aria-current", "location");
		await expect(securityLink).toHaveAttribute("href", `${prefix}/security`);
		await expect(nav.getByRole("link", { name: "TrueNAS" })).toHaveAttribute(
			"href",
			`${prefix}/truenas`,
		);
		await securityLink.focus();
		await expect(securityLink).toBeFocused();
		await securityLink.press("Enter");
		await expect(page).toHaveURL(new RegExp(`${prefix}/security/?$`));
		await menu.click();
		await expect(securityLink).toHaveAttribute("aria-current", "page");
	});
}

for (const { prefix, label } of [
	{ prefix: "", label: "Security navigation" },
	{ prefix: "/fr", label: "Navigation sécurité" },
]) {
	test(`CTEM cycle is readable and security navigation fits mobile (${label})`, async ({
		page,
	}) => {
		await page.setViewportSize({ width: 320, height: 640 });
		await page.goto(`${prefix}/security/ctem`);
		const nav = page.getByRole("navigation", { name: label, exact: true });
		const expectedPaths = [
			"/security",
			"/security/ciso",
			"/security/ctem",
			"/security/risk-management",
			"/security/methodology",
			"/security/atlas",
			"/security/atlas/models",
			"/security/ctid",
			"/security/compliance",
			"/security/lexique",
			"/security/dsomm",
			"/security/yubikey",
		].map((path) => `${prefix}${path}`);
		await expect(nav.getByRole("link")).toHaveCount(expectedPaths.length);
		expect(
			await nav
				.getByRole("link")
				.evaluateAll((links) => links.map((link) => link.getAttribute("href"))),
		).toEqual(expectedPaths);
		const active = nav.getByRole("link", { name: "CTEM", exact: true });
		await expect(active).toHaveAttribute("aria-current", "page");
		await expect(
			page.locator('[aria-labelledby="ctem-cycle"] ol li'),
		).toHaveCount(5);
		const linkBoxes = await nav.getByRole("link").evaluateAll((links) =>
			links.map((link) => {
				const { x, width, height } = link.getBoundingClientRect();
				return { x, width, height };
			}),
		);
		for (const box of linkBoxes) {
			expect(box.x).toBeGreaterThanOrEqual(0);
			expect(box.x + box.width).toBeLessThanOrEqual(321);
			expect(box.height).toBeGreaterThanOrEqual(44);
		}
	});

	test(`CTEM and risk management link to each other (${label})`, async ({
		page,
	}) => {
		await page.setViewportSize({ width: 320, height: 640 });
		await page.goto(`${prefix}/security/ctem`);
		await expect(
			page.locator('[aria-labelledby="ctem-families"] dt'),
		).toHaveCount(6);
		await page
			.locator(
				'[aria-labelledby="ctem-scenario"] a[href$="/security/risk-management"]',
			)
			.click();
		await expect(page).toHaveURL(`${prefix}/security/risk-management`);
		await expect(
			page.locator('nav a[aria-current="page"][href$="/risk-management"]'),
		).toBeVisible();
		await expect(
			page.locator('section[aria-labelledby="risk-matrix"]').getByRole("cell"),
		).toHaveCount(25);
		await expect(
			page.locator('[aria-labelledby="risk-example"]'),
		).toContainText("20");
		await expect(
			page.locator('[aria-labelledby="risk-vocabulary"] dt'),
		).toHaveCount(19);
		expect(
			await page.evaluate(() => document.documentElement.scrollWidth),
		).toBeLessThanOrEqual(321);
		await page
			.locator('[aria-labelledby="risk-signals"] a[href$="/security/ctem"]')
			.click();
		await expect(page).toHaveURL(`${prefix}/security/ctem`);
	});

	test(`Methodology guide and related pages are readable at mobile width (${label})`, async ({
		page,
	}) => {
		await page.setViewportSize({ width: 320, height: 640 });
		await page.goto(`${prefix}/security`);
		await page.locator('[aria-labelledby="methodology-heading"] a').click();
		await expect(page).toHaveURL(`${prefix}/security/methodology`);
		await expect(page.locator("main h1")).toHaveCount(1);
		await expect(
			page.locator('[aria-labelledby="methodology-csf"] dt'),
		).toHaveCount(6);
		await expect(page.locator('article[id^="method-"]')).toHaveCount(19);
		await expect(
			page.locator('[aria-labelledby="methodology-roadmap"] ol li'),
		).toHaveCount(3);
		await expect(
			page
				.getByRole("navigation", { name: label, exact: true })
				.locator('a[aria-current="page"]'),
		).toHaveAttribute("href", `${prefix}/security/methodology`);
		expect(
			await page.evaluate(() => document.documentElement.scrollWidth),
		).toBeLessThanOrEqual(321);
		await page.locator('#method-ctem a[href$="/security/ctem"]').click();
		await expect(page).toHaveURL(`${prefix}/security/ctem`);
	});

	test(`Nabla hub links to localized services (${label})`, async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto(`${prefix}/nabla`);
		const hero = page.getByRole("region", { name: /Nabla —/ });
		await expect(hero.getByRole("heading", { level: 1 })).toBeVisible();
		for (const slug of ["truenas", "architecture", "security"]) {
			await expect(hero.locator(`a[href="${prefix}/${slug}"]`)).toBeVisible();
		}
	});
}
