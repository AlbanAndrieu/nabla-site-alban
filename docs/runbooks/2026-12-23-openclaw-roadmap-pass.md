# Passe du 23 décembre 2026

| Item | Classe | Blocage | Fiche de recette ou question |
| --- | --- | --- | --- |
| A1 | RUNTIME | Parité Workstation NOT_RUN : preuves aux SHAs des deux sites manquantes, mainteneur des sites | docs/recettes/a1.md |

| A3 | RUNTIME | Import privé et réception des autres scanners NOT_RUN : accès privé absent ; Nuclei planifié success observé | docs/recettes/a3.md |

| A4 | RUNTIME | Exports Usage authentifiés indisponibles : CPU/mémoire/invocations NOT_MEASURED | docs/recettes/a4.md |

| A2 | RUNTIME | OWNER/LAN et SHAs déployés non reçus ; tests catalogue V2 hors ligne PASS | docs/recettes/a2.md |

| A8 | RUNTIME | PT-01 NOT_RUN : environnement commun indisponible ; moteur local sous PR #428, aucun changement concurrent | docs/recettes/a8.md |

| SEC | RUNTIME | Réception NOT_RUN : SHAs déployés, preuve H21 et import privé FreshRSS non reçus | docs/recettes/sec.md |

| A9 | RUNTIME | Budget opérationnel, SHA déployé et traces privées non reçus ; V3 touche OWNER hors autorisation | docs/recettes/a9.md |

| A6 | RUNTIME | Navigateur de réception, SHA déployé, matériel et Business Hub non reçus | docs/recettes/a6.md |

| SEO-CHATGPT | RUNTIME | SHA servi, profil privé Business Hub et statistiques non reçus | docs/recettes/seo-chatgpt.md |

## Consolidation

1. Statuts : #388 CLOSED observé ; code #395 historique, 59 tests HTTP PASS.
2. Obsolètes : retirer la demande de clôture déjà réalisée, centraliser la réception A1.
3. Priorité : conserver A1 → A3 ; ne retirer aucun contrôle avant parité reçue.

4. A3 : rejet des identifiants non textuels du reçu, test rouge avant correction puis PASS ; aucun workflow, contrôle ou cadence modifié. Consolidation du run Nuclei réel, sans déduction sur les findings.

5. A2/A4/A8 : preuves locales reconfirmées ; réceptions centralisées, sans refaire le code historique ni retirer des wrappers sur le seul inventaire npm. Optimisation mesurée différée : environnement comparable absent, mainteneurs A4/A8 à réception.

## Correctif A1 — bootstrap Python de la PR #429

- Échec reproduit : run Pre-commit `51302130783`, Setup Python : `3.12.10` indisponible pour Ubuntu 26.04/x64. Le manifeste officiel `actions/python-versions` fournit `3.12.16` pour cette plateforme.
- `.python-version`, valeur par défaut mise et six artefacts du verrou alignés sur `3.12.16`. Les empreintes SHA-256 proviennent des assets officiels `astral-sh/python-build-standalone`, release `20261215` ; `mise lock python` a échoué sur son service de métadonnées non accessible, sans installation ni exécution d'artefact téléchargé.
- Contrats locaux : deux assertions rouges avant correction, puis 14 tests PASS ; contrôle ajouté de cohérence du verrou et du lecteur `.python-version` en Pre-commit. Aucun workflow, hook, contrôle de sécurité ni dépendance npm modifié. Mise à jour de correctif de l'interpréteur, pas de nouvelle dépendance applicative.
- Consolidation : conserver A1 prioritaire, ne pas confondre son correctif historique #395 avec ce bootstrap ; parité Bababou toujours dans la fiche A1 existante, aucun doublon de recette.
- Optimisation de performance non entreprise : lot de compatibilité sans mesure représentative ; mainteneur A4 à réception des exports Usage selon `docs/recettes/a4.md`.

## Consolidation SEC

Statuts : 21 tests ciblés PASS ; inventaire corrigé à 92 flux selon le contrat et #422 historique. Doublon retiré : ancienne mention de 91 flux remplacée, sans nouvelle checklist OpenSpec. Priorité inchangée ; recette privée à la charge des mainteneurs Site/FastAPI/Compose.

## Consolidation A9

25 tests support PASS hors ligne ; conserver V3 ouvert sans modifier OWNER, centraliser la recette A9 sans refaire le prompt historique. Priorité inchangée, réception par propriétaire/mainteneur après budget confirmé.

## Consolidation A6

Neuf contrats locaux PASS, recette visuelle non déduite. Réutiliser le runbook production, garder 404 statique et priorités ; matériel et association Business Hub au propriétaire.

## Consolidation SEO-CHATGPT

Deux contrats PASS ; association privée non déduite. Réutiliser Business Hub et A6 plutôt que dupliquer leurs procédures. Priorité inchangée ; aucune action DNS ou WAF.
