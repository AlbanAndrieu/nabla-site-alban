# Passe roadmap du 21 décembre 2026

## Dépendances précises

| Item | Classe | Blocage | Fiche de recette ou question |
| --- | --- | --- | --- |
| A1 | RUNTIME | Parité Bababou NOT_RUN : candidat et réception Workstation non vérifiés ; #388 déjà fermée | docs/recettes/a1.md |

## Contrôle local et publication

- `node --test unit-tests/httpScanPreflight.test.mjs unit-tests/httpPreflightVectors.test.mjs` : PASS, 60 tests ; preuve hors ligne, sans réception Bababou.
- `npm run quality:agent:fix` : FAIL (`QG_PRECOMMIT_FAILED`). Le hook Biome tente d'installer Node 24.22.1 depuis `nodejs.org`, refusé HTTP 403 par le proxy de la devbox. Ce refus est une limite d'environnement, pas une panne du site.
- Publication L3 : NOT_RUN, prérequis de convergence non satisfait. Aucun hook, workflow, contrôle de sécurité ou configuration Git modifié ; aucun contournement du proxy.
- Responsable de reprise : mainteneur de la devbox pour provisionner l'environnement Node 24.22.1 du hook par la procédure approuvée, ou mainteneur du dépôt sur Workstation autorisée. Déclencheur : environnement du hook disponible, puis relancer fix, commit et contrôle exact SHA avant publication. Les changements restent locaux tant que ce prérequis manque.
