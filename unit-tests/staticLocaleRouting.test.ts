import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import test from "node:test";

import nextConfig from "../next.config.mjs";

// Sans proxy : le préfixe `as-needed` vit dans des règles CDN, pas dans une fonction.
test("locale routing runs without a Next proxy function", async () => {
	assert.equal(existsSync("proxy.ts"), false);
	assert.equal(existsSync("middleware.ts"), false);

	const { beforeFiles } = await nextConfig.rewrites();
	const rule = beforeFiles.find((r: { source: string }) =>
		r.source.startsWith("/:path("),
	);
	assert.ok(rule);
	const pattern = new RegExp(`^/${rule.source.slice("/:path".length)}$`);
	for (const path of [
		"/security",
		"/cv",
		"/policy/legal",
		"/enterprise",
		"/frame",
	]) {
		assert.ok(pattern.test(path), `${path} doit être servi par /en`);
	}
	for (const path of [
		"/en",
		"/en/cv",
		"/fr",
		"/fr/cv",
		"/api/github-stars",
		"/_next/x",
		"/robots.txt",
		"/x.html",
	]) {
		assert.ok(!pattern.test(path), `${path} ne doit pas être réécrit`);
	}

	const redirects = await nextConfig.redirects();
	assert.ok(
		redirects.some(
			(r: { source: string; permanent: boolean }) =>
				r.source === "/en/:path*" && !r.permanent,
		),
	);
});

// Le CDN ne pose ni no-store ni noindex sur la 404 statique : la règle doit le faire.
test("unknown top-level HTML is no-store and noindex, published pages are not", async () => {
	const rule = (await nextConfig.headers()).find((r: { source: string }) =>
		r.source.startsWith("/:file("),
	);
	assert.ok(rule);
	assert.deepEqual(rule.headers, [
		{ key: "Cache-Control", value: "no-store, max-age=0" },
		{ key: "X-Robots-Tag", value: "noindex, nofollow" },
	]);
	const pattern = new RegExp(`^/${rule.source.slice("/:file".length)}$`);
	for (const path of [
		"/people-contactedsss.html",
		"/404.html",
		"/security-old.html",
		"/mysecurity.html",
	]) {
		assert.ok(pattern.test(path), `${path} doit être no-store`);
	}
	const published = readdirSync("public").filter(
		(name) => name.endsWith(".html") && name !== "404.html",
	);
	assert.ok(published.length > 0);
	for (const path of [
		...published.map((name) => `/${name}`),
		"/security",
		"/toto",
		"/policy/legal.html",
	]) {
		assert.ok(!pattern.test(path), `${path} ne doit pas être touché`);
	}
});
