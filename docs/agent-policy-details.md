# Agent operations reference — load on demand

Operational detail relocated from `AGENTS.md` on 30 October 2026 to reduce recurring model context.
The short `AGENTS.md` retains the mandatory safety contract and this page provides the expanded procedures.

## Capabilities before diagnostics

| Available resources | Preferred work | Never infer |
| --- | --- | --- |
| Workstation, full Git checkout, Node 24/npm 12 and deps | `just context`, focused unit tests, Playwright FR/EN, `just audit-owner` only from authorized LAN, then strict L3 | LAN access or healthy service from local Git presence |
| Workstation with Git but missing deps | `just node22-fast` L1, static/shell checks, local offline cache; `npm ci` only when intentionally allowed | Typecheck/build/L3 PASS |
| Codex/remote agent with GitHub connector only | exact-HEAD code review, docs/skills, targeted source contracts and safe Draft PR; obtain immutable source snapshot if available | Host resources, live probes, OWNER identity, browser acceptance or L3 PASS |

The task router `scripts/agent-task-context.mjs` reports `LOCAL_READY`, `LOCAL_LIMITED` or `REMOTE_SOURCE` without network calls. `AGENT_EXECUTION_MODE=offline` (alias `remote`) forces conservative routing. `workstation` never upgrades a missing checkout to a valid proof. No diagnostic script must run on a network the agent cannot actually reach. Use explicit `BASE_URL` and `HOMELAB_AUDIT_EXPECT` for real network audits and redact all findings. Keep `CLAUDE.md` as `@AGENTS.md` (no duplicate policy).

### Configuration Codex du dépôt

[.codex/config.toml](../.codex/config.toml) borne à trois le nombre de tâches
déléguées simultanées pour les clients qui chargent la configuration d'un
projet approuvé. Réserver la délégation aux analyses indépendantes et laisser
chacune travailler dans sa propre worktree. Le choix du modèle, les permissions
et les connecteurs restent configurés côté utilisateur ou organisation.
Pour une passe roadmap, le routeur accepte `--task roadmap` et indique le
skill à lire ainsi que les commandes disponibles sans `just`.

## Anti-conflit entre agents et réutilisation des PR (14 novembre 2026)

Le dépôt a déjà plusieurs agents (Claude Code sur workstation, Codex distant) : **un worktree isolé par agent**, **une PR ouverte par lot cohérent**, et aucune modification concurrente aveugle. Les PR fusionnées #305/#306 servent d'historique, pas de branches de travail.

| Étape | Workstation Claude Code | Codex via connecteur |
| --- | --- | --- |
| Avant toute édition | `node scripts/agent-pr-guard.mjs --paths AGENTS.md scripts/...` (GitHub CLI `gh` authentifié) | Lire les PR ouvertes et les fichiers modifiés via GitHub |
| Si chevauchement | Réutiliser l'unique PR compatible ; sinon arrêter et réconcilier les périmètres | Conserver le numéro de PR compatible et son HEAD SHA |
| Avant push/écriture | `just pr-guard`, `git fetch` si base obsolète ; publication L3 sur le checkout propre | Vérifier une nouvelle fois HEAD et SHA du blob, mise à jour conditionnelle |
| Absence d'accès | `PR_GUARD_GITHUB_UNAVAILABLE` = **BLOCKED** ; ne jamais présumer la liste vide | `NOT_RUN` et aucune publication sans contrôle d'ownership |

Codes : `PR_GUARD_REUSE` recommande une PR ouverte existante (sortie 4) ; `PR_GUARD_CONFLICT` bloque les collisions ; `PR_GUARD_HEAD_CHANGED`, `PR_GUARD_BASE_STALE`, `PR_GUARD_PR_NOT_OPEN` et `PR_GUARD_HEAD_NOT_PINNED` empêchent une publication basée sur des refs obsolètes. Le contrôle est **lecture seule** ; il ne sérialise pas des machines différentes : le push doit rester en fast-forward et l'API GitHub doit vérifier le SHA attendu. Pas de force-push ni de fermeture/réouverture automatique de PR. Une PR distincte est justifiée **uniquement si aucune PR ouverte ne correspond au périmètre**. Le rapport doit nommer explicitement les limites de cette détection par chemins (les conflits sémantiques restent à examiner).

### Rebase and reconciliation before any new patch

Once the current PR owner is selected, compare its head and `origin/master`.
On a **clean, dedicated worktree** run `git fetch origin master` and
`git log --left-right --oneline HEAD...origin/master`. If the base has
advanced, resolve `git rebase origin/master` one conflict at a time,
preserving the concurrent changes and the CI/quality contracts. If a
published branch cannot be safely rewritten, use a reviewed non-force
merge rather than `git push --force`. In this repository force-push is
forbidden by `AGENTS.md`; the `agent-pr-guard` and publish gate must
both see a current HEAD before any push.

Never create a second PR to fix the first PR's conflicts. Group incidental
formatter/roadmap fixes into one reviewed commit after targeted tests,
then run L3 once. The only publication exceptions are a production
stability/security correction needing immediate rollout or a completed
cross-service migration with dependent consumers updated. Do not use
`[skip ci]` or auto-merge, and never count a remote CI status as local L3.

## FastAPI → React agent optimizations (30 October 2026)

These are the transferable practices from the FastAPI Sample agent discussions.
Use the existing Site Alban scripts; do not fork a second CI classifier, test runner,
publication cache, or quality gate. This section is a decision map, not an alternative authority.

| Change scope | First low-cost check | Additional required evidence |
| --- | --- | --- |
| Agent docs or rules | `node --experimental-strip-types --test unit-tests/agentOfflineLoop.test.ts` | `npm run quality:agent:publish` on clean Node 24 checkout before release |
| React UI, i18n, accessibility | Closest `unit-tests/*` contract, `npm run typecheck` | Matching Playwright FR/EN, Axe/keyboard/mobile, exact Preview SHA |
| Homelab catalog or cards | Specific homelab contract, `just node22-fast` if toolchain fits | OWNER/SERVICE/WAN boundary, stale-cache and 401/403 vs outage scenarios |
| CI or shell | `bash -n` and focused CI contract; ShellCheck where available | Existing `scripts/ci-scope.sh`, L3 quality gate; do not waive security checks |
| Unrecognized or cross-cutting files | Fail closed: classify as application-relevant and review | Full Node 24 lint/typecheck/unit/build/security checks |

**Fast task hint:** run `just agent-context agent` (or `ui`, `homelab`, `ci`,
`security`) after `just context`. It shows only the current branch, short HEAD,
worktree state, cached base state, one guide, first check and next check.
The equivalent direct command is `node scripts/agent-task-context.mjs --task ui`.
The hint never executes a test, publishes a branch, contacts a service,
reads `.env` files or claims an L3 proof. An unknown task fails closed.
If Git metadata is missing it exits nonzero and reports `UNAVAILABLE`.
The existing `just node22-fast` L1 profile includes its 5 unit contracts;
the full publication gate remains separate.
Rules for the working loop:

1. Inspect the current PR HEAD, base and at most **12 paths** (`just context`).
2. Choose **one** focused contract by changed path; expand only on a failure.
3. Read the **first failing job and step**, capped to **20 log lines**; store full logs privately.
4. Run the existing fix convergence loop once per cohesive edit batch; stop on oscillation.
5. Cache proofs only through existing publish scripts keyed by HEAD, base, toolchain and lockfile.
6. Never classify an untested or blocked probe as healthy: use `UNKNOWN`, `NOT_RUN` or `BLOCKED`.
7. Record only a compact PR summary: code change, tests that ran, exact SHA, first blocker, next action.

**Cost controls:** no remote skill installation, no repeated DNS/npm/CI retries,
no broad documentation preload, no automatic CI reruns, no merge and no sensitive outputs.
Do not spend GitHub Actions minutes to diagnose a local formatting failure.
## Network-free agent loop

Start with `just context` (bounded local Git summary) then `just preflight` (cached refs). Never
repeatedly retry blocked GitHub/DNS/codeload/npm endpoints. If available, obtain the exact-HEAD
Dagger `source-snapshot-<SHA>` using the connected GitHub service. Verify workflow HEAD plus
artifact SHA-256 with `just snapshot-check ZIP SHA DIGEST OUTPUT`. Such a source-only archive lacks
`.git` and `node_modules`: **never** treat it as an exact publication proof. Targeted tests are
still useful: `just source-check` runs an offline smoke, not a publish gate.

When network works, fetch once, then run `bash scripts/agent-doctor.sh` and `mise run hooks` on a
real checkout. Offline preflight is not remote freshness, dependency validation, or permission to
publish.

## Fast Node 22/npm 10 smoke

With only Node 22/npm 10, `just node22-fast` runs a **dependency-free L1 suite**; it never
replaces the Node 24/npm 12 `npm run quality:agent:publish` gate
(`docs/runbooks/node22-fast-local.md`).

## OBSERVE → ROUTE → CHANGE → FIX → REVIEW → PROVE → PUBLISH

1. OBSERVE exact HEAD/branch/base and status/stat using `just context`.
2. ROUTE one skill: `nabla-maintenance`, `nabla-ci-debug`, `nabla-quality`, `nabla-review`,
   `nabla-pr`. Load framework/browser skills only when needed.
3. CHANGE one on-theme cohesive batch, preserving security, API and E2E contracts.
4. FIX with `npm run quality:agent:fix` on a complete Git checkout; inspect changed paths only.
5. REVIEW with a focused `nabla-review` before non-trivial publication.
6. PROVE on a committed clean tree with `npm run quality:agent:publish`, then `-- --status` (exact
   HEAD/base/toolchain proof).
7. PUBLISH once to the confirmed non-default branch and inspect the exact-HEAD CI. In an API-only
   environment without a runnable checkout, explicitly disclose missing proof and validate narrowly
   before any reviewed write.

Never write, push, delete or merge `master`, never omit branch on API mutations, force-push, use
`--no-verify`, skip CI via commit messages, weaken tests/SAST/secrets/quality gates, or merge a PR
without an explicit user instruction. Stop on stale base, unknown HEAD, oscillator, dirty proof or
scope creep.

Keep PRs **Draft** while iterating; mark Ready (which starts required CI) only on user direction or
the publication gate. Measure with `scripts/github-actions-usage.py` before adding CI jobs or
artifacts: `docs/github-actions-cost.md`.

## Context and evidence budget

Inspect exact HEAD → workflow → failed job → failed step → only matching log lines; expand to
artifacts when needed. Never loop on statuses. `QG_AUTOFIX_REQUIRED` means local formatter fix, not
broad CI log reading; `QG_FIX_OSCILLATION` and `QG_PUBLISH_*` block publication. Report changed
paths, tests, HEAD and remaining blockers, not verbose successful test output.

Roadmaps: `docs/quality-roadmap.md` and `docs/homelab-roadmap.md`. Roadmap=open;
runbook=operations; incident=history; contract=invariant; Git=chronology.
Load `docs/agent-frontend-standards.md` before frontend, a11y, i18n, SEO, print or perf edits.
Do not mutate OpenCode V1/V2 schema without checking installed version.

---

## Mandatory agent publish policy

Agents must never publish changes immediately after editing files.

Before every `git push`, GitHub API file update, or other remote repository mutation:

1. Confirm the target is a dedicated non-default branch and is **not** `master`.
2. Run `npm run quality:agent:fix` from a local checkout after the editing batch and let it
   converge without inspecting intermediate formatter passes.
3. Review `git status --short` and `git diff --stat`, then inspect only the affected diff necessary
   to confirm the deterministic fixes are safe; commit the complete intended batch.
4. Run or reuse `npm run quality:agent:publish`; when repository hooks are installed, the versioned
   pre-push hook calls the same proof-aware wrapper automatically. For a local-only merge
   justification or quota outage, capture `npm run quality:agent:publish -- --status` after the
   successful pass so the PR records the exact HEAD/base/toolchain evidence without rerunning the
   gate.
5. When hooks are unavailable, or for an API-only mutation path with an executable checkout,
   explicitly run `npm run quality:agent:publish` until it succeeds before publishing.
6. Fix every non-auto-fixable formatter, linter, YAML, workflow, configuration, unit/contract,
   type, executable-bit, destructive-diff, or security-check failure caused by the change.
7. Verify `git status --short` is empty after the strict publication gate, then publish through a
   pull request.

`mise run hooks` (also run by Copilot setup) installs the `pre-commit` hook and the versioned
`pre-push` hook that invokes `scripts/agent-publish.sh`.

An API-only agent must not use remote writes to bypass local hooks: without a runnable checkout it
reports it, runs the closest deterministic validations, keeps the patch minimal,
inspects CI immediately, and never claims an unexecuted local gate passed.

Never bypass repository hooks with `git push --no-verify`. Never weaken or disable formatter, lint,
security, YAML, workflow, generated-file, or validation rules merely to make a push or CI build
pass. Never put CI skip markers or a `skip-checks: true` trailer in commits; docs-only and
maintenance PRs rely on the path/scope classification instead.

### Post-merge remediation is recovery only

`.github/workflows/post-merge-quality-remediation.yml` is a recovery safety net for a failed or timed-out `CI (Quality and Security)` run after a push has already reached `master`. GitHub only activates this `workflow_run` trigger once the workflow file exists on the default branch. It may create a non-default automated remediation PR when deterministic formatter/pre-commit fixes converge, or a diagnostic issue when they do not or when GitHub refuses PR publication/validation.

Agents must never rely on this post-merge workflow as justification for publishing a branch with a failing or unexecuted quality gate. The mandatory pre-publish policy above remains authoritative. An automated remediation PR is itself untrusted until its explicitly dispatched Quality/Security validation succeeds and it is reviewed/merged through the normal PR path.

### Employer NDA validation gate

Publishing an employer's non-public data (internal KPIs, projects, clients, incidents, tools or
links) is a security gate. That employer's explicit validation on the PR (approver role, employer,
PR link) must exist before merge. It is recorded as an `employer-data` allow entry in
`scripts/security/nda-guard.json`, which `unit-tests/ndaGuard.test.mjs` and the `nda-guard`
pre-commit hook enforce. Agents never add, widen or reclassify such an entry without that
validation relayed by the owner, and never invent an approver or a link. Procedure:
`.agents/skills/nabla-nda-guard/SKILL.md`.

Private keyword lists are merged from `NDA_KEYWORDS`, the checkout's `.nda-keywords.local` and
`~/.nda-keywords.local`; findings name only `<source>:private-<line>`. Agents never read or print
these lists, never run the gate with a substitute `HOME` to hide a private finding, and report
`NDA_PRIVATE_LIST_NOT_RUN` instead of a pass when no list is present. A private finding the owner
reviews as safe is recorded as a `reviewed` line fingerprint (`--fingerprint <path>:<line>`); it
covers that exact line only, and agents add one only on the owner's explicit statement in chat.

## Legacy static 404 rendering exception

`public/404.html`, the public `/404` presentation, and `app/global-not-found.tsx` are an
**intentional rendering exception to the Next.js migration**.

The current static 404 presentation is preferred over a fully native React/Next rewrite and must be
preserved unless the user explicitly approves that architectural migration in the current task.

Agents must therefore:

- keep `public/404.html` as the rendering source of truth for the custom 404 presentation;
- keep `app/global-not-found.tsx` loading the trusted static body via
  `loadPublicHtmlFragment("404.html", ...)`, or an equivalent static-fragment integration that
  preserves the same rendered result;
- preserve the established visual effect, layout, copy, animations, home CTA, analytics
  integration, widget integration, 404 HTTP status and `noindex` behavior;
- **not replace the 404 with fully native Next/React markup or migrate its styling wholesale into a
  CSS module merely for architectural consistency**;
- not remove `public/404.html` as dead or legacy code while this exception is active;
- keep `app/global-not-found.tsx` as the application-wide unmatched-route handler and do not add
  root `app/not-found.tsx` unless segment-level `notFound()` behavior is explicitly required;
- treat `tests/not-found.spec.ts`, including its static cloak/style assertions, as an intentional
  regression contract rather than obsolete implementation detail.

Safety, compatibility, accessibility or browser fixes may be made around the static integration
when they preserve the established rendered behavior. Any architectural change that stops loading
`public/404.html` requires explicit user approval first.

## Next.js documentation

Use the exact relevant guide under `node_modules/next/dist/docs/` after checking the installed Next.js version. Do not load broad documentation indexes.

## CI sur les branches de PR

Le Pre-commit canonique s'exécute en Draft et Ready, sans filtre de chemins, sur le HEAD exact. Les workflows de build, Preview et DAST conservent leurs conditions et leurs contrôles existants. Interdiction de toute directive globale de skip CI dans les commits de PR, y compris les messages de synchronisation hérités de Semantic Release. Utiliser un message de merge explicite et neutre. Ne pas modifier les rulesets ou utiliser `pull_request_target` pour exécuter le code de la PR ; vérifier les contrôles requis du HEAD exact avant fusion. Les commits du bot release sur master restent une exception distincte. La gate Pre-commit indépendante est ajoutée sans retirer la gate existante Ready ; leur recouvrement reste temporaire jusqu'à preuve de parité.

## Pass-triage integration

For agent passes, use the reviewed [canonical engine](https://github.com/AlbanAndrieu/nabla-openclaw/blob/master/scripts/coder/devbox-pass-triage.py); [extension roadmap and contract](https://github.com/AlbanAndrieu/nabla-openclaw/pull/57). Keep the current Node guard and quality workflow until the integrated path is verified.
Target: the common `pass-triage start --root /absolute/worktree` then `check` and `report` with that same root, with existing Site Alban PR guard, quality and OWNER/privacy checks as a registered extension if needed; never a second autonomous engine. Keep existing checks and workflows until parity at the exact SHA is proven. Do not fetch or install extension code automatically; local repo policy remains authoritative. See the roadmap; plugin implementation and runtime reception are `NOT_RUN` until proven.

`start` and `check` return `EN_COURS` after `AGENT_PASS_WAIT` seconds (default 110, maximum 1800). When the tool supports background commands with an end notification (Claude Code `run_in_background`), run them once with `AGENT_PASS_WAIT=1800` instead of repeating the call: every repeat rereads the whole conversation context. Keep the default for tools limited to 120 seconds.

Explicit **CODE_READY** at the start of the status/action cell selects a source-work tranche. **RUNTIME_WAIT**, **DEPENDENCY_WAIT**, **OWNER_WAIT**, **PARKED**, and **CLOSED** are excluded; historical rows and cited states cannot override an explicit canonical status. UX-01/UX-02 run after A6 before AUTH; UX-02 is dependency-waiting until UX-01 code ships. Then SEC and homelab subrows remain candidates. `start` remembers only the selected canonical row in `roadmap-seen.json`; unchanged for 24 h yields ROADMAP_UNCHANGED. No eligible task yields ROADMAP_IDLE; incomplete GitHub observations also return ACTIONABLE : non, never implicit approval. The existing Compose gate skips model calls for these results. `check` does not skip seen rows.

Do not attempt SSH, infer LAN/OWNER or ask the operator to execute commands, install dependencies, provide credentials or validate receipts. Exact-SHA source, dependency-free tests and public/synthetic fixtures are preferred. Park unavailable receipts as NOT_RUN in their existing recipe, continue the next CODE_READY tranche and resume only on authorized evidence. A genuine reserved decision is documented without a question in `docs/owner-questions.md`; no unauthorized fallback. No automatic runtime scan, config apply, gate weakening, or paid rerun.

Roadmap passes (`nabla-roadmap-loop`) run the repository-local triage, same CLI as the Compose and FastAPI Sample engines: `python3 scripts/agent-pass-triage.py start|check|report --repo-root "$PWD" --run-id "$ID"` from a clean clone on a non-default branch. It chains the L3 gate (`npm ci`, then `npm run quality:agent:publish`, PASS only with `QG_PUBLISH_PROOF_WRITTEN`, or `QG_PUBLISH_PROOF_REUSED` for a proof already written for the same HEAD, base and toolchain, in the log), open-PR health, master CI and the roadmap priorities, and returns exactly one `ITEM`. The explicit status controls selection as above; A5 is parked, AUTH stays last. A missing runtime receipt does not block unrelated safe source work. It reads GitHub and writes only under the git-dir; it never merges, pushes or deploys. It does not replace `agent-pr-guard.mjs`; parity with the canonical engine stays PT-01 (`NOT_RUN`) before any switch. Reports link each verdict word to its definition on `/quality-glossary` (`report --links markdown|slack|none`, default `markdown`; use `slack` when the text is posted to Slack, which renders `<url|?>` and not Markdown links).
