// tests/ciso.spec.ts

import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

// Playwright's Node ESM loader cannot load an unattributed JSON import.
const approvedSources = JSON.parse(
	readFileSync(
		new URL("../public/ciso-rss-feeds.json", import.meta.url),
		"utf8",
	),
) as { sources: unknown[] };

test.describe("CISO Dashboard", () => {
	const cases = [
		{
			pathname: "/security/ciso",
			heading: "CISO Dashboard",
			valuePrefix: "Unverified previous value: ",
			soc2: "In progress",
			risk: "Medium",
		},
		{
			pathname: "/fr/security/ciso",
			heading: "Tableau de bord RSSI",
			valuePrefix: "Ancienne valeur non vérifiée : ",
			soc2: "En cours",
			risk: "Moyen",
		},
	] as const;

	for (const { pathname, heading, valuePrefix, soc2, risk } of cases) {
		test(`${pathname} uses its next-intl catalog`, async ({ page }) => {
			await page.route("**/api/ciso/threat-feed", (route) =>
				route.fulfill({ json: { mode: "ai-filtered", items: [] } }),
			);
			await page.goto(pathname);
			await expect(page).toHaveURL(new RegExp(`${pathname}$`));
			await expect(page.getByRole("heading", { level: 1 })).toContainText(
				heading,
			);
			await expect(page).toHaveTitle(new RegExp(heading, "i"));
			const compliance = page.locator(".ciso-compliance-grid");
			await expect(compliance.locator("dd")).toHaveText(
				["95%", "100%", "100%", soc2, "10%"].map(
					(value) => valuePrefix + value,
				),
			);
			const metrics = page.locator(".ciso-metrics");
			await expect(metrics.locator("article p")).toHaveText(
				["15 min", "92%", risk].map((value) => valuePrefix + value),
			);
		});
	}
});

test("CISO feed correlates public headlines with stack hints, without declaring a finding", async ({
	page,
}) => {
	await page.route("**/api/ciso/threat-feed", async (route) => {
		await route.fulfill({
			status: 200,
			contentType: "application/json",
			body: JSON.stringify({
				mode: "freshrss",
				items: [
					{
						title: "Kubernetes CVE-2026-12345 vulnerability",
						link: "https://example.org/security/k8s",
						source: "CERT",
						summary: "<p>Upstream security advisory for Kubernetes.</p>",
						pubDate: "2026-10-11T09:00:00Z",
					},
					{
						title: "Security industry roundup",
						link: "https://example.org/security/general",
						source: "News",
						pubDate: "2026-10-10T09:00:00Z",
					},
				],
			}),
		});
	});
	await page.goto("/fr/security/ciso");
	await expect(page.locator(".ciso-feed-item")).toHaveCount(1);
	await expect(page.locator(".ciso-feed-tag")).toContainText(["Kubernetes"]);
	await expect(page.locator(".ciso-feed-disclaimer")).toContainText(
		"non preuve",
	);
	await page.getByRole("button", { name: "Tous les articles" }).click();
	await expect(page.locator(".ciso-feed-item")).toHaveCount(2);
	await page.getByRole("searchbox").fill("roundup");
	await expect(page.locator(".ciso-feed-item")).toHaveCount(1);
	await expect(page.getByText("Security industry roundup")).toBeVisible();
});

test("CTID displays a filtered priority digest and service links", async ({
	page,
}) => {
	await page.route("**/api/ciso/threat-feed?view=ctid", async (route) => {
		await route.fulfill({
			status: 200,
			contentType: "application/json",
			body: JSON.stringify({
				mode: "freshrss",
				items: Array.from({ length: 12 }, (_, index) => ({
					title:
						index % 2 === 0
							? `PostgreSQL CVE-2026-${2000 + index}`
							: `Global threat research note ${index}`,
					link: `https://example.org/advisory/${index}`,
					source: index % 2 === 0 ? "CERT" : "News",
					summary: `Article context for signal ${index}`,
					pubDate: new Date().toISOString(),
				})),
			}),
		});
	});
	await page.goto("/fr/security/ctid");
	await expect(
		page.getByRole("searchbox", { name: "Rechercher" }),
	).toBeVisible();
	await expect(page.locator("article")).toHaveCount(12);
	await page.getByRole("combobox", { name: "Catégorie" }).selectOption("data");
	await expect(page.locator("article")).toHaveCount(6);
	await page
		.getByRole("combobox", { name: "Catégorie" })
		.selectOption("vulnerability");
	await expect(page.locator("article")).toHaveCount(6);
	await page.getByRole("combobox", { name: "Catégorie" }).selectOption("all");
	await expect(
		page.getByRole("link", { name: /Exporter les sources par catégorie/ }),
	).toHaveAttribute("href", "/security-sources.opml");
	await page.getByRole("button", { name: /Élevés · 24 h/ }).click();
	await expect(page.locator("article")).toHaveCount(6);
	await page.getByRole("button", { name: "Réinitialiser" }).click();
	await expect(page.locator("article")).toHaveCount(12);
	await page
		.getByRole("combobox", { name: "Source", exact: true })
		.selectOption("CERT");
	await expect(page.locator("article")).toHaveCount(6);
	await page
		.getByRole("combobox", { name: "Source", exact: true })
		.selectOption("");
	await expect(page.locator("article")).toHaveCount(12);
	await expect(
		page.getByRole("link", { name: /S'abonner au RSS sécurité/ }),
	).toHaveAttribute("href", "/security-feed.xml");
	await page.getByRole("searchbox", { name: "Rechercher" }).fill("PostgreSQL");
	await expect(page.locator("article")).toHaveCount(6);
	await page.locator("article details").first().locator("summary").click();
	await expect(
		page.getByRole("link", { name: /Voir le service dans TrueNAS/ }).first(),
	).toHaveAttribute("href", "/fr/services#homelab-service-postgresql");
});

test("CISO shows DORA scope disclaimer and CTID navigation", async ({
	page,
}) => {
	await page.goto("/fr/security/ciso");
	await expect(page.getByRole("heading", { name: /DORA/ })).toBeVisible();
	await expect(
		page.getByRole("link", { name: /Veille priorisée/ }),
	).toHaveAttribute("href", "/fr/security/ctid");
	await expect(
		page.getByRole("link", { name: "Flux RSS sécurité" }),
	).toHaveAttribute("href", "/security-feed.xml");
});

test("CTID exposes declared source coverage separately from retrieved news", async ({
	page,
}) => {
	await page.route("**/api/ciso/threat-feed?view=ctid", (route) =>
		route.fulfill({
			json: {
				mode: "freshrss",
				items: [
					{
						title: "Version 2.0",
						source: "LiteLLM",
						sourceCategory: "ai",
						sourceKind: "project",
						link: "https://example.org/release",
						pubDate: new Date().toISOString(),
					},
					{
						title: "Security research",
						source: "CERT",
						link: "https://example.org/news",
						pubDate: new Date().toISOString(),
					},
				],
			},
		}),
	);
	await page.goto("/fr/security/ctid");
	await page
		.getByText(
			`Sources déclarées par domaine (${approvedSources.sources.length})`,
			{ exact: true },
		)
		.click();
	await expect(
		page.getByText("IA, LLM et GPU (3)", { exact: true }),
	).toBeVisible();
	await page
		.getByRole("combobox", { name: "Type de source" })
		.selectOption("project");
	await expect(page.locator("article")).toHaveCount(1);
	await expect(
		page.getByRole("heading", { name: "Version 2.0 ↗" }),
	).toBeVisible();
	await page.getByRole("combobox", { name: "Catégorie" }).selectOption("ai");
	await expect(page.locator("article")).toHaveCount(1);
});
