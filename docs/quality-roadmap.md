# Roadmap générale — produit et ingénierie Site Alban

> **Migration OpenSpec 19/12 :** [index des chantiers et tâches restantes](../openspec/README.md#correspondance-des-chantiers-restants--19-décembre-2026). Les identifiants, priorités et preuves ci-dessous restent la référence de sélection et de réception ; le backlog détaillé des lots migrés est dans les changements OpenSpec liés. Les listes datées sont conservées comme historique de décision et ne doivent pas être rejouées. Aucun changement de priorité ni activation implicite.

> Ordre validé par le propriétaire le 2026-12-13 ; réconciliation factuelle du 23/12 sur master `565a386` (priorités inchangées).

[File de réception Workstation](roadmap-recettage.md) : preuves runtime distinctes des tests locaux.

Backlog transverse canonique : qualité, sécurité applicative, SEO, expérience, FinOps et livraison du site Next.js. Les travaux TrueNAS/Architecture sont détaillés uniquement dans la [roadmap homelab](homelab-roadmap.md). Les travaux producteurs FastAPI et infrastructure Compose sont suivis dans leurs dépôts.

[Historique au 02/12 avant consolidation](https://github.com/AlbanAndrieu/nabla-site-alban/blob/87657ab95712aba8e7a39d795060084fb374e5cc/docs/quality-roadmap.md) · [Archive au 14/11](archive/quality-roadmap-before-v2-reconciliation-2026-11-14.txt) · [Index documentaire](README.md) · [Scripts opérateur](../scripts/README.md).

## Jalons intégrés et limites de preuve

| Périmètre | Code livré | Preuve / limite |
| --- | --- | --- |
| Catalogue Backstage V2, H17 côté Site | [#301](https://github.com/AlbanAndrieu/nabla-site-alban/pull/301), [#329](https://github.com/AlbanAndrieu/nabla-site-alban/pull/329), [#348](https://github.com/AlbanAndrieu/nabla-site-alban/pull/348), [#352](https://github.com/AlbanAndrieu/nabla-site-alban/pull/352) fusionnées ; pas de lecteur V1/legacy | Recette réelle OWNER/SERVICE et preuves FastAPI à rapprocher (A2) |
| Durcissement UI et refactoring G7/G6/G8 | [#303](https://github.com/AlbanAndrieu/nabla-site-alban/pull/303), [#305](https://github.com/AlbanAndrieu/nabla-site-alban/pull/305), [#306](https://github.com/AlbanAndrieu/nabla-site-alban/pull/306), [#319](https://github.com/AlbanAndrieu/nabla-site-alban/pull/319), [#320](https://github.com/AlbanAndrieu/nabla-site-alban/pull/320), [#321](https://github.com/AlbanAndrieu/nabla-site-alban/pull/321), [#336](https://github.com/AlbanAndrieu/nabla-site-alban/pull/336), [#340](https://github.com/AlbanAndrieu/nabla-site-alban/pull/340) fusionnées | Mesures comparatives, audit mobile et parcours autorisés restent ouverts ; pas de gain CPU présumé |
| Sécurité et CI | [#338](https://github.com/AlbanAndrieu/nabla-site-alban/pull/338), [#339](https://github.com/AlbanAndrieu/nabla-site-alban/pull/339), [#359](https://github.com/AlbanAndrieu/nabla-site-alban/pull/359) fusionnées ; smoke, WAF/ZAP, rapport minimisé, CVE Alpine corrigées | Quality + Preview security gates, Docker/Trivy et Node 24 **PASS** sur #359 [run qualité 46953858572](https://github.com/AlbanAndrieu/nabla-site-alban/actions/runs/46953858572) ; réception Nuclei restant A3 |
| Portail cyber et conformité | [#343](https://github.com/AlbanAndrieu/nabla-site-alban/pull/343), [#356](https://github.com/AlbanAndrieu/nabla-site-alban/pull/356) fusionnées ; CISO/CTID sous Security, CTEM, normes, filtres, cadence CTID bornée | Recette visuelle et contenu/source des alertes restent à valider (SEC) |
| FreshRSS et support | [#341](https://github.com/AlbanAndrieu/nabla-site-alban/pull/341), [#342](https://github.com/AlbanAndrieu/nabla-site-alban/pull/342), [#345](https://github.com/AlbanAndrieu/nabla-site-alban/pull/345) fusionnées ; sélection IA opt-in, garde-fous du bot et télémétrie | Activation/recette auprès des producteurs non déduite des fusions (SEC-06, A9) |
| Publication Vercel et FinOps | [#285](https://github.com/AlbanAndrieu/nabla-site-alban/pull/285), [#288](https://github.com/AlbanAndrieu/nabla-site-alban/pull/288), [#293](https://github.com/AlbanAndrieu/nabla-site-alban/pull/293), [#295](https://github.com/AlbanAndrieu/nabla-site-alban/pull/295), [#297](https://github.com/AlbanAndrieu/nabla-site-alban/pull/297), [#298](https://github.com/AlbanAndrieu/nabla-site-alban/pull/298) fusionnées ; Vercel READY et [smoke production 46957306072](https://github.com/AlbanAndrieu/nabla-site-alban/actions/runs/46957306072) **PASS** sur master `cd1cc59` | CPU/mémoire/invocations réelles **NOT_MEASURED** ; smoke ≠ L3 ni réception métier |
| Couverture FastAPI V2 | [#360](https://github.com/AlbanAndrieu/nabla-site-alban/pull/360) fusionnée. Compteurs de preuves, états historiques et filtre scheduled | 29/29 tests ciblés sur le snapshot `87657ab`. Recette du déploiement à faire |

**Lecture des preuves :** MERGED = intégré dans Git ; CODED = implémenté mais non réceptionné ; PASS = contrôle exécuté sur le SHA indiqué ; NOT_RUN / NOT_VERIFIED / NOT_MEASURED = aucune preuve équivalente. Un contrôle ignoré ne vaut pas PASS. Les preuves historiques ne sont pas transférables à un nouveau SHA.

## Priorités validées le 13 décembre 2026

**Ordre Site : A1 → A3 → A4/A7 → A2 → A8 → SEC → A9 → A6. A5 différé.**

Les gates de sécurité, de qualité L3 et de confidentialité OWNER/SERVICE restent obligatoires.
L'ordre de développement Site ne modifie pas les dépendances de réception producteurs H17/H05/H13.

| ID | P | Reste à réaliser / critère de clôture | Dépendance ou preuve |
| --- | --- | --- | --- |
| **A1** | P0 | Rang 1 : correctif Python 3.12.16 **CODED/TESTED** pour le bootstrap Pre-commit Ubuntu 26.04 de #429 (3.12.10 absent du manifeste officiel ; aucun workflow modifié) ; **corrigé le 13/12** (lint de `http-scan-preflight` et assertions périmées, [#395](https://github.com/AlbanAndrieu/nabla-site-alban/pull/395)) ; [#388](https://github.com/AlbanAndrieu/nabla-site-alban/issues/388) **CLOSED**, vérifié le 23/12 ; reste (`OWNER_WAIT`) : [réception de parité Bababou](recettes/a1.md) avant toute décision de retrait des contrôles redondants | CI Quality master vert sur 3 pushes consécutifs : [c037c41](https://github.com/AlbanAndrieu/nabla-site-alban/actions/runs/49144425426), [728850c](https://github.com/AlbanAndrieu/nabla-site-alban/actions/runs/49146416311), [79e9043](https://github.com/AlbanAndrieu/nabla-site-alban/actions/runs/49404745639) ; L3 local au HEAD de chaque PR |
| **A3** | P0 | Rang 2 : corpus HTTP de 38 scénarios **intégré** (fixture à octets identiques, SHA-256 `4659fb6d…`, révision Compose `ee6ffb34` ancêtre de master, contenu identique à Compose master le 16/12) ; cadence **harmonisée** le 20/12 (Trivy quotidien, rétention 3 j ; Nuclei/ZAP hebdomadaires, rétention 7 j ; Nuclei externe sur tous les domaines possédés ; ZAP FastAPI Cloud et TrueNAS ; OpenGrep SAST quotidien sur les quatre dépôts par cron TrueNAS ; BetterLeaks inchangé, bloquant en pre-commit) et rafraîchissement CTEM privé **vert** sur TrueNAS (`CTEM_PRIVATE_REFRESH_COMPLETE`, Compose #689) ; run Nuclei planifié du 21/12 **PASS** ([50795351416](https://github.com/AlbanAndrieu/nabla-site-alban/actions/runs/50795351416), SHA `497c809`) ; reçu de corrélation : rejet des types incohérents CODED/TESTED dans cette passe ; reste : [réception des imports DefectDojo et autres scanners](recettes/a3.md) (NOT_RUN), déploiement des indices OpenGrep du security-audit bloqué par `legacy-guard` (décision propriétaire) | Site [#383](https://github.com/AlbanAndrieu/nabla-site-alban/pull/383), Compose [#583](https://github.com/AlbanAndrieu/nabla-compose/pull/583) et [#591](https://github.com/AlbanAndrieu/nabla-compose/pull/591) fusionnées, [#681](https://github.com/AlbanAndrieu/nabla-compose/pull/681), [#683](https://github.com/AlbanAndrieu/nabla-compose/pull/683), [#689](https://github.com/AlbanAndrieu/nabla-compose/pull/689) ; Site [#414](https://github.com/AlbanAndrieu/nabla-site-alban/pull/414), FastAPI [#590](https://github.com/AlbanAndrieu/fastapi-sample/pull/590), Bababou [#344](https://github.com/AlbanAndrieu/nabla-site-bababou/pull/344), OpenClaw [#98](https://github.com/AlbanAndrieu/nabla-openclaw/pull/98) fusionnées ; [ruleset](github-master-ruleset.md), [Nuclei](nuclei-security-scan.md) |
| **A4** | P0 | Rang 3 avec A7 : comparer Vercel avant/après #385, Fluid Active CPU, mémoire, invocations et requêtes par projet/routes, pas de polling supplémentaire | [FinOps](vercel-finops-runbook.md), outils hors ligne TESTED le 23/12 ; [réception A4](recettes/a4.md), export Usage réel NOT_MEASURED |
| **A7** | P0 | Rang 3 avec A4 : mesurer LCP/INP/CLS, routes dynamiques et hydratations ; réduire CSS/Bootstrap hérité sur mesure, sans cache OWNER partagé | [#385](https://github.com/AlbanAndrieu/nabla-site-alban/pull/385) proxy supprimé/routage statique fusionné ; [baseline](performance-baseline.md) |
| **A2** | P1 | Rang 4 : réception V2 sur SHAs déployés, même révision, preuves par service, OWNER/SERVICE, révocation, cache, icônes et ressources physiques | [S1–S9](homelab-roadmap.md), H17/H05 ; FastAPI [#535](https://github.com/AlbanAndrieu/fastapi-sample/pull/535) parqué RUNTIME, [réception A2](recettes/a2.md) inter-dépôts ouverte ; tests catalogue V2 PASS le 23/12, accès réels NOT_RUN |
| **A8** | P1 | Rang 5 : moteur local `scripts/agent-pass-triage.py` **CODED** le 16/12 (start/check/report, un seul ITEM) ; intégrer profil commun pass-triage, réutiliser skill #386, mesurer temps/coût/fiabilité et supprimer uniquement wrappers sans consommateurs ; [PT-01 parité avant bascule](recettes/a8.md) NOT_RUN ; moteur et inventaire TESTED le 23/12, évolution concurrente [#428](https://github.com/AlbanAndrieu/nabla-site-alban/pull/428) | [#386](https://github.com/AlbanAndrieu/nabla-site-alban/pull/386), OpenClaw [#78](https://github.com/AlbanAndrieu/nabla-openclaw/pull/78), [#81](https://github.com/AlbanAndrieu/nabla-openclaw/pull/81), inventaire `npm run audit:homelab:inventory` ; OpenHands privé déployé selon Compose #567, recette Site NOT_RUN |
| **SEC** | P1 | Rang 6 : réception CTID/FreshRSS des 92 flux déclarés et 12 catégories ; sélection IA opt-in, KEV/EPSS/MSRC, pertinence ; CTEM/CISO/conformité sur preuves, pas de LLM par visite | 21 tests ciblés PASS le 23/12 ; [réception SEC](recettes/sec.md) NOT_RUN, déploiements et preuve H21 absents ; SEC-01–07 ci-dessous ; Compose/FastAPI producteurs |
| **A9** | P1 | Rang 7 : réception support FR/EN, budget LiteLLM, quota IP, kill switch, contact humain, citations, rétention, score et trace Langfuse | [Étude et exploitation](support-chatbot-study.md), propriétaire + [Compose #455](https://github.com/AlbanAndrieu/nabla-compose/pull/455)  ; V3 [add-support-security-profiles](../openspec/changes/add-support-security-profiles/tasks.md) (backlog détaillé ; #406 fusionnée, implémentation et recette NOT_RUN) |
| **A6** | P2 | Rang 8 : recette navigateur FR/EN, WCAG 2.2 AA, clavier, thèmes, 320/390 px, canonical/hreflang/sitemap, YubiKey, parcours Security et découvrabilité ChatGPT | [Vérification production](runbooks/site-production-verification.md), [Business Hub](chatgpt-business-hub.md) ; association/DNS NOT_RUN |
| **AUTH** | P1 | Demande propriétaire du 14/12, rang à arbitrer (ordre validé inchangé) : connexion du site **migrée de FastAPI Sample vers Keycloak (OIDC code + PKCE, client public)** le 17/12 : plus aucun mot de passe côté site ; `OWNER_WAIT` : client Keycloak, 4 variables `SITE_OIDC_*`/`SITE_SESSION_SECRET`, joignabilité de l'émetteur depuis Vercel (exposition = décision propriétaire), retrait de `SITE_AUTH_API_URL` ; **limitation de débit absente du code FastAPI master** (vérifié le 16/12 : `/auth/*` sans limite, inscription ouverte), hors du flux du site mais toujours exposée ; recette connexion/déconnexion FR/EN au SHA déployé | [Contrat et limites](site-authentication.md) ; CODED/TESTED local, DEPLOYED/ACCEPTED NOT_RUN |

### A5 — différé par décision opérateur (PARKED / OPERATOR)

Pas d'activation paiement ni de travail de livraison Stripe dans les passes automatiques.
Reprendre uniquement sur décision du propriétaire : base Supabase existante, secrets
serveur, événement sandbox et rejeu idempotent, fulfillment défini puis webhook live.
[Runbook Stripe](stripe-hardening-roadmap.md#runbook). Les protections existantes restent obligatoires.

**Ordre interne homelab : G7 → G6 → G8.** La réception S1–S4/S9 précède les travaux G6/S5–S6 ; les inventaires A8/S7 sont mutualisés, sans imposer une nouvelle priorité globale.

### A1 — corrigé le 13/12, issue clôturée, réception de parité en attente

- Cause réelle : la règle ESLint `no-control-regex` sur le préflight HTTP et deux assertions de test périmées, masquées par la sortie tronquée du reporter dot ; corrigées par [#395](https://github.com/AlbanAndrieu/nabla-site-alban/pull/395) sans désactiver de contrôle.
- Preuve : trois runs `CI (Quality and Security)` verts sur master (liens dans le tableau). Le L3 local reste la preuve de publication ; le CI GitHub ne la remplace pas.
- Réconciliation du 23/12 : [#388](https://github.com/AlbanAndrieu/nabla-site-alban/issues/388) est **CLOSED** (`gh issue view 388 --json state,url,title`). Les 59 tests HTTP ciblés passent sur master `565a386` ; ce correctif est historique, pas une réalisation de cette passe.
- Reste : [réception Workstation A1](recettes/a1.md), parité Bababou **NOT_RUN** ici ; aucun contrôle retiré. Le téléchargement implicite d'ESLint par l'auto-fix de remédiation (10.17 au lieu de 9.39.5 épinglé) n'est pas reproduit ici : `NOT_RUN`, à surveiller au prochain échec réel.

## Livrables ouverts et garde-fous

- [ ] **A1 — qualité** : consigner le résultat de la gate locale au HEAD de livraison et vérifier les contrôles GitHub au même SHA. Procédure et restrictions dans [AGENTS.md](../AGENTS.md).
- **A3 — sécurité :** audit du 21/11 signalant que `quality` et `CI policy guard` n'étaient pas exigés et un bypass applicatif ; revalider administrativement les [règles Protect master](https://github.com/AlbanAndrieu/nabla-site-alban/rules/27355874) et [Code quality](https://github.com/AlbanAndrieu/nabla-site-alban/rules/27677122), sans ajouter de ruleset concurrent. Le relevé du 01/12 confirme protection, historique linéaire et GitGuardian requis ; pas de nouvelle vérification administrative dans #360.
- **A3 — DAST :** ZAP production du 29/11 rapporté success et Preview #359 verte ; maintenir limitation 1 req/s et arrêt sur mitigation. Nuclei : 23/11 sans templates, [30/11 annulé](https://github.com/AlbanAndrieu/nabla-site-alban/actions/runs/46452927584) ; correction #356 avec précontrôle WAF, cible www, 75 min. Prochain scan effectif à vérifier, **NOT_RUN** dans cette passe ; aucune absence de findings déduite. Relevé du 16/12 : le scan planifié du 07/12 a réussi ([47856587362](https://github.com/AlbanAndrieu/nabla-site-alban/actions/runs/47856587362)) ; celui du 14/12 ([49392691696](https://github.com/AlbanAndrieu/nabla-site-alban/actions/runs/49392691696)) a échoué en `NUCLEI_SCAN_TIMEOUT` après 55 min (couverture incomplète, aucun résultat déduit). Cause : #390 a plafonné le scanner à 55 min alors que le run du 07/12 avait duré 69 min. Décision propriétaire du 17/12 : plafond 80 min dans un job de 90 min et `-rl 3` (CODED, PR dédiée) ; run réel **NOT_RUN** jusqu'au prochain lundi. Vérifier HTML/SARIF expurgés, JSON collecteur et import autorisé selon [contrat DefectDojo](nuclei-security-scan.md#intégration-réelle-du-collecteur-privé-defectdojo-2026-10-19). Terraform WAF reste dans Compose ; aucune règle appliquée ici.
- **A5 — paiement différé :** la route registre échoue fermée sans clé serveur ou insertion réussie. Ne pas enregistrer de webhook live avant la recette sandbox ; ne pas supposer que le registre réalise le fulfillment.
- [ ] **A6 — UX :** vérifier les navigations publique et Security, le cycle CTEM, les états CISO et le hub Nabla sur le SHA déployé. Garder le 404 statique protégé et les routes EN sans préfixe, FR sous `/fr`. Refaire la recette réelle et visuelle. Les tests locaux multi-navigateurs du 27/11 et la CI Preview #359 sont des preuves historiques consultables dans Git, pas une validation universelle.
- **A9 — support :** prompt v8 appliqué et éval historique 20/20, p50 0,94 s (#345) ; 1/10 réponses factuelles avec citation. Repli humain FR/EN testé, quota cible 6/300 s par IP, kill switch applicatif/WAF et score signé CODED. Résidus et critères de réception dans [OpenSpec A9](../openspec/changes/add-support-security-profiles/tasks.md) ; aucun secret dans Git.

- [ ] **SEO-CHATGPT — CODED / NOT_RUN** : préparer la découvrabilité ChatGPT Search, aligner le profil structuré sur le domaine canonique, puis vérifier le profil Business Hub, la preuve DNS si exigée et les statistiques agrégées. [Runbook Business Hub](chatgpt-business-hub.md). Pas de publication de données Insights ni d’exception WAF globale.

## Portail cyber — lot validé le 28 novembre 2026

| ID | État du code | Reste à réceptionner |
| --- | --- | --- |
| SEC-01 | Fusionné #343 ; amélioration CODED des grilles de navigation globale et Security | Recette clavier, mobile, thèmes FR/EN ; destinations canoniques |
| SEC-02 | Fusionné #343/#359 ; Preview SEO verte | Contrôler les anciennes URL redirect 301/308 en un saut vers les canoniques publiques, sitemap et hreflang en production |
| SEC-03 | Fusionné #343 ; amélioration CODED des cinq étapes CTEM, indicateurs CISO non vérifiés/non publiés | Recette FR/EN, lisibilité, absence de KPI privé ou fictif ; aucune preuve opérationnelle déduite |
| SEC-04 | Fusionné #356 ; filtres sur 20 références, tests locaux rapportés 3/3 et 15/15 | Vérifier contrôle visuel Preview/production et parité FR/EN pour rôle, domaine, juridiction |
| SEC-05 | Fusionnés #343, #379 et #381 ; extension de couverture CODED, recette NOT_RUN | Tri global CTID, fenêtre récente, filtres source/catégorie/criticité ; 12 domaines catalogue + six thèmes transverses ; parité FR/EN et RSS ; 92 flux déclarés (Atlas ajouté par #422) dont 13 flux officiels de projets (HTTP/XML vérifiés le 08/12), 12 domaines couverts ; validation preview et import groupé FreshRSS via gitlink Compose, parité avec FastAPI à réception |
| SEC-06 | Fusionné #341 côté Site ; sélection FreshRSS IA opt-in, fallback lexical, rapprochement identifiants/hash | FastAPI : avis MSRC, KEV/EPSS, résumés FR et sélection publiée (Langfuse/LiteLLM). Confirmer le relais Cloud, compte RSS public, secrets, lot autorisé et parité API/RSS/UI ; activer `FRESHRSS_AI_SELECTION_ENABLED` seulement après preuve, pas de LLM par visite |
| SEC-07 | Fusionné #356 : CDN 10 min, rafraîchissement widget 10 min suspendu si onglet caché | Mesurer consommation (A4), vérifier actualité des avis et cible collecteur 15 min ; aucune amplification réseau |

## Taille du code et recommandations — référence du 14 novembre 2026

Relevé **historique** (voir [snapshot](https://github.com/AlbanAndrieu/nabla-site-alban/blob/87657ab95712aba8e7a39d795060084fb374e5cc/docs/quality-roadmap.md#taille-du-code-et-recommandations--référence-du-14-novembre-2026)) : Site 760 fichiers / 2 715 015 octets, Bababou 419 / 1 632 069, périmètre et SHA détaillés dans le snapshot. Ne pas le traiter comme un relevé courant. Les priorités mesurées historiquement : G7 orchestration homelab (447 et 469 lignes au 27/11), G6 styles Architecture (découpage #321 déjà intégré), G8 smoke et scripts. Relancer `just code-footprint` puis éventuellement `just code-footprint-compare` sur workstation ; ni gain CPU ni nouveau nombre de LOC attesté ici. Les 9 exports restants de l'audit du 27/11 ont des consommateurs/test ou sont des CLI ; ne pas les supprimer à l'aveugle.

## Contrat entre dépôts

- **Site Alban :** consommateur Next.js, i18n, présentation des preuves, UX sécurité, confidentialité et tests navigateur.
- **[FastAPI Sample](https://github.com/AlbanAndrieu/fastapi-sample/blob/master/docs/engineering-roadmap.md) :** read-models `/api/site/catalog/v2` et `/api/site/health/v2`, observations, relais, alertes et sélection RSS.
- **[nabla-compose](https://github.com/AlbanAndrieu/nabla-compose/blob/master/docs/roadmap-portfolio.md) :** Backstage source d'autorité, applications, DNS, policy d'exposition, sondes et métriques, WAF/quotas et configuration OpenWebUI/LiteLLM.
- Bababou, OpenClaw : roadmaps et opérations propres, pas de seconde checklist.

Les incidents, métriques historiques et anciens états de PR restent dans [Git au 02/12](https://github.com/AlbanAndrieu/nabla-site-alban/blob/87657ab95712aba8e7a39d795060084fb374e5cc/docs/quality-roadmap.md) et les [archives](README.md). Les runbooks gardent la procédure ; ce document garde exclusivement la prochaine action et ses preuves.

## Consolidation de la passe du 2026-12-05 — boucle 1 (statuts)

- **A8** confirmé `TESTED` sur `7730103` avec `npm run audit:homelab:inventory` (**PASS**) et test dédié `node --test unit-tests/homelabScriptInventory.test.mjs` (**PASS**).
- **S7** reste côté roadmap homelab avec les preuves de code et de test associées ; fermeture complète conditionnée aux mesures de temps de préparation.

## Consolidation de la passe du 2026-12-05 — boucle 2 (doublons/obsolètes)

- Fusion du suivi d'inventaire scripts dans S7/A8 avec une commande unique (`npm run audit:homelab:inventory`) pour éviter la duplication d'actions entre roadmap qualité et roadmap homelab.

## Recommandations de la passe du 2026-12-05

1. `scripts/homelab-script-inventory.mjs:8` : réduire le bruit de l'inventaire en séparant explicitement les scripts « homelab » des scripts seulement référencés par npm (preuve : sortie `npm run audit:homelab:inventory` avec `domain=indirect`; effort S).
2. `scripts/homelab-script-inventory.mjs:55` : ajouter un mode `--only-unreferenced` pour cibler directement les wrappers candidats au retrait progressif (preuve : `INVENTORY homelab-audit-policy.mjs refs=none`; effort S).
3. `docs/homelab-roadmap.md:36` : compléter S7 par une mesure de temps avant/après pour objectiver le gain sur la préparation des passes (preuve : item S7 encore ouvert avec « Reste à mesurer les temps de préparation » ; effort M).

## A3 / SEC — H13 / SAST-01 (08/12)

P1 : adopter le [contrat commun SARIF / pilote Compose #559](https://github.com/AlbanAndrieu/nabla-compose/pull/559) sur clone de source isolé, sans dupliquer les scanners, workflows ou collecteur; conserver Quality/SAST/SCA/DAST existants. P2 : enrichir CTEM via FastAPI V2, projection agrégée par severity/état, MTTR, régressions et SHA/fraîcheur; détail uniquement OWNER autorisé, aucun SARIF brut ni source/patch dans le site. L'absence d'une alerte n'est pas une résolution. Recette : scénario vulnérable/corrigé/réouvert, scan incomplet, ACL négative, WCAG et parité FR/EN. Dépendances Compose/FastAPI/OpenClaw ; L2/L3 et runtime NOT_RUN.

Cible « Renovate du code source » : [OASIS SARIF 2.1.0 Errata 01](https://docs.oasis-open.org/sarif/sarif/v2.1.0/sarif-v2.1.0.html) et [schéma officiel épinglé](https://github.com/oasis-tcs/sarif-spec/blob/1742a253eb654bf8a4ed7c60eaef7412b2c23553/sarif-2.1/schema/sarif-schema-2.1.0.json) privilégiés pour rapports SAST, baselines et fixes. P1 : code-only, baseline SARIF privée (`new/unchanged/updated/absent`) et fixes de règle avant IA locale, tests et rescan post-merge avant clôture. P2 : CTEM affiche backlog, nouvelles observations, corrections vérifiées, régressions, premier/dernier vu, MTTR, fraîcheur et couverture à partir des états DefectDojo qualifiés via FastAPI V2; `absent`/incomplet jamais « corrigé ». Affichage uniquement agrégé, aucun patch/source/rapport brut. Runtime NOT_RUN.

## A3 / H13 — convergence des scanners approuvée le 13/12

P0 : adopter la [CLI offline commune Compose #603](https://github.com/AlbanAndrieu/nabla-compose/pull/603) comme autorité HTTP, SARIF et validation d'import ; pin SHA et recette Compose avant fusion consommateur. Première migration : Nuclei utilise `http-preflight --mode exact200`, sans changer le bypass, les cibles ni la cadence. Étendre ensuite ZAP production/Preview (OIDC inchangé) et Trivy, retirer les helpers locaux seulement après parité. CodeQL JS/TS : vérifier Default Setup dans Settings et dernier résultat au SHA ; activer un seul setup (pas de doublon avec Advanced). Maintenir Semgrep, BetterLeaks, Trivy et CycloneDX ; OpenGrep pilote sans double scan. SARIF OASIS 2.1.0 expurgé, rapports natifs spécialisés conservés, un import par Test stable via le collecteur Compose ; FastAPI restitue uniquement les agrégats autorisés. Recette : 38 vecteurs, schéma épinglé, échec/absence/incomplet, non-duplication, ACK DefectDojo et CTEM. L2/L3 et runtime NOT_RUN, aucun scan lancé.

## DAST agentique — décision du 20/12/2026

DAST-07 : [tâches OpenSpec](../openspec/changes/add-agentic-dast-dashboard/tasks.md). Préparation documentaire, runtime NOT_RUN. Extension H13/AISEC, PentAGI conditionné à H10/H04; ordre global inchangé. Ne pas rejouer les acquis ni dupliquer les tâches existantes. Strix prioritaire, ZAP/Nuclei conservés. Référence transverse : [portefeuille Compose](https://github.com/AlbanAndrieu/nabla-compose/blob/docs/agentic-dast-openspec/docs/roadmap-portfolio.md).
