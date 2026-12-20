# Passe roadmap du 21 décembre 2026

## Dépendances restantes

| Item | Classe | Blocage | Fiche de recette ou question |
| --- | --- | --- | --- |
| A1 | RUNTIME | Parité Bababou NOT_RUN : reçu exact-SHA absent ; #388 déjà close | docs/recettes/a1.md |

## Vérifications et blocage de publication

- Tests ciblés A1 : **PASS**, 21 tests HTTP/bootstrap et 14 tests qualité.
- `git diff --check` : **PASS** ; changements documentaires locaux non indexés.
- `npm run quality:agent:fix` : **FAIL**, installation de l'environnement
  pre-commit Biome bloquée : téléchargement Node 24.22.1 depuis `nodejs.org`,
  `Tunnel connection failed: 403 Forbidden`. Aucun contournement du proxy,
  changement de hook ou retrait de contrôle.
- `pass-triage check` : `ARBRE_NON_COMMITÉ` ; pas d'itération validée.
- L3 : **NOT_RUN**, aucune preuve sur un nouveau commit. Aucun commit ni push.
- Responsable du déblocage : mainteneur de la devbox, fournir l'environnement
  Node 24.22.1 requis au cache pre-commit par le mécanisme approuvé. Coder reprend
  fix, commit, check et report lorsque ce prérequis est disponible.
- Suite A1 : parité Workstation **NOT_RUN**, recette `docs/recettes/a1.md`.
  Aucune optimisation entreprise : aucun défaut de code A1 reproduit et porte
  de validation bloquée ; le prochain item reste à attribuer par le moteur.
