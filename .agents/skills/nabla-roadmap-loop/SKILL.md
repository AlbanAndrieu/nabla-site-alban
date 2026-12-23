---
name: nabla-roadmap-loop
description: >-
  Run one unattended Site Alban roadmap pass: deliver code for the triaged item,
  publish it as a Draft PR, never wait for runtime reception or an owner answer.
---
# Nabla roadmap pass — Site Alban

`AGENTS.md` stays canonical. The CPU chooses the work:
`scripts/agent-pass-triage.py` picks one item, and the scheduled shell gate
(`agent-pass-gate.sh`, Codex engine) calls a model only when there is
something to do. Nobody answers during a pass (owner decision of 23/12/2026),
so never ask a question and never stop on one.

## Authority

Do without asking: implement items with their tests, refactor, update the
roadmap rows, commit on the pass branch, run the strict local gate, push the
branch and open or update one Draft PR.

Never: print or commit a secret; bypass a hook, gate or scanner; write to
`master` or force-push; merge or mark Ready; manually dispatch paid GitHub
Actions.

## The pass

1. The gate gives `ITEM` and `COMMAND`. Read only that row and the files it
   names. If an open roadmap PR exists, the triage returns `REUSE_PR_#n`:
   switch to it and add your batch there.
2. Deliver the smallest complete change plus its focused test (L1/L2): code,
   contract test, fixture, script or doc that a later reception will use.
3. Record the new state in the row in one sentence, with the evidence.
4. Under the scheduled gate with Codex (sandbox: `.git` read-only, no L3
   build), do not commit, push or run the publish gate: write the commit
   message to the path the prompt gives and stop. The gate commits, runs
   `check` (L3) outside the sandbox, pushes and opens the Draft PR; a red gate
   comes back as `GATE_*` on the next pass. In an interactive session: commit,
   run `FOLLOW_UP` (`check`), then on PASS `git-agent-push -u origin <branch>`
   and `gh pr create --draft`. Body in French: `## Résumé`, `## Preuves`,
   `## Risque de fusion`.
5. Time left: run `start` again for the next item, at most three items per
   pass, same branch and PR.

## Runtime reception never blocks delivery

The pass has no SSH, LAN, OWNER browser or deployed SHA. When the code part of
an item is done and only that reception remains:

- write `RUNTIME_WAIT` and the link to its `docs/recettes/<id>.md` in the row;
  the triage then skips the row until it changes, without a model call;
- keep the reception steps in that recette, runnable later on the workstation;
- report it as `NOT_RUN`, never as PASS, and publish the code anyway.

## Owner decisions: challenge, default, defer

Only these need the owner: merge or Ready; a new public or WAN exposure;
rotating a secret or choosing a secret value; PIN or hardware key; deleting
data; spending money or a paid plan; payment flow, legal text, weakening auth,
a gate or the OWNER/SERVICE boundary; changing the protected `public/404.html`.

Anything else is not an owner decision. Check the premise first (a probe, a
grep in nabla-compose): on 23/12 the "WAN exposure" of the Keycloak issuer was
already public. Then pick the safest reversible default, apply it, and write
`Défaut appliqué : … (contestable : …)` in the row.

For a true owner decision:

- add or update one entry in `docs/owner-questions.md`, deduplicated by ID,
  with the question, the default kept meanwhile, and what it unblocks;
- mark only that part `OWNER_WAIT`, then continue with the rest of the item or
  the next item.

## Proof per push

`npm run quality:agent:fix`, commit, then on the clean tree
`npm run quality:agent:publish` and `-- --status` (the `check` command runs
the same gate). Report L0–L3 executed, and `NOT_RUN` for every runtime check.

## Cost rules

- No per-pass runbook file and no narrative history in rows: the PR body and
  Git hold the chronology.
- Long output goes through `~/bin/ops-run <name> -- <cmd>`; read the first
  error, not the whole log.
- Do not reread files you just edited; read rows with `grep -n`, not whole
  roadmaps.

## Pitfalls

- Check `node --version` and `npm --version` in the shell that runs the gate.
- The Playwright dev server rewrites `next-env.d.ts`: restore it before commit.
- Source-contract tests read component files by path: when extracting a
  module, point them at the new file without dropping assertions.
- Unit contracts also read Playwright specs (`accessibilityKeyboardContract`):
  run `npm run test:unit` after editing a spec.
- One `next dev` per checkout. Rerun flaky Playwright with `--workers=1`
  before calling it a site defect. Run a11y on the mobile projects too.
