# Tâches — Convergence des scanners et CTEM

## 1. Résidus A3/H13

- [ ] 1.1 Adopter CLI canonique sur Nuclei/ZAP/Trivy/Semgrep ou OpenGrep/BetterLeaks, conserver CodeQL et gates stables ; tester corpus 38 et refus. #455 : scripts communs aux deux sites et ZAP 2.17.1 codés ; diagnostic/réception Preview encore ouverts (run [51626238248](https://github.com/AlbanAndrieu/nabla-site-alban/actions/runs/51626238248) sur `2e33ba5`, ZAP_NO_REPORT exit 3, pas de finding). Vue normalisée ZAP en lecture (Alban JSON minimisé HIGH, Bababou SARIF MEDIUM/HIGH), CODED/TESTED sur source ; politiques et formats d'import inchangés. Réception réelle et convergence CLI restantes.
- [ ] 1.2 Recetter deux scans autorisés, SARIF valide, ACK DefectDojo, réimport/déduplication, agrégats CTEM et preuve de correction ; aucun scan connecté implicite. Nuclei planifié 21/12 PASS ; ACK et réimport restent NOT_RUN.

Les statuts et preuves historiques résident dans la roadmap liée. Ne cocher qu'après preuve de la tâche ; conserver les limites et NOT_RUN. Aucun changement de priorité.
