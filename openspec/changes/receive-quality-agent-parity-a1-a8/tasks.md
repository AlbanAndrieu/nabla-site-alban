# Tâches — Qualité et parité du moteur agent

## 1. Résidus A1/A8/PT-01

- [ ] 1.1 A1 : confirmer gates locales et GitHub exact HEAD, #388 CLOSED (23/12), ne pas rejouer le correctif. Vérifier parité Bababou avant déduplication ; #455 rapporte zéro écart entre branches mais réception complète NOT_RUN.
- [ ] 1.3 A1 [CODE] : reproduire et corriger les trois échecs Playwright Preview du 24/12 (SHA `2e33ba5`, run [51626238410](https://github.com/AlbanAndrieu/nabla-site-alban/actions/runs/51626238410)) : cache HEAD 404, filtre CTID ambigu, assertion 91→92 ; préserver 404/noindex et couverture. Valider sur SHA candidat, sans relance payante automatique.
- [ ] 1.2 A8 : réutiliser extension PT-01 existante, tester choix ITEM, statuts et reçus avec fixtures, mesurer temps/coût/fiabilité avant retrait du wrapper.

Les statuts et preuves historiques résident dans la roadmap liée. Ne cocher qu'après preuve de la tâche ; conserver les limites et NOT_RUN. Aucun changement de priorité.
