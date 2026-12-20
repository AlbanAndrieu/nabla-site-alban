# Passe roadmap du 21 décembre 2026

## Dépendances de réception — 21 décembre

| Item | Classe | Blocage | Fiche de recette ou question |
| --- | --- | --- | --- |
| A1 | RUNTIME | Parité des gates Site Alban/Bababou NOT_RUN : réception des deux clones et SHAs sur Workstation, aucun contrôle retiré | docs/recettes/a1.md |

## Blocage de validation locale

`npm run quality:agent:fix` échoue avec `QG_PRECOMMIT_FAILED` :
l'environnement Biome du hook exige Node 24.22.1 ; son téléchargement depuis
`nodejs.org` est refusé par le proxy (`403 Forbidden`). Le runtime présent
est Node 24.22.3. Aucun changement de version, de hook ou de protection appliqué.
Responsable : mainteneur de la devbox, pour fournir l'environnement épinglé
via le provisionnement autorisé ; puis coder relance la porte avant tout commit.
La politique réseau n'est pas contournée.

Preuves de cette passe : 59/59 tests HTTP ciblés PASS sur le code existant ;
OpenSpec strict 9/9 PASS ; `git diff --check` PASS. Porte initiale du moteur
PASS sur `497c8095baaf1f6eb7da7ac7832e2c78b6c47cdc`, pas sur le diff documentaire.
`pass-triage check` : `ARBRE_NON_COMMITÉ`. Publication L3 NOT_RUN.
Modifications non indexées ; aucun commit, push, PR, déploiement ou recette runtime.
Les réconciliations locales ne sont donc pas encore des livraisons.
Aucune optimisation artificielle ajoutée : correctif A1 déjà intégré et
parité Workstation encore NOT_RUN ; reprise après résolution du blocage de porte.
