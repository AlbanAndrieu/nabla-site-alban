---
name: nabla-roadmap-loop
description: >-
  Site Alban adapter of the canonical pass skill (nabla-openclaw
  nabla-roadmap-pass): local triage, L3 gate and toolchain pitfalls only.
---
# Roadmap pass — Site Alban adapter

The common behaviour (no questions, challenged owner decisions, safe defaults,
`RUNTIME_WAIT`, publication per executor, report) is the canonical skill
`workspaces/coder/skills/nabla-roadmap-pass/SKILL.md` in nabla-openclaw; the
scheduled gate (`agent-pass-gate.sh`) copies it into the prompt. `AGENTS.md`
stays canonical. This file keeps only what is specific to this repository.

## Triage

`scripts/agent-pass-triage.py start|check|report --repo-root "$PWD"` picks one
item: the A ranks, then `SEC-01`–`SEC-07`, then homelab `S1`–`S9`. Rows marked
`OWNER_WAIT`, `RUNTIME_WAIT`, `PARKED` or `CLOSED` are skipped; an unchanged
row already proposed is skipped for 24 h. Reception steps live in
`docs/recettes/<id>.md`; true owner decisions in `docs/owner-questions.md`.

## L3 gate

`npm run quality:agent:fix`, commit, then on the clean tree
`npm run quality:agent:publish` and `-- --status` (the `check` command runs the
same gate). Node 24 and npm 12, checked in the shell that runs the gate.

## Repository limits

Changing `vercel.json`, security headers (CSP, HSTS), OWNER/SERVICE access
rules or the protected `public/404.html` is an owner decision. Run
`nabla-nda-guard` before mentioning an employer.

## Pitfalls

- The Playwright dev server rewrites `next-env.d.ts`: restore it before commit.
- Source-contract tests read component files by path: when extracting a
  module, point them at the new file without dropping assertions.
- Unit contracts also read Playwright specs (`accessibilityKeyboardContract`):
  run `npm run test:unit` after editing a spec.
- One `next dev` per checkout. Rerun flaky Playwright with `--workers=1`
  before calling it a site defect. Run a11y on the mobile projects too.
