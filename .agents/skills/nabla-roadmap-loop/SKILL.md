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
item: the A ranks, then UX-01/UX-02 before AUTH, then SEC and homelab subrows.
An explicit **CODE_READY** at the start of the status/action cell selects code
without requiring a private runtime receipt. **RUNTIME_WAIT**, **OWNER_WAIT**,
**DEPENDENCY_WAIT**, **PARKED**, **CLOSED** are skipped. History cannot override
a tagged row. UX-02 stays DEPENDENCY_WAIT until UX-01 code is delivered.
An unchanged row is skipped for 24 h; no eligible row → ROADMAP_IDLE,
no model call. Missing GitHub observations → no publication, no model retry.

No SSH, LAN/OWNER, secrets or operator availability may be inferred. No request
for the owner to run commands, supply credentials, install tools or validate.
Use exact-SHA source, dependency-free tests and public/synthetic fixtures; park
unavailable receipts in `docs/recettes/<id>.md` as NOT_RUN and continue to the
next CODE_READY item. Resume receipts only when authorized evidence appears.
True decisions stay documented in `docs/owner-questions.md` without escalation
or implicit permission. Runtime/state claims and L3 remain evidence-gated.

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
