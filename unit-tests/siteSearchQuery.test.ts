import assert from "node:assert/strict";
import test from "node:test";
import type { SiteSearchPage } from "../lib/siteSearch.ts";
import { searchSitePages } from "../lib/siteSearchQuery.ts";

function page(overrides: Partial<SiteSearchPage> = {}): SiteSearchPage {
	return {
		slug: "security",
		href: "/fr/security",
		title: "Sécurité",
		description: "Protection des données",
		sections: [],
		...overrides,
	};
}

const hrefs = (results: ReturnType<typeof searchSitePages>) =>
	results.map(({ href }) => href);

test("ignores case and composed or decomposed accents in both operands", () => {
	const index = [page()];
	for (const query of ["securite", "SÉCURITÉ", "se\u0301curite\u0301"]) {
		assert.deepEqual(hrefs(searchSitePages(index, query)), ["/fr/security"]);
	}
	assert.equal(
		searchSitePages([page({ title: "securite" })], "SÉCURITÉ").length,
		1,
	);
});

test("requires every word in the same result, across fields and in any order", () => {
	const index = [
		page(),
		page({
			slug: "contact",
			href: "/fr/contact",
			title: "Contact",
			description: "Assistance",
		}),
	];
	assert.deepEqual(hrefs(searchSitePages(index, "  DONNEES\tsecurite\n")), [
		"/fr/security",
	]);
	assert.deepEqual(searchSitePages(index, "securite assistance"), []);
	assert.deepEqual(searchSitePages(index, "securite absent"), []);
});

test("ranks page titles before section titles before descriptions", () => {
	const index = [
		page({
			slug: "contact",
			href: "/fr/contact",
			title: "Contact",
			description: "Sécurité",
		}),
		page({
			slug: "index",
			href: "/fr",
			title: "Accueil",
			description: "Bienvenue",
			sections: [
				{
					title: "Sécurité",
					description: "Conseils",
					anchor: "security",
					href: "/fr#security",
				},
			],
		}),
		page(),
	];
	assert.deepEqual(hrefs(searchSitePages(index, "securite")), [
		"/fr/security",
		"/fr#security",
		"/fr/contact",
	]);
});

test("section results retain localized anchors and parent page titles", () => {
	const index = [
		page({
			sections: [
				{
					title: "Clés matérielles",
					description: "Authentification forte",
					anchor: "keys",
					href: "/fr/security#keys",
				},
			],
		}),
	];
	assert.deepEqual(searchSitePages(index, "securite cles forte"), [
		{
			title: "Clés matérielles",
			description: "Authentification forte",
			href: "/fr/security#keys",
			pageTitle: "Sécurité",
		},
	]);
});

test("does not combine words from sibling sections", () => {
	const index = [
		page({
			sections: [
				{
					title: "Audit",
					description: "Analyse",
					anchor: "audit",
					href: "/fr/security#audit",
				},
				{
					title: "Formation",
					description: "Exercices",
					anchor: "training",
					href: "/fr/security#training",
				},
			],
		}),
	];
	assert.deepEqual(searchSitePages(index, "audit formation"), []);
});

test("empty queries, empty indexes and unknown terms return no results", () => {
	for (const query of ["", " \t\n", "\u0301", "introuvable"]) {
		assert.deepEqual(searchSitePages([page()], query), []);
	}
	assert.deepEqual(searchSitePages([], "securite"), []);
});

test("matches literal substrings, not regular expressions", () => {
	assert.equal(
		searchSitePages([page({ title: "C++ [guide]" })], "C++ [guide]").length,
		1,
	);
	assert.deepEqual(searchSitePages([page()], ".*"), []);
	assert.deepEqual(hrefs(searchSitePages([page()], "secur")), ["/fr/security"]);
});

test("keeps ties stable, ignores duplicate words and never mutates input", () => {
	const index = [
		page({ href: "/fr/first", title: "Sécurité", description: "Audit" }),
		page({ href: "/fr/second", title: "Audit", description: "Sécurité" }),
	];
	const before = structuredClone(index);
	for (const entry of index) {
		Object.freeze(entry.sections);
		Object.freeze(entry);
	}
	Object.freeze(index);
	assert.deepEqual(hrefs(searchSitePages(index, "audit securite")), [
		"/fr/first",
		"/fr/second",
	]);
	assert.deepEqual(
		searchSitePages(index, "audit securite AUDIT"),
		searchSitePages(index, "audit securite"),
	);
	assert.deepEqual(index, before);
});

test("searches only the supplied locale index and leaves URLs unchanged", () => {
	assert.deepEqual(
		hrefs(
			searchSitePages(
				[page({ href: "/security", title: "Security" })],
				"security",
			),
		),
		["/security"],
	);
	assert.deepEqual(searchSitePages([page()], "security"), []);
});
