# Passe du 21 décembre 2026 — A1

Pourquoi : premier item P0 imposé, rendre la preuve qualité exploitable
sans répéter les correctifs intégrés. Base `497c8095baaf1f6eb7da7ac7832e2c78b6c47cdc`.

Preuves : porte hors ligne PASS ; 33 tests ciblés historiques PASS ; 8 nouveaux
scénarios des runners npm PASS. #388 CLOSED depuis le 15/12, #390/#395 fusionnées.
Le test nouveau exécute les commandes du package avec un runner déterministe :
il vérifie la propagation des statuts, pas les assertions métier de toute la suite.
Aucun gain de performance revendiqué ; refactoring omis, aucun défaut restant
reproduit dans ce périmètre. Reprise si un échec réel l'exige, par coder.

| item | classe | blocage | fiche de recette ou question |
| --- | --- | --- | --- |
| A1 | RUNTIME | Parité Bababou NOT_RUN : aucun reçu comparatif dans cette passe mono-dépôt | docs/recettes/a1.md |
| A1 | CODE | Publication bloquée : quality:agent:fix échoue en installant Node 24.22.1 pour Biome, téléchargement nodejs.org refusé HTTP 403 par le proxy ; hooks et contrôles inchangés | Mainteneur devbox : fournir l'environnement pré-commit épinglé via le provisionnement autorisé ; reprendre fix/check/report ensuite |

L3 NOT_RUN (prérequis pre-commit indisponible). Aucun commit ni push ; changements
locaux conservés. Validation OpenSpec NOT_RUN : CLI verrouillé non installé ;
seul l'index de réception est réconcilié, aucune spec modifiée.
