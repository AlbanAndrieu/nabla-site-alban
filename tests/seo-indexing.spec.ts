import {
	expect,
	request as playwrightRequest,
	type TestInfo,
	test,
} from "@playwright/test";

const canonicalOrigin = "https://www.albanandrieu.com";

// A one-hop SEO check must observe the application redirect, not Vercel's
// temporary redirect that sets a protection-bypass cookie.
async function createRedirectRequest(testInfo: TestInfo) {
	const baseURL = testInfo.project.use.baseURL;
	expect(typeof baseURL).toBe("string");
	const bypassSecret = process.env.VERCEL_AUTOMATION_BYPASS_SECRET?.trim();
	const extraHTTPHeaders: Record<string, string> | undefined = bypassSecret
		? { "x-vercel-protection-bypass": bypassSecret }
		: undefined;
	return playwrightRequest.newContext({
		baseURL: String(baseURL),
		...(extraHTTPHeaders ? { extraHTTPHeaders } : {}),
	});
}

const policySlugs = [
	"accessibility_statement",
	"cookie_policy",
	"impressum",
	"legal",
	"privacy_policy",
	"service_terms",
] as const;

const expectedSitemapUrls = [
	`${canonicalOrigin}/`,
	`${canonicalOrigin}/expertise`,
	`${canonicalOrigin}/contact`,
	`${canonicalOrigin}/security`,
	`${canonicalOrigin}/security/atlas`,
	`${canonicalOrigin}/security/atlas/models`,
	`${canonicalOrigin}/security/dsomm`,
	`${canonicalOrigin}/security/lexique`,
	`${canonicalOrigin}/security/compliance`,
	`${canonicalOrigin}/security/ctem`,
	`${canonicalOrigin}/security/risk-management`,
	`${canonicalOrigin}/security/methodology`,
	`${canonicalOrigin}/security/yubikey`,
	`${canonicalOrigin}/ai`,
	`${canonicalOrigin}/architecture`,
	`${canonicalOrigin}/security/ciso`,
	`${canonicalOrigin}/truenas`,
	`${canonicalOrigin}/link`,
	`${canonicalOrigin}/email`,
	`${canonicalOrigin}/nabla`,
	`${canonicalOrigin}/cv`,
	`${canonicalOrigin}/jm`,
	`${canonicalOrigin}/policy`,
	...policySlugs.map((slug) => `${canonicalOrigin}/policy/${slug}`),
];

const migratedSeoSlugs = [
	"expertise",
	"contact",
	"security",
	"ai",
	"truenas",
	"link",
	"email",
	"nabla",
] as const;

const localizedSeoSlugs = [
	...migratedSeoSlugs,
	"security/atlas",
	"security/atlas/models",
	"security/dsomm",
	"security/lexique",
	"security/compliance",
	"security/ctem",
	"security/risk-management",
	"security/methodology",
	"security/ciso",
	"security/yubikey",
	"architecture",
	"cv",
	"jm",
] as const;

const nonIndexablePages = [
	"/security/ctid",
	"/fr/security/ctid",
	"/freenas.html",
	"/fr/pfsense",
	"/workstation.html",
	"/jm/4-years-review-aandrieu",
	"/startup.html",
	"/startup-thanks.html",
	"/pricing.html",
	"/payment.html",
	"/success.html",
	"/cancel.html",
	"/checkout",
	"/checkout-tjm",
	"/login.html",
	"/test.html",
];

const indexablePages = [
	"/",
	...localizedSeoSlugs.map((slug) => `/${slug}`),
	...policySlugs.map((slug) => `/policy/${slug}`),
];

test.describe("SEO indexing policy", () => {
	test("sitemap exposes only extensionless canonical SEO URLs", async ({
		request,
	}) => {
		const response = await request.get("/sitemap.xml");
		expect(response.ok()).toBeTruthy();
		const xml = await response.text();
		const urls = Array.from(
			xml.matchAll(/<loc>([^<]+)<\/loc>/g),
			([, url]) => url,
		);
		expect(urls).toEqual(expectedSitemapUrls);
		expect(xml).not.toContain(".html");
		expect(xml).not.toContain("/startup");
		expect(xml).not.toContain("/pricing");
	});

	test("every page outside the SEO allowlist is noindex", async ({
		request,
	}) => {
		for (const pathname of nonIndexablePages) {
			const response = await request.get(pathname);
			expect(response.ok(), `${pathname} should load`).toBeTruthy();
			expect(await response.text(), `${pathname} should be noindex`).toContain(
				'<meta name="robots" content="noindex, nofollow"/>',
			);
		}
	});

	test("explicit SEO pages remain indexable on clean URLs", async ({
		request,
	}) => {
		for (const pathname of indexablePages) {
			const response = await request.get(pathname);
			expect(response.ok(), `${pathname} should load`).toBeTruthy();
			expect(
				await response.text(),
				`${pathname} should be indexable`,
			).not.toContain('<meta name="robots" content="noindex, nofollow"/>');
		}
	});

	test("localized SEO pages expose self-canonical and reciprocal extensionless hreflang", async ({
		page,
	}) => {
		for (const slug of localizedSeoSlugs) {
			const englishUrl = `${canonicalOrigin}/${slug}`;
			const frenchUrl = `${canonicalOrigin}/fr/${slug}`;
			for (const [pathname, canonical] of [
				[`/${slug}`, englishUrl],
				[`/fr/${slug}`, frenchUrl],
			] as const) {
				if (pathname === `/${slug}`)
					await page.context().clearCookies({ name: "NEXT_LOCALE" });
				await page.goto(pathname);
				await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
					"href",
					canonical,
				);
				await expect(
					page.locator('link[rel="alternate"][hreflang="en"]'),
				).toHaveAttribute("href", englishUrl);
				await expect(
					page.locator('link[rel="alternate"][hreflang="fr"]'),
				).toHaveAttribute("href", frenchUrl);
				await expect(
					page.locator('link[rel="alternate"][hreflang="x-default"]'),
				).toHaveAttribute("href", englishUrl);
			}
		}
	});

	test("policy pages expose localized canonicals and hreflang", async ({
		page,
	}) => {
		for (const slug of policySlugs) {
			const englishUrl = `${canonicalOrigin}/policy/${slug}`;
			const frenchUrl = `${canonicalOrigin}/fr/policy/${slug}`;
			for (const [pathname, canonical] of [
				[`/policy/${slug}`, englishUrl],
				[`/fr/policy/${slug}`, frenchUrl],
			] as const) {
				if (pathname === `/policy/${slug}`)
					await page.context().clearCookies({ name: "NEXT_LOCALE" });
				await page.goto(pathname);
				await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
					"href",
					canonical,
				);
				await expect(
					page.locator('link[rel="alternate"][hreflang="en"]'),
				).toHaveAttribute("href", englishUrl);
				await expect(
					page.locator('link[rel="alternate"][hreflang="fr"]'),
				).toHaveAttribute("href", frenchUrl);
				await expect(
					page.locator('link[rel="alternate"][hreflang="x-default"]'),
				).toHaveAttribute("href", englishUrl);
			}
		}
	});

	test("migrated html SEO URLs permanently redirect to clean routes", async ({}, testInfo) => {
		const redirectRequest = await createRedirectRequest(testInfo);
		try {
			for (const slug of migratedSeoSlugs) {
				for (const [oldPath, destination] of [
					[`/${slug}.html`, `/${slug}`],
					[`/en/${slug}.html`, `/${slug}`],
					[`/fr/${slug}.html`, `/fr/${slug}`],
				] as const) {
					const response = await redirectRequest.get(oldPath, {
						maxRedirects: 0,
					});
					expect(
						[301, 308],
						`${oldPath} should permanently redirect`,
					).toContain(response.status());
					expect(response.headers().location).toBe(destination);
				}
			}
		} finally {
			await redirectRequest.dispose();
		}
	});

	test("former CISO and CTID routes permanently redirect in one hop", async ({}, testInfo) => {
		const redirectRequest = await createRedirectRequest(testInfo);
		try {
			for (const slug of ["ciso", "ctid"]) {
				for (const prefix of ["", "/en", "/fr"]) {
					for (const suffix of ["", ".html"]) {
						const oldPath = `${prefix}/${slug}${suffix}`;
						const destination = `${prefix === "/fr" ? "/fr" : ""}/security/${slug}`;
						const response = await redirectRequest.get(oldPath, {
							maxRedirects: 0,
						});
						expect([301, 308], oldPath).toContain(response.status());
						expect(response.headers().location).toBe(destination);
					}
				}
			}
		} finally {
			await redirectRequest.dispose();
		}
	});

	test("legacy policy html URLs permanently redirect to native routes", async ({}, testInfo) => {
		const redirectRequest = await createRedirectRequest(testInfo);
		try {
			for (const slug of policySlugs) {
				for (const [oldPath, destination] of [
					[`/policy/${slug}.html`, `/policy/${slug}`],
					[`/en/policy/${slug}.html`, `/policy/${slug}`],
					[`/fr/policy/${slug}.html`, `/fr/policy/${slug}`],
				] as const) {
					const response = await redirectRequest.get(oldPath, {
						maxRedirects: 0,
					});
					expect(
						[301, 308],
						`${oldPath} should permanently redirect`,
					).toContain(response.status());
					expect(response.headers().location).toBe(destination);
				}
			}
		} finally {
			await redirectRequest.dispose();
		}
	});

	test("priority pages expose their structured data", async ({ request }) => {
		for (const [pathname, expectedType] of [
			["/", "Person"],
			["/expertise", "ProfessionalService"],
		] as const) {
			const response = await request.get(pathname);
			expect(response.ok(), `${pathname} should load`).toBeTruthy();
			const html = await response.text();
			const jsonLd = html.match(
				/<script type="application\/ld\+json">([^<]+)<\/script>/,
			)?.[1];
			expect(jsonLd, `${pathname} should expose JSON-LD`).toBeTruthy();
			expect(JSON.parse(jsonLd ?? "{}")["@type"]).toBe(expectedType);
		}
	});
});
