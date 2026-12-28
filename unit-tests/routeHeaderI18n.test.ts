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

test("route header groups RSS and the only home link before the locale control", async () => {
	const source = await readFile(
		new URL("../components/RouteHeader.tsx", import.meta.url),
		"utf8",
	);
	const controls = source.indexOf("className={styles.controls}");
	const rss = source.indexOf('href="/feed.xml"', controls);
	const home = source.indexOf("href={homeHref}", controls);
	const locale = source.indexOf("{showLanguageSwitcher ?", controls);
	assert.ok(controls >= 0 && rss > controls && home > rss && locale > home);
	assert.match(source, /rss: "RSS feed"/);
	assert.match(source, /rss: "Flux RSS"/);
	assert.match(source, /aria-label={labels\.rss}/);
	assert.match(source, /aria-current={!parts\.length \? "page" : undefined}/);
	assert.equal(source.match(/href={homeHref}/g)?.length, 1);
	const primaryPages = source.slice(
		source.indexOf("const PRIMARY_PAGES"),
		source.indexOf("function routeParts"),
	);
	assert.doesNotMatch(primaryPages, /"index"/);
	const breadcrumb = source.slice(
		source.indexOf("aria-label={labels.breadcrumb}"),
		controls,
	);
	assert.doesNotMatch(breadcrumb, /homeHref/);
	assert.match(breadcrumb, /href={parentHref}/);
});
