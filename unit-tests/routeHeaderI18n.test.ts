import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("route header keeps breadcrumb labels local without requesting a missing site message", async () => {
	const source = await readFile(
		new URL("../components/RouteHeader.tsx", import.meta.url),
		"utf8",
	);

	assert.match(source, /breadcrumb: "Breadcrumb"/);
	assert.match(source, /breadcrumb: "Fil d’Ariane"/);
	assert.match(source, /aria-label={labels\.breadcrumb}/);
	assert.doesNotMatch(source, /t\("breadcrumbLabel"\)/);
});

test("route header groups RSS, the only home link, locale links and theme", async () => {
	const source = await readFile(
		new URL("../components/RouteHeader.tsx", import.meta.url),
		"utf8",
	);
	const controls = source.indexOf("className={styles.controls}");
	const order = [
		'href="/feed.xml"',
		"href={homeHref}",
		"{showLanguageSwitcher ?",
		"<ThemeToggle",
	].map((marker) => source.indexOf(marker, controls));
	assert.ok(controls >= 0 && order.every((index) => index > controls));
	assert.deepEqual(
		order,
		[...order].sort((a, b) => a - b),
	);
	assert.equal(source.match(/href={homeHref}/g)?.length, 1);
	assert.match(source, /aria-label={t\("rssFeedAria"\)}/);
	assert.match(source, /aria-current={!parts\.length \? "page" : undefined}/);
	assert.match(source, /href={localizedPath\(code, parts\)}/);
	assert.doesNotMatch(source, /<select/);
});

test("header theme keeps the shared preference key and the element id reused by site-widgets", async () => {
	const read = (path: string) =>
		readFile(new URL(path, import.meta.url), "utf8");
	const toggle = await read("../components/ThemeToggle.tsx");
	const widgets = await read("../public/site-widgets.js");
	assert.match(toggle, /"site-theme-preference"/);
	assert.match(toggle, /id="theme-toggle-root"/);
	assert.match(widgets, /const ROOT_ID = "theme-toggle-root"/);
	assert.match(
		widgets,
		/if \(document\.getElementById\(ROOT_ID\)\) {\s*return;/,
	);
});

test("primary and local security navigation share visible active and keyboard states", async () => {
	const read = (path: string) =>
		readFile(new URL(path, import.meta.url), "utf8");
	const [header, security, links, headerCss] = await Promise.all([
		read("../components/RouteHeader.tsx"),
		read("../components/security/SecurityNav.tsx"),
		read("../components/ui/NavigationLink.module.css"),
		read("../components/RouteHeader.module.css"),
	]);
	for (const source of [header, security]) {
		assert.match(source, /className=\{navigationStyles\.link\}/);
		assert.match(source, /prefetch=\{false\}/);
	}
	assert.match(
		header,
		/Object\.hasOwn\(SITE_PAGES, slug\) \|\| slug === "policy"/,
	);
	assert.ok(await read("../app/[locale]/policy/page.tsx"));
	assert.match(header, /href=\{localizedPath\(locale, ancestor\.parts\)\}/);
	assert.match(security, /href=\{canonicalPagePath\(path, locale\)\}/);
	assert.match(
		security,
		/aria-current=\{active === key \? "page" : undefined\}/,
	);
	assert.match(links, /min-height: var\(--ui-control-min-height\)/);
	assert.match(links, /\.link\[aria-current\][^}]*text-decoration: underline/s);
	assert.match(
		links,
		/\.link:focus-visible[^}]*outline: 3px solid var\(--ui-link\)/s,
	);
	assert.match(headerCss, /--ui-focus-ring: var\(--ui-link\)/);
});
