import assert from "node:assert/strict";
import test from "node:test";
import {
	complianceDomains,
	complianceJurisdictions,
	complianceRoles,
	complianceTags,
	matchesCompliance,
} from "../lib/complianceTags";
import en from "../messages/security/en.json" with { type: "json" };
import fr from "../messages/security/fr.json" with { type: "json" };

const names = (messages: typeof en) =>
	messages.compliancePage.groups.flatMap((group) =>
		group.items.map((item) => item.name),
	);

test("every compliance reference is tagged, in both locales", () => {
	assert.deepEqual(names(en), names(fr));
	assert.deepEqual(
		names(en).filter((name) => !complianceTags[name]),
		[],
	);
	assert.deepEqual(Object.keys(complianceTags).sort(), [...names(en)].sort());
});

test("filter labels exist for every facet value, in both locales", () => {
	for (const messages of [en, fr]) {
		const copy = messages.compliancePage.filters;
		assert.deepEqual(
			Object.keys(copy.roles).sort(),
			[...complianceRoles].sort(),
		);
		assert.deepEqual(
			Object.keys(copy.domains).sort(),
			[...complianceDomains].sort(),
		);
		assert.deepEqual(
			Object.keys(copy.jurisdictions).sort(),
			[...complianceJurisdictions].sort(),
		);
		assert.match(copy.results, /\{count\}/);
	}
});

test("filters combine role, domain and jurisdiction", () => {
	const all = { role: "all", domain: "all", jurisdiction: "all" } as const;
	assert.equal(
		names(en).filter((name) => matchesCompliance(name, all)).length,
		names(en).length,
	);
	assert.deepEqual(
		names(en).filter((name) =>
			matchesCompliance(name, { ...all, jurisdiction: "fr" }),
		),
		["CNIL / AIPD", "ANSSI / SecNumCloud", "ACPR"],
	);
	assert.deepEqual(
		names(en).filter((name) =>
			matchesCompliance(name, {
				role: "dpo",
				domain: "privacy",
				jurisdiction: "eu",
			}),
		),
		["RGPD / GDPR"],
	);
	assert.equal(matchesCompliance("Unknown", all), true);
	assert.equal(matchesCompliance("Unknown", { ...all, role: "ciso" }), false);
});
