import assert from "node:assert/strict";
import test from "node:test";
import {
	isUxAuditRequestAllowed,
	UX_SMOKE_PROFILES,
	uxAuditOrigin,
	uxSmokeCases,
} from "../scripts/lib/uxSmokePlan";

test("smoke generates five bounded scenarios for each public variant only", () => {
	const cases = uxSmokeCases([
		{
			template: "/[locale]/public",
			review: "public-shell",
			reason: "catalog",
			variants: [
				{ locale: "en", path: "/public", status: "NOT_RUN" },
				{ locale: "fr", path: "/fr/public", status: "NOT_RUN" },
			],
		},
		{
			template: "/[locale]/private/[id]",
			review: "manual",
			reason: "private",
			variants: [{ locale: "en", path: null, status: "NOT_RUN" }],
		},
	]);
	assert.equal(cases.length, 10);
	assert.deepEqual(
		UX_SMOKE_PROFILES.map((profile) => profile.width),
		[320, 390, 768, 1024, 1440],
	);
	assert.ok(
		cases.every(
			(entry) => entry.path === "/public" || entry.path === "/fr/public",
		),
	);
	assert.ok(UX_SMOKE_PROFILES.some((profile) => profile.textScale === 2));
});

test("reject noncanonical paths and external or invalid ports", () => {
	for (const path of [
		null,
		"//external.test",
		"/api?token=synthetic",
		"/../path",
		"/a\\b",
	]) {
		assert.throws(() =>
			uxSmokeCases([
				{
					template: "/[locale]/public",
					review: "public-shell",
					reason: "catalog",
					variants: [{ locale: "en", path, status: "NOT_RUN" }],
				},
			]),
		);
	}
	assert.equal(uxAuditOrigin(), "http://127.0.0.1:3000");
	assert.equal(uxAuditOrigin("4312"), "http://127.0.0.1:4312");
	for (const port of [
		"https://external.test",
		"0",
		"65536",
		"1.5",
		"3000/path",
	])
		assert.throws(() => uxAuditOrigin(port));
});

test("local audit blocks external assets, off-route navigation, API and writes", () => {
	const origin = uxAuditOrigin();
	const path = "/fr/contact";
	const request = {
		url: origin + path,
		method: "GET",
		navigation: true,
		resourceType: "document",
	};
	assert.equal(isUxAuditRequestAllowed(origin, path, request), true);
	for (const url of [
		`${origin}/login`,
		`${origin}${path}?q=synthetic`,
		"https://external.test/contact",
	]) {
		assert.equal(
			isUxAuditRequestAllowed(origin, path, { ...request, url }),
			false,
		);
	}
	assert.equal(
		isUxAuditRequestAllowed(origin, path, { ...request, method: "POST" }),
		false,
	);
	const asset = {
		...request,
		url: `${origin}/_next/static/site.css`,
		navigation: false,
		resourceType: "stylesheet",
	};
	assert.equal(isUxAuditRequestAllowed(origin, path, asset), true);
	for (const url of [
		`${origin}/api/status`,
		`${origin}/fr/api/status`,
		"https://external.test/site.css",
	]) {
		assert.equal(
			isUxAuditRequestAllowed(origin, path, { ...asset, url }),
			false,
		);
	}
	assert.equal(
		isUxAuditRequestAllowed(origin, path, { ...asset, resourceType: "fetch" }),
		false,
	);
});
