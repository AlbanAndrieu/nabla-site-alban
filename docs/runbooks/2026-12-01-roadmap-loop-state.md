# Boucle roadmap — état au 1er décembre 2026

Demande du propriétaire : « Termine la roadmap ». Skill [`nabla-roadmap-loop`](../../.agents/skills/nabla-roadmap-loop/SKILL.md). Branche `feat/roadmap-20261201`, partie de `master` `f2d2e70`.

## Passe 1

| Item | État | Preuve |
| --- | --- | --- |
| SEC-04 : filtres rôle / domaine / juridiction de la page conformité | CODED, TESTED (L1 + L2 local) | `complianceFilters.test.ts` 3/3 ; filtre + Axe 15/15 sur 5 navigateurs |
| SEC-07 : pas de rafraîchissement du flux CTID dans un onglet caché | CODED | cache CDN 10 min déjà en place |
| P0 AppSec : protection `master`, ZAP production | Vérifié (lecture seule) | ruleset « Protect master » ; ZAP 29/11 success |
| Nuclei : scan sans contournement Vercel, annulé au timeout | CODED, TESTED (L1) | `nucleiWorkflowContract.test.mjs` 5/5 ; prochain run planifié `NOT_RUN` |
| S1 : `npm run test:catalog:v2` | TESTED (L1) | PASS |

## Bloqués

- Validation en production (SEO, SEC-01/02/03/05, S1 visuel, chatbot réel) : la protection anti-bot Vercel répond 429 aux agents.
- A5 Stripe : `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, retrait de `NEXT_PUBLIC_STRIPE_SECRET_KEY` (propriétaire).
- S2/S3 : recette OWNER réelle derrière Cloudflare Access (identité du propriétaire).
- SEC-06 : dépôt fastapi-sample.
- Citations du chatbot : le gabarit RAG d'OpenWebUI est global à l'instance ; le changer touche les autres utilisateurs (décision du propriétaire).
- A4 FinOps : écarté par le propriétaire le 27/11.
