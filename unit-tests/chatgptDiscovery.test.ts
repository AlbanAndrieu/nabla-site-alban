import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { HOME_JSON_LD, HOME_JSON_LD_FR } from "../lib/htmlFromPublic";
import { SITE_ORIGIN } from "../lib/socialMetadata";

test("professional profile identifies the same canonical public site in FR and EN", () => {
	for (const profile of [HOME_JSON_LD, HOME_JSON_LD_FR]) {
		assert.equal(profile["@type"], "Person");
		assert.equal(profile.url, `${SITE_ORIGIN}/`);
	}
});

test("ChatGPT search discovery is independent from training and excludes technical routes", async () => {
	const robots = await readFile(
		new URL("../public/robots.txt", import.meta.url),
		"utf8",
	);
	const groups = robots.split(/\n\s*\n/);
	const searchGroups = groups.filter((group) =>
		/^User-agent: OAI-SearchBot$/m.test(group),
	);
	assert.equal(searchGroups.length, 1);
	const [search] = searchGroups;
	assert.match(search, /^Allow: \/$/m);
	assert.doesNotMatch(search, /^User-agent: GPTBot$/m);
	assert.doesNotMatch(search, /^User-agent: ChatGPT-User$/m);
	for (const excluded of [
		"/api/",
		"/*?*",
		"/test",
		"/login",
		"/signup",
		"/payment",
		"/checkout",
		"/success",
		"/cancel",
		"/startup-thanks",
	]) {
		assert.ok(search.includes(`Disallow: ${excluded}\n`), excluded);
		if (!["/api/", "/*?*"].includes(excluded)) {
			assert.ok(search.includes(`Disallow: /fr${excluded}\n`), excluded);
		}
	}
	const training = groups.find((group) => /^User-agent: GPTBot$/m.test(group));
	assert.ok(training);
	assert.match(training, /^Allow: \/nabla$/m);
	assert.match(
		robots,
		/^Sitemap: https:\/\/www\.albanandrieu\.com\/sitemap\.xml$/m,
	);
});
