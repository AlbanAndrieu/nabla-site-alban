# Tâches — Qualité et parité du moteur agent

## 1. Résidus A1/A8/PT-01

- [ ] 1.1 A1 : confirmer gates locales et GitHub exact HEAD, #388 CLOSED (23/12), ne pas rejouer le correctif. Vérifier parité Bababou avant déduplication ; #455 rapporte zéro écart entre branches mais réception complète NOT_RUN.
- [ ] 1.3 A1 [CODE] : reproduire et corriger les trois échecs Playwright Preview du 24/12 (SHA `2e33ba5`, run [51626238410](https://github.com/AlbanAndrieu/nabla-site-alban/actions/runs/51626238410)) : cache HEAD 404, filtre CTID ambigu, assertion 91→92 ; préserver 404/noindex et couverture. Corrections source #456 : filtre `Source` exact, nombre déclaré calculé depuis le registre canonique. HEAD 404 CODED/TESTED : la suppression du proxy (#385) avait perdu `no-store` et `noindex` sur les `.html` inconnues, rétablis par une règle `headers()` statique, assertion inchangée ; Preview NOT_RUN ; valider sur SHA candidat lorsque la preuve est disponible, sans relance payante automatique ni demande opérateur.
- [ ] 1.2 A8 : réutiliser extension PT-01 existante, tester choix ITEM, statuts et reçus avec fixtures, mesurer temps/coût/fiabilité avant retrait du wrapper.
- [x] 1.4 A8 [CODE] : états explicites de la roadmap, séparation code/recette, triage UX et arrêt sans appel modèle quand seuls les reçus restent. Preuve #456 : 31 tests Python et 8 tests Node du routeur L1 PASS (26 Python avant ; régressions nouvelles rouges sur ancien moteur), limites L2/L3/runtime NOT_RUN. Ne pas considérer PT-01 reçu.

## PT-01/R2 — delta de conformité (25/12/2026)

- [ ] 1.5 [CODE] Étendre les fixtures du triage Site : CODE_READY, RUNTIME_WAIT, Ready indépendante, UX/code versus format/doc, conservation 404/noindex, gate ou SHA absent, A5 différé ; routes attendues comparables avec Bababou. Réutiliser les tests Python/Node existants, pas de routeur local. Tranche 30/12 CODED/TESTED : reprise des seules Draft confirmées, Ready et statut absent exclus (deux régressions rouges avant correction), A5 différé, gate NOT_RUN et reçu sans SHA ; 35 tests Python PASS. États CODE_READY/RUNTIME_WAIT déjà couverts. Quatre contrats Node existants de portée maintenance/application et 404/noindex PASS (`ciScope.test.ts`, `maintenanceScopeParity.test.ts`, `staticLocaleRouting.test.ts`) ; lecture pure de roadmap extraite sans nouveau routeur. La comparaison des routes FORMAT/DOC/CODE avec l'adaptateur commun reste NOT_RUN : contrat/version compatible non reçu dans le dépôt Site ; cette tâche reste ouverte, sans inventer un routeur local.
- [ ] 1.6 Lorsque le contrat PT-01/R2 est disponible, vérifier adaptateur Site/politiques communes et rapport à SHA exact avec Bababou ; corriger seulement les écarts de parité. Réception réelle (trois passes, temps/coût/fiabilité, gates et rollback) NOT_RUN ; complète 1.2.

Les statuts et preuves historiques résident dans la roadmap liée. Ne cocher qu'après preuve de la tâche ; conserver les limites et NOT_RUN. Aucun changement de priorité.

## Régression après #470 — 31/12/2026

- [x] Reproduire sur la source de master `7d0cfe849554e2730c2db7764118432d9c33880b` les deux causes de la gate : sous-ensemble Font Awesome sans `fa-user` et contrat de clignotement obsolète. Régénérer le sous-ensemble et imposer sa vérification dès Pre-commit ; vérifier l'état pending textuel, annoncé et sans animation.
- [ ] Recevoir les gates Quality et Node 24 sur le candidat exact, puis confirmer la stabilité de master selon les règles de réception existantes. L3 et Preview demeurent NOT_RUN sans clone complet.

Preuves ciblées : 16 contrats Homelab PASS avec Node 24 après reproduction du défaut ; génération Font Awesome sur fixture de sélecteurs reconstruite à partir du sous-ensemble antérieur (égalité octet pour octet avant ajout, échec après ajout de l'icône, PASS après génération ; une seule règle CSS ajoutée). Ce n'est pas le contrôle intégral sur tous les fichiers du dépôt.

## A1 — PR #474 Dependabot (01/01/2027)

- [x] Diagnostiquer les deux premiers échecs au HEAD `c43dc4e72acf0109156483ae3b21fe7704483526` : [Quality 53059098062](https://github.com/AlbanAndrieu/nabla-site-alban/actions/runs/53059098062), secret bypass absent ; [auto-merge 53059098066](https://github.com/AlbanAndrieu/nabla-site-alban/actions/runs/53059098066), clé App absente. La base est déjà `81d971e18c41610e6382f60d5d6df1ddc2cd9794`.
- [x] Corriger la reconstruction du CLI smoke de production (nom exact et helper ESM), imposer les marqueurs de SHA/complétion, traiter l'absence du secret Dependabot par une vraie vérification anonyme obligatoire et conserver le refus normal des autres PR sans secret.
- [x] Prévenir un armement automatique sans credentials, sur HEAD obsolète ou après ajout de code manuel ; garder les portes natives, ajouter la couverture CI du fichier workflow auto-merge.
- [ ] Confirmer Quality, Preview et Pre-commit au nouveau SHA, et les preuves de production réelles. Un challenge WAF sans bypass, un token en lecture seule ou une preuve absente demeure BLOCKED/FAIL ; aucun PASS déduit du test synthétique, aucune relance manuelle.

Preuves sur instantané source vérifié du HEAD de départ : 5 nouveaux tests rouges sur les workflows initiaux, puis 22 tests ciblés PASS (5 nouveaux et 17 existants) ; Actionlint 1.7.12, Zizmor 1.30.1 offline (aucun nouveau finding), Biome et OpenSpec strict PASS. SHA candidat et CI distante à observer séparément ; L3, Preview et production live NOT_RUN.
