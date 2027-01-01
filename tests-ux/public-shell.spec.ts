import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import {
	isUxAuditRequestAllowed,
	uxAuditOrigin,
	uxSmokeCases,
} from "../scripts/lib/uxSmokePlan";
import { albanUxRouteInventory } from "../scripts/ux-route-inventory";

const origin = new URL(uxAuditOrigin(process.env.UX_AUDIT_PORT)).origin;
const cases = uxSmokeCases(albanUxRouteInventory().routes);

for (const { locale, path, profile } of cases) {
	test(`${locale} ${path} ${profile.width}px ${profile.theme}/${profile.system} text ×${profile.textScale}`, async ({
		page,
		context,
	}) => {
		// Browser-side isolation only: the local server must itself be a test
		// instance without real credentials or connected homelab/prod services.
		await context.route("**/*", async (route) => {
			const request = route.request();
			const allowed = isUxAuditRequestAllowed(origin, path, {
				url: request.url(),
				method: request.method(),
				navigation: request.isNavigationRequest(),
				resourceType: request.resourceType(),
			});
			if (!allowed) {
				await route.abort();
				return;
			}
			// Do not follow redirects, even for assets: a redirect can escape
			// the origin or resolve to an access-controlled URL.
			const response = await route.fetch({ maxRedirects: 0 });
			if (response.status() >= 300 && response.status() < 400)
				await route.abort();
			else await route.fulfill({ response });
		});
		await context.routeWebSocket("**/*", (socket) => socket.close());
		await context.setExtraHTTPHeaders({ "Accept-Language": locale });
		await page.setViewportSize({ width: profile.width, height: 900 });
		await page.emulateMedia({
			colorScheme: profile.system,
			reducedMotion: "reduce",
		});
		await page.addInitScript((theme) => {
			localStorage.setItem("site-theme-preference", theme);
		}, profile.theme);
		const cdp = await context.newCDPSession(page);
		try {
			await cdp.send("Emulation.setEmulatedOSTextScale", {
				scale: profile.textScale,
			});
			const response = await page.goto(path, { waitUntil: "domcontentloaded" });
			expect(response?.status()).toBe(200);
			expect(
				new URL(page.url()).origin === origin &&
					new URL(page.url()).pathname === path,
			).toBe(true);
			await expect(page.locator("html")).toHaveAttribute("lang", locale);
			await expect(page.locator("html")).toHaveAttribute(
				"data-theme",
				profile.theme === "auto" ? profile.system : profile.theme,
			);
			await expect(page.locator("main#main-content")).toHaveCount(1);
			await expect(page.locator("main#main-content")).toBeVisible();
			await page.evaluate(() => document.fonts.ready.then(() => undefined));
			const reflow = await page.evaluate(
				() =>
					document.documentElement.scrollWidth <=
					document.documentElement.clientWidth + 1,
			);
			expect(reflow, "document reflow").toBe(true);
			const result = await new AxeBuilder({ page })
				.withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
				.analyze();
			// Rule IDs only; never export DOM excerpts or private screenshots.
			expect(result.violations.map((violation) => violation.id).sort()).toEqual(
				[],
			);
		} finally {
			await cdp.detach();
		}
	});
}
