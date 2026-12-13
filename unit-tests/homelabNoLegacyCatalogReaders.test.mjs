import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";

const ROOT = new URL("../", import.meta.url);
const SOURCE = /\.(?:ts|tsx|mjs|js|json)$/;
// H17: nabla-compose may delete its legacy exports only once no site code reads them.
// Only catalogue/health v1 is legacy: RSS /v1 is a separate, valid schema.
const LEGACY_READERS =
	/\/api\/homelab-(?:services|topology)\b|\/api\/site\/(?:catalog|health)\/v1\b|catalog\/generated\/|operator-inventory|service-topology\.json|homelab-services\.json/;

async function* sources(dir) {
	for (const entry of await readdir(new URL(dir, ROOT), {
		withFileTypes: true,
	})) {
		const path = `${dir}/${entry.name}`;
		if (entry.isDirectory()) yield* sources(path);
		else if (SOURCE.test(entry.name)) yield path;
	}
}

test("no runtime code reads V1 routes or nabla-compose legacy catalog exports", async () => {
	const offenders = [];
	for (const dir of ["app", "lib", "components", "scripts"]) {
		for await (const path of sources(dir)) {
			if (LEGACY_READERS.test(await readFile(new URL(path, ROOT), "utf8")))
				offenders.push(path);
		}
	}
	assert.deepEqual(offenders, []);
});

test("H17 rejects upstream catalogue and health V1 without blocking unrelated V1 schemas", () => {
	for (const legacy of [
		"/api/site/catalog/v1",
		"/api/site/health/v1",
		"https://example.invalid/api/site/catalog/v1?scope=service",
		"/api/homelab-services",
		"catalog/generated/entities.json",
	]) {
		assert.match(legacy, LEGACY_READERS, legacy);
	}
	for (const current of [
		"/api/site/catalog/v2",
		"/api/site/health/v2",
		"/api/site/rss/v1",
		"/api/homelab-catalog-v2",
		"/api/homelab-health-v2",
	]) {
		assert.doesNotMatch(current, LEGACY_READERS, current);
	}
});
