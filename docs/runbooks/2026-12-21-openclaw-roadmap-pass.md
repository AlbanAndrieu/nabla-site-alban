# Passe roadmap du 21 décembre 2026

## Dépendances restant à réceptionner

| Item | Classe | Blocage | Fiche de recette ou question |
| --- | --- | --- | --- |
| A1 | RUNTIME | Parité Bababou NOT_RUN : périmètre Site Alban uniquement ; réception Workstation par le mainteneur avant retrait de redondances | docs/recettes/a1.md |

## Vérifications et blocage de cette passe

- A1 : correctif historique #395 inchangé ; 59/59 tests HTTP locaux PASS
  sur `497c8095baaf1f6eb7da7ac7832e2c78b6c47cdc`. Issue #388 close
  le 15/12, vérifiée en lecture GitHub le 21/12.
- `git diff --check` : PASS.
- `npm run quality:agent:fix` : FAIL environnement avant les contrôles ;
  pre-commit ne peut installer Node 24.22.1 depuis nodejs.org
  (proxy : `403 Forbidden`). Aucun contournement ni changement de hook.
- L3 : NOT_RUN ; `quality:agent:publish -- --status` refuse l'arbre
  non commité (`QG_PUBLISH_DIRTY`). Aucun push ni PR.
- Responsable : mainteneur de la devbox, rendre disponible le runtime
  épinglé des hooks par son mécanisme approuvé. Reprise : coder relance
  le fix puis check/report lorsque cet environnement est disponible.
- Optimisation : omise, aucun défaut de code A1 reproduit et aucune mesure
  de performance pertinente ; ne pas fabriquer un changement de code
  pour ouvrir une PR documentaire. Priorité suivante inchangée : A3.
