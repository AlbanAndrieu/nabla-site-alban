import assert from "node:assert/strict";
import { existsSync } from "node:fs";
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
