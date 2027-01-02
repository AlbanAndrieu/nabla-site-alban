import { expect, test, type Page } from "@playwright/test";

const PRIORITY_ROUTES = [
	"/",
	"/truenas",
	"/architecture",
	"/ai",
	"/contact",
	"/cv",
] as const;

const TOKEN_PAIRS = [
	["--ui-text-primary", "--ui-surface"],
	["--ui-text-primary", "--ui-surface-card"],
	["--ui-text-secondary", "--ui-surface"],
	["--ui-chrome-text", "--ui-chrome-surface"],
	["--ui-info-text", "--ui-info-surface"],
	["--ui-success-text", "--ui-success-surface"],
	["--ui-warning-text", "--ui-warning-surface"],
	["--ui-danger-text", "--ui-danger-surface"],
] as const;

type Theme = "light" | "dark";

function parseRgb(value: string): [number, number, number] {
	const match = value.match(/rgba?\((\d+)[, ]+(\d+)[, ]+(\d+)/);
	if (!match) throw new Error(`Expected rgb/rgba color, received: ${value}`);
	return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function relativeLuminance([red, green, blue]: [
	number,
	number,
	number,
]): number {
	const linear = [red, green, blue].map((channel) => {
		const value = channel / 255;
		return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
	});
	return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrastRatio(foreground: string, background: string): number {
	const foregroundLuminance = relativeLuminance(parseRgb(foreground));
	const backgroundLuminance = relativeLuminance(parseRgb(background));
	const lightest = Math.max(foregroundLuminance, backgroundLuminance);
	const darkest = Math.min(foregroundLuminance, backgroundLuminance);
	return (lightest + 0.05) / (darkest + 0.05);
}

async function selectThemePreference(
	page: Page,
	preference: Theme | "auto",
	colorScheme: Theme = "light",
) {
	await page.emulateMedia({ colorScheme });
	await page.addInitScript((selectedPreference) => {
		localStorage.setItem("site-theme-preference", selectedPreference);
	}, preference);
}

async function resolvedTokenPair(
	page: Page,
	foregroundToken: string,
	backgroundToken: string,
): Promise<{ foreground: string; background: string }> {
	return page.evaluate(
		({ foregroundToken: foreground, backgroundToken: background }) => {
			const probe = document.createElement("span");
			probe.style.color = `var(${foreground})`;
			probe.style.backgroundColor = `var(${background})`;
			probe.style.position = "fixed";
			probe.style.pointerEvents = "none";
			probe.style.opacity = "0";
			document.body.appendChild(probe);
			const style = getComputedStyle(probe);
			const result = {
				foreground: style.color,
				background: style.backgroundColor,
			};
			probe.remove();
			return result;
		},
		{ foregroundToken, backgroundToken },
	);
}

async function expectPriorityPageVisualContract(
	page: Page,
	route: (typeof PRIORITY_ROUTES)[number],
	expectedTheme: Theme,
) {
	await page.goto(route);
	await expect(page.locator("html")).toHaveAttribute(
		"data-theme",
		expectedTheme,
	);
	await expect(page.locator("main").first()).toBeVisible();

	const overflow = await page.evaluate(() => ({
		scrollWidth: document.documentElement.scrollWidth,
		clientWidth: document.documentElement.clientWidth,
	}));
	expect(
		overflow.scrollWidth,
		`${route} should not overflow horizontally in ${expectedTheme} mode`,
	).toBeLessThanOrEqual(overflow.clientWidth + 1);

	for (const [foregroundToken, backgroundToken] of TOKEN_PAIRS) {
		const colors = await resolvedTokenPair(
			page,
			foregroundToken,
			backgroundToken,
		);
		expect(
			contrastRatio(colors.foreground, colors.background),
			`${route} ${expectedTheme}: ${foregroundToken} on ${backgroundToken} must retain WCAG AA contrast`,
		).toBeGreaterThanOrEqual(4.5);
	}
}

test.describe("priority page light/dark visual contracts", () => {
	test.describe.configure({ mode: "serial" });

	for (const theme of ["light", "dark"] as const) {
		test(`priority pages retain semantic contrast in explicit ${theme} mode`, async ({
			page,
		}) => {
			await selectThemePreference(
				page,
				theme,
				theme === "light" ? "dark" : "light",
			);
			for (const route of PRIORITY_ROUTES) {
				await expectPriorityPageVisualContract(page, route, theme);
			}
		});
	}

	for (const colorScheme of ["light", "dark"] as const) {
		test(`auto preference follows the ${colorScheme} system scheme on priority pages`, async ({
			page,
		}) => {
			await selectThemePreference(page, "auto", colorScheme);
			for (const route of PRIORITY_ROUTES) {
				await expectPriorityPageVisualContract(page, route, colorScheme);
			}
		});
	}
});

// Scoped prose colors must not override the shared action variants.
for (const prefix of ["", "/fr"] as const) {
	for (const theme of ["light", "dark"] as const) {
		test(`${prefix}/truenas CTA contrast in ${theme} mode`, async ({
			page,
		}) => {
			await selectThemePreference(page, theme);
			await page.goto(`${prefix}/truenas`);
			await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
			for (const route of ["architecture", "services"]) {
				const link = page.locator(
					`.homelab-services-section a[href="${prefix}/${route}"]`,
				);
				await expect(link).toBeVisible();
				await expect(link).toHaveAttribute("data-ui-action", "");
				const colors = await link.evaluate((element) => {
					const style = getComputedStyle(element);
					return {
						foreground: style.color,
						background: style.backgroundColor,
					};
				});
				expect(
					contrastRatio(colors.foreground, colors.background),
					`${prefix}/truenas ${theme}: ${route} action must retain WCAG AA contrast`,
				).toBeGreaterThanOrEqual(4.5);
			}
		});
	}
}

// Check actual rendered elements, not only tokens, across the editorial security flow.
for (const { theme, system, prefix, breadcrumb, mainNav, securityNav } of [
	{
		theme: "light",
		system: "dark",
		prefix: "/fr",
		breadcrumb: "Fil d’Ariane",
		mainNav: "Navigation principale",
		securityNav: "Navigation sécurité",
	},
	{
		theme: "dark",
		system: "light",
		prefix: "",
		breadcrumb: "Breadcrumb",
		mainNav: "Main navigation",
		securityNav: "Security navigation",
	},
] as const) {
	test(`security links, cards and breadcrumbs retain contrast and context (${theme})`, async ({
		page,
	}) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.emulateMedia({ reducedMotion: "reduce" });
		await selectThemePreference(page, theme, system);
		await page.goto(`${prefix}/security`);
		await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
		const overview = page.locator('[aria-labelledby="methodology-heading"]');
		const cardColors = await overview.evaluate((card) => {
			const paragraph = card.querySelector("p");
			const link = card.querySelector("a");
			if (!paragraph || !link) throw new Error("Missing card content");
			return {
				background: getComputedStyle(card).backgroundColor,
				foreground: getComputedStyle(paragraph).color,
				link: getComputedStyle(link).color,
			};
		});
		expect(
			contrastRatio(cardColors.foreground, cardColors.background),
		).toBeGreaterThanOrEqual(4.5);
		expect(
			contrastRatio(cardColors.link, cardColors.background),
		).toBeGreaterThanOrEqual(4.5);

		const section = page.getByRole("navigation", {
			name: securityNav,
			exact: true,
		});
		await section.locator(`a[href="${prefix}/security/atlas/models"]`).click();
		await expect(page).toHaveURL(`${prefix}/security/atlas/models`);
		const selected = section.locator('a[aria-current="page"]');
		await expect(selected).toHaveCount(1);
		await expect(selected).toHaveAttribute(
			"href",
			`${prefix}/security/atlas/models`,
		);
		const menu = page.locator("header summary").filter({ hasText: "Menu" });
		await menu.click();
		const primary = page.getByRole("navigation", {
			name: mainNav,
			exact: true,
		});
		await expect(primary.locator('a[aria-current="location"]')).toHaveAttribute(
			"href",
			`${prefix}/security`,
		);
		await menu.click();
		const crumbs = page.getByRole("navigation", {
			name: breadcrumb,
			exact: true,
		});
		expect(
			await crumbs
				.getByRole("link")
				.evaluateAll((links) => links.map((link) => link.getAttribute("href"))),
		).toEqual([`${prefix}/security`, `${prefix}/security/atlas`]);
		const linkColors = await section.getByRole("link").evaluateAll((links) =>
			links.map((link) => {
				const style = getComputedStyle(link);
				return {
					foreground: style.color,
					background: style.backgroundColor,
					height: link.getBoundingClientRect().height,
				};
			}),
		);
		for (const link of linkColors) {
			expect(
				contrastRatio(link.foreground, link.background),
			).toBeGreaterThanOrEqual(4.5);
			expect(link.height).toBeGreaterThanOrEqual(44);
		}
		await page.keyboard.press("Tab");
		await selected.focus();
		await expect(selected).toBeFocused();
		const focus = await selected.evaluate((link) => ({
			outline: getComputedStyle(link).outlineWidth,
			underline: getComputedStyle(link).textDecorationLine,
		}));
		expect(Number.parseFloat(focus.outline)).toBeGreaterThanOrEqual(3);
		expect(focus.underline).toContain("underline");

		await section.locator(`a[href="${prefix}/security/methodology"]`).click();
		await expect(page).toHaveURL(`${prefix}/security/methodology`);
		const hero = page.locator(".ciso-hero");
		await expect(hero).toBeVisible();
		const heroColors = await hero.evaluate((element) => {
			const heading = element.querySelector("h1");
			if (!heading) throw new Error("Missing page heading");
			return {
				foreground: getComputedStyle(heading).color,
				background: getComputedStyle(element).backgroundImage,
			};
		});
		const stops = heroColors.background.match(/rgba?\([^)]*\)/g) ?? [];
		expect(stops.length).toBeGreaterThanOrEqual(2);
		for (const stop of stops) {
			expect(contrastRatio(heroColors.foreground, stop)).toBeGreaterThanOrEqual(
				4.5,
			);
		}
		await expect(section.locator('a[aria-current="page"]')).toHaveAttribute(
			"href",
			`${prefix}/security/methodology`,
		);
		expect(
			await page.evaluate(() => document.documentElement.scrollWidth),
		).toBeLessThanOrEqual(391);
	});
}
