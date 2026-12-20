import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

const { scripts } = JSON.parse(
	readFileSync(new URL("../package.json", import.meta.url), "utf8"),
);

// Exécuter les commandes npm réelles avec un runner déterministe : aucune
// dépendance téléchargée, aucun lancement récursif de la suite complète.
for (const script of ["test:unit", "test:unit:verbose"]) {
	for (const [tsStatus, mjsStatus] of [[0, 0], [7, 0], [0, 9], [7, 9]]) {
		test(`${script} conserve les deux suites et leurs échecs (${tsStatus}/${mjsStatus})`, () => {
			const dir = mkdtempSync(join(tmpdir(), "unit-runner-"));
			try {
				writeFileSync(join(dir, "node"), `#!/bin/sh
case "$*" in
  *--import*) echo TYPESCRIPT; exit "$TS_STATUS" ;;
  *) echo JAVASCRIPT; exit "$MJS_STATUS" ;;
esac
`, { mode: 0o700 });
				const result = spawnSync("sh", ["-c", scripts[script]], {
					encoding: "utf8",
					timeout: 5000,
					env: {
						...process.env,
						PATH: `${dir}:${process.env.PATH}`,
						TS_STATUS: String(tsStatus),
						MJS_STATUS: String(mjsStatus),
					},
				});
				assert.ifError(result.error);
				assert.equal(result.status, mjsStatus || tsStatus);
				assert.equal(result.stdout, "TYPESCRIPT\nJAVASCRIPT\n");
			} finally {
				rmSync(dir, { recursive: true, force: true });
			}
		});
	}
}
