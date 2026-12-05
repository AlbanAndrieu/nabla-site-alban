import assert from "node:assert/strict";
import test from "node:test";

import { buildHomelabScriptInventory } from "../scripts/homelab-script-inventory.mjs";

test("inventory includes homelab scripts and tracks npm references", () => {
	const scripts = {
		"audit:homelab": "node scripts/audit-homelab-access.mjs",
		"diagnose:homelab-429": "node scripts/diagnose-homelab-429.mjs",
		lint: "eslint .",
	};
	const files = [
		"audit-homelab-access.mjs",
		"diagnose-homelab-429.mjs",
		"homelab-audit-policy.mjs",
		"measure-site-lighthouse.mjs",
		"README.md",
	];

	const inventory = buildHomelabScriptInventory(scripts, files);

	assert.deepEqual(
		inventory.map((entry) => entry.file),
		[
			"audit-homelab-access.mjs",
			"diagnose-homelab-429.mjs",
			"homelab-audit-policy.mjs",
		],
	);

	const auditEntry = inventory.find((entry) => entry.file === "audit-homelab-access.mjs");
	assert.ok(auditEntry);
	assert.equal(auditEntry?.referenced, true);
	assert.deepEqual(auditEntry?.npmRefs, ["audit:homelab"]);

	const policyEntry = inventory.find((entry) => entry.file === "homelab-audit-policy.mjs");
	assert.ok(policyEntry);
	assert.equal(policyEntry?.referenced, false);
	assert.deepEqual(policyEntry?.npmRefs, []);
});
