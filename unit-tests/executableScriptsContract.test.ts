import assert from "node:assert/strict";
import { stat } from "node:fs/promises";
import test from "node:test";

test("critical quality, performance and Preview shell entrypoints remain executable", async () => {
	const scripts = [
		"scripts/quality-gate.sh",
		"scripts/agent-quality-gate.sh",
		"scripts/ci-scope.sh",
		"scripts/ci-performance-budget.sh",
		"scripts/verify-master-baseline.sh",
		"scripts/publish-vercel-preview-checkpoint.sh",
	] as const;
	const stats = await Promise.all(
		scripts.map((path) => stat(new URL(`../${path}`, import.meta.url))),
	);

	for (const [index, fileStat] of stats.entries()) {
		assert.notEqual(
			fileStat.mode & 0o100,
			0,
			`${scripts[index]} must remain executable`,
		);
	}
});

test("every scripts/ file with a shebang is executable (pre-commit check-shebang-scripts-are-executable)", async () => {
	const { readdir, readFile } = await import("node:fs/promises");
	const dir = new URL("../scripts/", import.meta.url);
	const entries = await readdir(dir, { withFileTypes: true });
	const offenders: string[] = [];

	for (const entry of entries) {
		if (!entry.isFile()) continue;
		const url = new URL(entry.name, dir);
		const head = (await readFile(url, "utf8")).slice(0, 2);
		if (head !== "#!") continue;
		if (((await stat(url)).mode & 0o100) === 0) offenders.push(entry.name);
	}

	assert.deepEqual(offenders, []);
});
