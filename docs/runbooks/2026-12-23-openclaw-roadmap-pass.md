# Passe du 23 décembre 2026

| Item | Classe | Blocage | Fiche de recette ou question |
| --- | --- | --- | --- |
| A1 | RUNTIME | Parité Workstation NOT_RUN : preuves aux SHAs des deux sites manquantes, mainteneur des sites | docs/recettes/a1.md |

| A3 | RUNTIME | Import privé et réception des autres scanners NOT_RUN : accès privé absent ; Nuclei planifié success observé | docs/recettes/a3.md |

| A4 | RUNTIME | Exports Usage authentifiés indisponibles : CPU/mémoire/invocations NOT_MEASURED | docs/recettes/a4.md |

| A2 | RUNTIME | OWNER/LAN et SHAs déployés non reçus ; tests catalogue V2 hors ligne PASS | docs/recettes/a2.md |

| A8 | RUNTIME | PT-01 NOT_RUN : environnement commun indisponible ; moteur local sous PR #428, aucun changement concurrent | docs/recettes/a8.md |

## Consolidation

1. Statuts : #388 CLOSED observé ; code #395 historique, 59 tests HTTP PASS.
2. Obsolètes : retirer la demande de clôture déjà réalisée, centraliser la réception A1.
3. Priorité : conserver A1 → A3 ; ne retirer aucun contrôle avant parité reçue.

4. A3 : rejet des identifiants non textuels du reçu, test rouge avant correction puis PASS ; aucun workflow, contrôle ou cadence modifié. Consolidation du run Nuclei réel, sans déduction sur les findings.

5. A2/A4/A8 : preuves locales reconfirmées ; réceptions centralisées, sans refaire le code historique ni retirer des wrappers sur le seul inventaire npm. Optimisation mesurée différée : environnement comparable absent, mainteneurs A4/A8 à réception.
