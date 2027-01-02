import { expect, test, type Page } from "@playwright/test";

// Browser routing exercises the client state machine. The real API remains
// owner-gated on the server; no test key or private inventory is checked in.
async function mockOwner(page: Page) {
	await page.route("**/api/homelab-access", (route) =>
		route.fulfill({
			status: 200,
			contentType: "application/json",
			body: JSON.stringify({ trusted: true }),
		}),
	);
	await page.route("**/api/homelab-health", (route) =>
		route.fulfill({ status: 503, body: "unavailable" }),
	);
	await page.route("**/api/homelab-probes", (route) =>
		route.fulfill({ status: 503, body: "unavailable" }),
	);
}

const v2Entity = (kind: "Component" | "Resource", name: string, title: string) => ({
	apiVersion: "backstage.io/v1alpha1",
	kind,
	entityRef: `${kind.toLowerCase()}:default/${name}`,
	sourcePath: `apps/${name}/catalog-info.yaml`,
	metadata: { name, title },
	spec: {},
});

async function mockV2Coverage(page: Page, boardState: "pending" | "fresh", mismatch = false) {
	const catalogRevision = "sha256:" + "a".repeat(64);
	const entity = v2Entity("Component", "prometheus", "Prometheus");
	await page.route("**/api/homelab-catalog-v2", (route) =>
		route.fulfill({
			json: { schemaVersion: 2, model: "backstage", catalogRevision, entities: [entity] },
		}),
	);
	await page.route("**/api/homelab-health-v2", (route) =>
		route.fulfill({
			json: {
				schemaVersion: 2,
				model: "backstage-health",
				catalogRevision: mismatch ? "sha256:" + "b".repeat(64) : catalogRevision,
				boardState,
				services: [{ entityRef: entity.entityRef, state: "ok" }],
				observations: [
					{ entityRef: entity.entityRef, state: "ok", source: "fastapi-board", freshness: "fresh" },
				],
			},
		}),
	);
}

for (const { path, summary, message } of [
	{
		path: "/fr/services",
		summary: "0/1 statuts confirmés",
		message: "En attente des observations du tableau FastAPI.",
	},
	{
		path: "/services",
		summary: "0/1 confirmed statuses",
		message: "Waiting for observations from the FastAPI board.",
	},
]) {
	test(`pending FastAPI coverage is explicit on ${path}`, async ({ page }) => {
		await mockOwner(page);
		await mockV2Coverage(page, "pending");
		await page.goto(path);
		const coverage = page.locator('[data-site-v2-coverage="pending"]');
		await expect(coverage.locator("summary")).toContainText(summary);
		await coverage.locator("summary").click();
		await expect(coverage.getByText(message)).toBeVisible();
		await expect(coverage.locator("dl")).toHaveCount(0);
	});
}

// Keep locale and identity independent: the former architecture scenario
// migrated to Services, where OWNER and SERVICE share the same route.
for (const { path, summary, message, expandAll } of [
	{
		path: "/fr/services",
		summary: "0/1 statuts confirmés",
		message: "Révision du catalogue différente : rapprochement refusé.",
		expandAll: "Tout déplier",
	},
	{
		path: "/services",
		summary: "0/1 confirmed statuses",
		message: "Catalog revision mismatch: join rejected.",
		expandAll: "Expand all groups",
	},
]) {
	for (const readOnly of [false, true]) {
		test(`FastAPI revision mismatch stays unconfirmed on ${path} (${readOnly ? "SERVICE" : "OWNER"})`, async ({ page }) => {
			let privateHealthRequests = 0;
			if (readOnly) {
				await page.route("**/api/homelab-access", (route) =>
					route.fulfill({ json: { trusted: true, mode: "public-readonly" } }),
				);
				for (const endpoint of ["homelab-health", "homelab-probes"]) {
					await page.route(`**/api/${endpoint}`, (route) => {
						privateHealthRequests += 1;
						return route.fulfill({ status: 404 });
					});
				}
			} else {
				await mockOwner(page);
			}
			await mockV2Coverage(page, "fresh", true);
			await page.goto(path);
			const coverage = page.locator('[data-site-v2-coverage="revision-mismatch"]');
			await expect(coverage.locator("summary")).toContainText(summary);
			await coverage.locator("summary").click();
			await expect(coverage.getByText(message)).toBeVisible();
			await expect(coverage.locator("dl")).toHaveCount(0);
			await page.getByRole("button", { name: expandAll }).click();
			await expect(
				page.locator('[data-homelab-service-id="prometheus"]'),
			).toHaveAttribute("data-effective-health", "unknown");
			if (readOnly) {
				await expect(page.locator("[data-homelab-public-readonly-view]")).toBeVisible();
				await expect(page.locator("[data-homelab-private-view]")).toHaveCount(0);
				await expect(page.locator("[data-service-signal-strip]")).toHaveCount(0);
				const healthCached = await page.evaluate(() =>
					localStorage.getItem("nabla:homelab:health-public-v2:1") !== null,
				);
				expect(healthCached).toBe(false);
				expect(privateHealthRequests).toBe(0);
			} else {
				await expect(page.locator("[data-homelab-private-view]")).toBeVisible();
			}
		});
	}
}

test("owner cards render from the Backstage v2 catalog alone", async ({
	page,
}) => {
	await mockOwner(page);
	await page.route("**/api/homelab-catalog-v2", (route) =>
		route.fulfill({
			status: 200,
			contentType: "application/json",
			body: JSON.stringify({
				schemaVersion: 2,
				model: "backstage",
				catalogRevision: `sha256:${"a".repeat(64)}`,
				entities: [
					v2Entity("Resource", "postgresql", "PostgreSQL"),
					v2Entity("Component", "prometheus", "Prometheus"),
				],
			}),
		}),
	);
	await page.goto("/fr/services");
	await expect(page.locator("[data-homelab-private-view]").first()).toBeVisible();
	// Lower-priority groups (here "support") start collapsed by design.
	await page.getByRole("button", { name: "Tout déplier" }).click();
	await expect(page.locator("#homelab-service-postgresql")).toBeVisible();
	await expect(page.locator("#service-postgresql")).toHaveCount(1);
	await expect(page.locator("#homelab-service-prometheus")).toBeVisible();
	await expect(page.locator("[data-homelab-inventory-unavailable]")).toHaveCount(0);
});

test("owner gets an explicit unavailable state, not an invented card", async ({
	page,
}) => {
	await mockOwner(page);
	await page.route("**/api/homelab-catalog-v2", (route) =>
		route.fulfill({
			status: 503,
			contentType: "application/json",
			body: JSON.stringify({
				error: "Backstage v2 catalog unavailable",
				reason: "access-denied",
			}),
		}),
	);
	await page.goto("/fr/services");
	await expect(page.locator("[data-homelab-inventory-unavailable]")).toBeVisible();
	await expect(page.locator("#homelab-service-homelab")).toHaveCount(0);
});

test("anonymous browsers do not request or render a private catalog", async ({
	page,
}) => {
	let privateCatalogRequests = 0;
	await page.route("**/api/homelab-access", (route) =>
		route.fulfill({
			status: 200,
			contentType: "application/json",
			body: JSON.stringify({ trusted: false }),
		}),
	);
	await page.route("**/api/homelab-catalog-v2", (route) => {
		privateCatalogRequests += 1;
		return route.fulfill({ status: 404 });
	});
	await page.goto("/fr/services");
	await expect(page.locator("[data-homelab-private-denied]")).toBeVisible();
	await expect(page.locator("[data-homelab-private-view]")).toHaveCount(0);
	expect(privateCatalogRequests).toBe(0);
});


test("architecture owner sees a private catalog error and recovers on retry", async ({
	page,
}) => {
	await mockOwner(page);
	let recovered = false;
	let catalogRequests = 0;
	await page.route("**/api/homelab-catalog-v2", (route) => {
		catalogRequests += 1;
		if (!recovered) {
			return route.fulfill({
				status: 503,
				contentType: "application/json",
				body: JSON.stringify({
					error: "Backstage v2 catalog unavailable",
					reason: "access-denied",
					upstream: "INTERNAL_DIAGNOSTICS_SHOULD_NOT_RENDER",
				}),
			});
		}
		return route.fulfill({
			status: 200,
			contentType: "application/json",
			body: JSON.stringify({
				schemaVersion: 2,
				model: "backstage",
				catalogRevision: "sha256:" + "a".repeat(64),
				entities: [
					{
						apiVersion: "backstage.io/v1alpha1",
						kind: "Component",
						entityRef: "component:default/fastapi",
						sourcePath: "apps/fastapi/catalog-info.yaml",
						metadata: { name: "fastapi", title: "FastAPI" },
						spec: { type: "service" },
					},
				],
			}),
		});
	});
	await page.goto("/fr/architecture");
	const unavailable = page.locator("[data-architecture-catalog-v2-unavailable]");
	await expect(unavailable).toBeVisible();
	await expect(unavailable).toContainText(
		"Accès au catalogue des services à vérifier",
	);
	await expect(unavailable).toContainText("L’accès au catalogue a été refusé");
	await expect(unavailable).not.toContainText("INTERNAL_DIAGNOSTICS_SHOULD_NOT_RENDER");
	recovered = true;
	await page.getByRole("button", { name: "Réessayer le chargement" }).click();
	await expect(unavailable).toHaveCount(0);
	await expect(page.locator("[data-homelab-private-view]")).toBeVisible();
	expect(catalogRequests).toBeGreaterThanOrEqual(2);
});

test("architecture never requests owner catalog without trusted access", async ({
	page,
}) => {
	let catalogRequests = 0;
	await page.route("**/api/homelab-access", (route) =>
		route.fulfill({
			status: 200,
			contentType: "application/json",
			body: JSON.stringify({ trusted: false }),
		}),
	);
	await page.route("**/api/homelab-catalog-v2", (route) => {
		catalogRequests += 1;
		return route.fulfill({ status: 404 });
	});
	await page.goto("/fr/architecture");
	await expect(page.locator("#architecture-title")).toBeVisible();
	await expect(page.locator("[data-homelab-private-view]")).toHaveCount(0);
	await expect(page.locator("[data-architecture-catalog-v2-unavailable]")).toHaveCount(0);
	expect(catalogRequests).toBe(0);
});

test("TrueNAS compact summary links to dedicated services without diagnostics", async ({ page }) => {
	await mockOwner(page);
	await mockV2Coverage(page, "fresh");
	await page.goto("/fr/truenas");
	const summary = page.locator("[data-homelab-service-summary]");
	await expect(summary).toBeVisible();
	await expect(summary.getByRole("link", { name: "Prometheus" })).toHaveAttribute("href", "/fr/services#homelab-service-prometheus");
	await expect(page.locator("[data-service-signal-strip]")).toHaveCount(0);
	await expect(page.locator(".service-card-ux")).toHaveCount(0);
});
