---
name: nabla-quality
description: >-
  Run the repository's local-first quality workflow. Use before
  committing/pushing, when QG_* errors appear, or when GitHub Actions quota is
  limited and the exact local publication proof is important.
---
# Nabla local-first quality

Use the repository scripts; do not recreate their checks manually.

## Editing batch

```bash
npm run quality:agent:fix
git status --short
git diff --stat
git diff -- <affected-paths>
```

If the fixer changes files, review them, include the deterministic fixes in the intended commit, and rerun the fix phase until it converges.

## Avoidable agent loops (observed 2026-10-29/30)

- **Last edit, then fix.** Any edit after `quality:agent:fix` (even a test regex) needs another fix pass before handing files over for commit; otherwise Biome, Ruff or `add-trailing-comma` rewrite them in the commit hook and the commit fails.
- **Before a commit is attempted**, run `pre-commit run --files $(git diff --cached --name-only)` and confirm it changes nothing.
- **Source-contract regexes** (`assert.match(source, /…/)`) must tolerate formatter wrapping: use `\s*` / `\s+` between tokens, never a single literal space after `(`, `=` or `,`.
- **New shebang scripts** need Git mode `100755`: `chmod +x` locally and have the file staged; `QG_EXEC_BIT` and `check-shebang-scripts-are-executable` read the index, not the disk.
- **`npm run test:unit`**: if the script still chains suites with `&&`, a `.ts` failure hides the `.mjs` suite; also run `node --test unit-tests/*.test.mjs` before concluding.
- **Contract test vs refactor:** when a test pins removed code, check `git log -S '<snippet>'` first; update the test to the new invariant only if the refactor was intentional.

## Strict publication proof

After the complete batch is committed:

```bash
npm run quality:agent:publish
npm run quality:agent:publish -- --status
```

The first command runs or reuses the strict HEAD/base/toolchain proof. The status command audits an existing proof without rerunning lint/tests/build/browser checks.

For UI changes, inspect the rendered component in its page scope (not just design tokens). The publication gate reuses the production build for local Chromium Axe EN/FR and visual contrast tests before writing proof. Install the pinned Chromium with `npx playwright install chromium` if missing. A discovery-only result (`--list`) is not a browser pass. Auto-fix handles deterministic formatting/lint fixes, not semantic or accessibility defects.

Never publish a dirty tree. Never use `--no-verify`. Never weaken lint, tests, security controls, executable-bit checks, or destructive-diff guards.

Treat the machine-readable outcomes as a decision API:

- `QG_AUTOFIX_REQUIRED` → run the fix phase, review the deterministic diff, commit it, then retry publication;
- `QG_PRECOMMIT_FAILED` → inspect only the failing hook and the files it names;
- `QG_FIX_DID_NOT_CONVERGE` → stop automatic retries and identify the mutating/failing hook;
- `QG_FIX_OSCILLATION` → stop; read only the `QG_FIX_OSCILLATION_HOOKS` and `QG_FIX_OSCILLATION_FILES` lines, which name the hooks and files that modified each pass of the cycle, then reconcile those conflicting formatters;
- `QG_PUBLISH_PROOF_MISSING` / `QG_PUBLISH_PROOF_STALE` → run the strict publication command once; do not pretend the old proof is valid;
- `QG_PUBLISH_BROWSER_FAILED` → inspect the first failed Axe/contrast test or missing browser prerequisite; do not mark Ready without runtime proof;
- `QG_PUBLISH_PROTECTED_BRANCH` / `QG_PUBLISH_DETACHED_HEAD` → stop publication; move the intended work to a named non-default branch before retrying;
- any other `QG_PUBLISH_*` failure → block publication and repair the stated invariant.

For semantic/type/test/security failures, inspect the failing command and affected files only. Do not manually rerun hosted GitHub Actions to diagnose a deterministic local failure.


## Test-output policy

When adding or extending local tests, keep terminal output bounded and actionable without hiding failures:

- print a short failure summary, occurrence count, and the first actionable file/location;
- keep full framework diagnostics, traces, screenshots, reports, or equivalent evidence in test artifacts/log files;
- deduplicate repeated React/browser/framework diagnostics when the same root cause is emitted for several routes or workers;
- bound repeated rule examples (for example Axe nodes) and report the omitted count;
- preserve the original non-zero exit status and never filter, downgrade, or ignore a real test, accessibility, security, type, lint, or runtime failure merely to reduce verbosity.

Prefer reporter/harness-level compaction over changing application behavior or weakening assertions. A compact terminal is an observability interface; artifacts remain the forensic interface.


## Remote-edit synchronization

When repository files are edited through a remote API instead of the canonical workstation checkout:

- match the repository formatter's canonical style before publishing the remote edit;
- if the user reports or commits deterministic formatter output locally, treat that local formatting as authoritative;
- re-read the current PR HEAD before another remote write to the same file;
- do not ask the user to stash deterministic formatting; include it in the intended commit;
- avoid overlapping remote edits while the user is rebasing or resolving the same file.

This prevents API-authored formatting drift from creating avoidable merge/rebase conflicts.

## Parité utile avec nabla-site-bababou (audit 2026-10-20)

- Adopter ses **niveaux de preuve L0 (lecture), L1 (exécution ciblée), L2 (convergence), L3 (publication sur HEAD Git exact)**. Une lecture GitHub ou une CI verte ne vaut jamais publication locale L3 ; journaliser l'état réellement atteint.
- Si GitHub DNS est bloqué, utiliser les fichiers exact-SHA du connecteur ou une archive attestée (sans la prétendre checkout Git), sans relancer de clone identique. Préférer un seul log du premier job défaillant et des fixtures locales courtes.
- Conserver les scans de secrets, le blocage des directives `[skip ci]`, la confidentialité des artefacts et les gates de Preview déjà propres à Alban. **Ne pas copier** les hooks Bababou propres aux documents familiaux, les commandes Dagger ni les tableaux de versions sans inventaire de compatibilité.
- Pour une nouvelle route propriétaire, tester séparément : authorization owner, rejet externe 404, source FastAPI authentifiée, fallback non opérationnel, suppression de secrets dans l'UI. Les secrets Vercel ne sont jamais lus ni imprimés par les tests.
