# Roadmap générale — produit et ingénierie Site Alban

> Réconciliation mise à jour le 2026-11-30 (master 49a58f9)

**Réconciliée le 14 novembre 2026.** Autorité des priorités **transverses du site** (Next.js, sécurité, qualité, SEO, finances, livraison). Les détails de l'interface homelab sont suivis uniquement dans la [roadmap d'ingénierie homelab](homelab-roadmap.md). Les composants FastAPI et TrueNAS ne constituent **pas** une dette d'implémentation de ce dépôt.

[Historique complet avant cette réconciliation](archive/quality-roadmap-before-v2-reconciliation-2026-11-14.txt) · [Index documentaire](README.md) · [scripts opérateur](../scripts/README.md) · [FinOps Vercel](vercel-finops-runbook.md).

## Jalons intégrés et limites de preuve

| Périmètre | Code/Git vérifié | Production / limite |
| --- | --- | --- |
| Catalogue homelab Backstage V2 | [PR #301](https://github.com/AlbanAndrieu/nabla-site-alban/pull/301) **MERGED** le 13/11 ; source unique `/api/homelab-catalog-v2`, identités `entityRef`, `catalogRevision` et projection ReactFlow | **Non réceptionné** sur vrais parcours OWNER/LAN et SERVICE/WAN |
| Rendu V2 enrichi | Présentation du cycle de vie, type et criticités dans la PR courante ; cache SERVICE expurgé, sans URL ni secret | **CODED**, tests locaux et mesures navigateur exact-SHA à valider |
| Publication Vercel | Reprise documentée le 9/11 ; [#285](https://github.com/AlbanAndrieu/nabla-site-alban/pull/285), [#288](https://github.com/AlbanAndrieu/nabla-site-alban/pull/288), [#293](https://github.com/AlbanAndrieu/nabla-site-alban/pull/293) **MERGED** | SHA de production de la nouvelle branche, compteurs Fluid CPU et réception performance **NOT_VERIFIED** |
| Scripts FinOps et smoke | [#295](https://github.com/AlbanAndrieu/nabla-site-alban/pull/295), [#297](https://github.com/AlbanAndrieu/nabla-site-alban/pull/297), [#298](https://github.com/AlbanAndrieu/nabla-site-alban/pull/298) **MERGED** | API Hobby et consommations CPU réelles **NOT_MEASURED** ; scripts ≠ seuil Vercel actif |
| YubiKey et migrations React | Guide progressif, PIV/Entra, ReactFlow et pages React intégrés par PR antérieures | WCAG/SEO et fonctionnement navigateur sur le dernier SHA non présumés |

**Refactorings de la PR #303 (CODED, NOT_MEASURED) :** index OWNER O(N) partagé, index de santé réutilisés, timer de fraîcheur unique, alertes runtime non dupliquées et filtres V2 communs à TrueNAS/Architecture. Les tests ciblés ont été ajoutés mais ne constituent pas une gate L3 exécutée. Voir [la roadmap d’ingénierie](homelab-roadmap.md#optimisations-de-rendu-codées-non-mesurées).

**Publication vérifiée le 14 novembre :** PR #303 fusionnée ; [Vercel `dpl_A3B3CuHJVPjzbZ978CcmpEorX5Fv`](https://vercel.com/albanandrieus-projects/nabla-site-alban/A3B3CuHJVPjzbZ978CcmpEorX5Fv) est `READY` sur `64a203d8d78ad6c438837f32bdcdd79f6c52b32c`. Ce n'est ni L3 ni une recette navigateur. Billing Charges Hobby retourne `costs_not_found` : CPU **NOT_MEASURED**. Les PR #305 et #306 ont été fusionnées le 14/11 ; le durcissement SERVICE et les traductions du catalogue V2 sont intégrés dans Git. Leurs parcours navigateur et la gate L3 restent à réceptionner sur le SHA effectivement déployé.

### Contrôles de publication — audit du 21 novembre 2026

- **A1 / PR [#338](https://github.com/AlbanAndrieu/nabla-site-alban/pull/338) (Draft, L0)** : corriger `setup-python` (Python 3.12.10 indisponible sur Ubuntu 26.04), le smoke production (helper HTML absent du sparse checkout), les tests de contrat des versions et la remédiation post-merge. La CI `skipped` ne vaut pas L3.
- **A3 / dérive GitHub** : [Protect master](https://github.com/AlbanAndrieu/nabla-site-alban/rules/27355874) et [Code quality](https://github.com/AlbanAndrieu/nabla-site-alban/rules/27677122) sont actifs, mais `quality` et `CI policy guard` ne sont pas requis ; l'intégration `4676280` bénéficie d'un bypass `always`. La [politique cible](github-master-ruleset.md) nécessite une réconciliation administrative, sans ajout de règles concurrentes à l'aveugle.
- **Preuves** : CodeQL et GitGuardian au HEAD initial de #338 ont réussi ; qualité complète, navigateur OWNER/SERVICE et métriques Vercel restent `NOT_RUN` / `NOT_MEASURED`.

### Transfert WAF et ZAP — 22 novembre 2026 (A3, CODED / NOT_APPLIED)

- Adaptation de [Bababou #286](https://github.com/AlbanAndrieu/nabla-site-bababou/pull/286) : `vercel-waf-snapshot-audit.mjs` et tests offline ; `log` n'est jamais considéré comme `deny`. Aucune règle Vercel modifiée et aucune consommation/éligibilité OWASP constatée.
- ZAP : hook réseau de **1 req/s**, précontrôle `429/challenge`, arrêt si le scan rencontre une mitigation, sans publication de logs bruts ni augmentation des tests actifs. Preuves sur images ZAP, L3 et DAST runtime **NOT_RUN**.
- Terraform WAF demeure dans [Compose #433](https://github.com/AlbanAndrieu/nabla-compose/pull/433) (module Bababou) ; l'import/apply et une éventuelle extension au projet Site Alban nécessitent une revue distincte. [Runbook Site](runbooks/vercel-waf-zap-acceptance.md). Les quatre alertes historiques de Bababou ne sont pas reprises comme findings Alban.

### Rétablissement CI exact-SHA — 22 novembre 2026 (A1, CODED)

- [PR #338](https://github.com/AlbanAndrieu/nabla-site-alban/pull/338) : le run Quality [44966524705](https://github.com/AlbanAndrieu/nabla-site-alban/actions/runs/44966524705) est bloqué par le **statut historique du smoke de `master@1259c593927ed99aa7c2f68691ce1829480f0dfe`**, causé par l'absence du helper ESM dans le sparse checkout. Le run Node 24 [44966524650](https://github.com/AlbanAndrieu/nabla-site-alban/actions/runs/44966524650) échoue sur deux assertions WAF/ZAP devenues obsolètes.
- Voie de réparation **auto-expirante et non générale** : seul l'échec smoke de cet exact SHA/run, avec Vercel vert et aucun autre statut de production en erreur, permet de poursuivre vers une **revalidation HTTP réelle obligatoire du smoke original et de son helper issus du SHA déployé**. La CI doit vérifier que la PR corrige uniquement l'empaquetage du smoke, et échouer si le smoke réel échoue. Aucun statut de `master` n'est réécrit, aucun bypass WAF/DAST n'est autorisé.
- Sont encore **NOT_RUN** sur le prochain HEAD : revalidation HTTP, quality/SAST, tests Node 24 et recette WAF/ZAP. Les métriques Vercel et l'éligibilité OWASP restent `NOT_MEASURED` / `UNVERIFIED`.

### Corrections CI et publication ZAP — 23 novembre 2026 (A1/A3, CODED)

- CI #338 : [Quality 45245584135](https://github.com/AlbanAndrieu/nabla-site-alban/actions/runs/45245584135) et [Node 24 45245584005](https://github.com/AlbanAndrieu/nabla-site-alban/actions/runs/45245584005) échouaient à cause du bit Git non exécutable de `verify-master-baseline.sh` ; `actionlint` signalait aussi SC2317 dans ZAP Preview. Correctifs appliqués sans supprimer les gates.
- Le smoke de production réel (SHA `1259c593`) a été **PASS** le 23/11 pendant la CI, indépendamment du statut historique rouge. Aucun statut de production n'est réécrit.
- Run ZAP Production [45018370872](https://github.com/AlbanAndrieu/nabla-site-alban/actions/runs/45018370872) : JSON expurgé, **0 HIGH conservé**, WARN/LOW non retenus, artefact expirant le 25/11. Le rapport HTML et SARIF expurgé est désormais prévu dans le prochain workflow, sans trafic ZAP supplémentaire ; **exécution future NOT_RUN**.
- Prochaine preuve : tests exact-SHA, gate L3, vérification que le nouveau workflow génère les artefacts HTML/SARIF dans GitHub Actions, puis audit Nuclei et règles WAF réel.

### Réconciliation du 23 novembre — CI et Nuclei

- [Quality #45254555914](https://github.com/AlbanAndrieu/nabla-site-alban/actions/runs/45254555914) : les tests Node 24, Copilot et `actionlint` sont verts ; le seul changement demandé par le hook pre-commit était une ligne vide Ruff dans `scripts/security/zap-rate-limit-hook.py`, corrigée sur #338. Publication L3 complète à reconfirmer.
- [Nuclei #45198659596](https://github.com/AlbanAndrieu/nabla-site-alban/actions/runs/45198659596) : aucune donnée de scan (pas de YAML installé, `INCOMPLETE`). Correction du bootstrap authentifié et garde fail-closed sur l'existence de templates `.yaml` ; aucun nouveau scan déclenché et règles de débit inchangées.
- Rapport ZAP HTML/SARIF : génération depuis le JSON expurgé préparée dans #338 ; le rapport historique du [run #45018370872](https://github.com/AlbanAndrieu/nabla-site-alban/actions/runs/45018370872) comporte uniquement `0 HIGH` **conservé**, non une attestation sans vulnérabilités.

## Décision de priorité — choisir la prochaine vague

| ID | Priorité suggérée | Résultat vérifiable | Source d'exécution |
| --- | --- | --- | --- |
| **A1** | **P0** | Publier une qualité L3 sur le SHA de la PR : Node 24, npm 12, tests FR/EN, lint/TypeScript/build, SAST/SCA et absence de secrets | [Gate locale](../AGENTS.md), [scripts](../scripts/README.md) |
| **A2** | **P0** | Réception des pages TrueNAS/Architecture du catalogue V2, OWNER/LAN et SERVICE/WAN, identités et caches sans fuite | [Roadmap homelab S1–S4](homelab-roadmap.md) |
| **A3** | **P0** | Contrôles AppSec : ruleset/CodeQL/Trivy/Renovate, DAST ZAP réellement exécuté, preuves STRIDE/DSOMM | [Modèle de menaces](security-threat-model.md) |
| **A4** | **P0** | Mesurer Fluid Active CPU, provisioned memory, invocations et requêtes pour l'équipe Hobby, sans inventer de consommation | [FinOps](vercel-finops-runbook.md) |
| **A5** | **P0**, bloquant paiement | Persistance des événements Stripe, idempotence, sandbox et flux `2xx` transactionnels ; webhook financier reste fermé tant que non reçu. Registre Postgres **CODED, TESTED L1** le 21/11, basculé de Neon vers **Supabase** (API REST, RLS sans politique) le 28/11 ; restent le provisionnement Supabase par le propriétaire, la recette sandbox et le traitement métier | [Stripe](stripe-hardening-roadmap.md#runbook) |
| **A6** | **P1** | Audit navigateur FR/EN, WCAG 2.2 AA, mobile 320/390 px, YubiKey, SEO canonical/hreflang/sitemap | [Vérification production](runbooks/site-production-verification.md) |
| **A7** | **P1** | Mesurer LCP/INP/CLS, réduire CSS/Bootstrap hérité et hydrations coûteuses sans dégrader la compatibilité | [Baseline](performance-baseline.md) |
| **A8** | **P2** | Refactorisation guidée des scripts, détection de code mort, dette Node/deps, ROI mesuré des agents et outils | [scripts](../scripts/README.md) |

**Ordre décidé le 14/11 : G7 → G6 → G8** — terminer d'abord l'affichage Backstage V2 (filtres, santé, icônes, C4), puis l'accessibilité FR/EN/SEO, enfin le nettoyage des scripts et de la documentation des agents. Les exigences A1/A2/A3 restent des critères de publication, non des tâches implicitement validées. Les filtres FR/EN ont été fusionnés via #306 ; la recette navigateur et la gate L3 restent ouvertes. La prochaine itération G8 porte la réutilisation des PR et la prévention des chevauchements avant toute mutation.

## Taille du code et recommandations — référence du 14 novembre 2026

Comparaison des arbres Git `master` **Site Alban `ee020438bce9`** et **Bababou `f520bba6e70f`** : fichiers sources Git (`ts/tsx/js/mjs/css/sh/py`), hors `public/`, médias, documents, traductions, skills, code généré et dépendances. **Mesures en octets**, pas en lignes de code ni en consommation Vercel. La commande `just code-footprint` duplique localement le *principe* du relevé et ajoute les lignes physiques ; `just code-footprint-compare` nécessite un second checkout adjacent sur la workstation.

| Source | Site Alban : fichiers / octets | Bababou : fichiers / octets |
| --- | ---: | ---: |
| `app/` | 257 / 988 515 | 49 / 202 088 |
| `unit-tests/` | 267 / 891 473 | 180 / 665 856 |
| `lib/` | 98 / 401 360 | 22 / 178 381 |
| `scripts/` | 56 / 237 007 | 52 / 229 658 |
| `tests/` (navigateur) | 35 / 119 038 | 36 / 165 123 |
| `components/` | 34 / 56 568 | 67 / 168 063 |
| **Toutes sources retenues** | **760 / 2 715 015** | **419 / 1 632 069** |

**G7 — homelab et graphe** : traiter d'abord `HomelabServicesBlock.tsx` (**566 lignes**, 447 au 27/11) et `useHomelabHealth.ts` (**562**, 469 au 27/11) par extraction de sous-composants ou de sélecteurs purs, sans modifier l'API, les `entityRef`, `catalogRevision`, les règles SERVICE/OWNER ou la cadence de polling. Tests de contrat/cache + recette LAN/WAN avant clôture. **G6 — CSS et accessibilité** : `app/[locale]/architecture/HierarchicalArchitectureExplorer.module.css` (**774 lignes**) à modulariser après captures visuelles FR/EN, clavier, mobile 320/390 px et axe. **G8 — nettoyage** : `scripts/post-deploy-smoke.mjs` (**508 lignes**) et les scripts de diagnostic : garder un point d'entrée canonique et inventorier les usages avant suppression. `security/yubikey/useCases.ts` (**519 lignes**) relève d'une future séparation du contenu/présentation avec parité FR/EN et absence de secret.

**Comparaison Bababou** : `app/[locale]/nre/page.module.css` (**1 082 lignes**), `lib/homeAudienceCopy.mjs` (**599**), `lib/publicPolicies.ts` (**569**) sont suivis dans son propre backlog [BB-09/BB-10](https://github.com/AlbanAndrieu/nabla-site-bababou/pull/278). Les textes juridiques et les archives approuvées ne sont pas à refactorer sans vérification de parité. L'audit documentaire #278 et le retrait CSS historique #279 se chevauchent sur leurs roadmaps : réconcilier avant fusion, sans ouvrir de PR parallèle.

Le volume n'est pas un score de dette ou un gain de CPU. Les temps Node/Vercel, le build L3 et les tests navigateur restent `NOT_RUN` ou `NOT_MEASURED` tant qu'ils ne sont pas mesurés sur un SHA vérifié.

**Progression G7 au 15/11 (branche Draft) :** fallback ReactFlow sans relations inventées extrait de `HomelabServicesBlock.tsx`, nouveaux tests d'identité/révision et absence de liens privés dans `unit-tests/homelabCatalogV2Projection.test.ts`. Le patch de formatage des trois contrats sur `master@85e5e4b36c9b` est également repris. Ces changements sont `CODED`, non une preuve de publication : Node24, L3, Playwright et mesures CPU `NOT_RUN`.

**G7/S3 — conservation prudente des dernières preuves (15/11/2026) :** après un onglet SERVICE masqué pendant au moins 120 s, les informations du catalogue restent visibles, mais la santé en mémoire devient `stale/unknown` en attendant une revalidation. Aucun statut « UP/DOWN » n'est inféré ; aucune augmentation du nombre de timers. Le bootstrap des agents a également été raccourci pour respecter le contrat CI de 4 500 octets tout en gardant les garanties de publication. Ces changements sont `CODED`, avec L3, performance et recette FR/EN toujours `NOT_RUN`.

**G6/S5 et P0 — bilan après les fusions du 16/11 :** [#319](https://github.com/AlbanAndrieu/nabla-site-alban/pull/319) (fraîcheur SERVICE et CI), [#320](https://github.com/AlbanAndrieu/nabla-site-alban/pull/320) (`scheduled`) et [#321](https://github.com/AlbanAndrieu/nabla-site-alban/pull/321) (découpage CSS, anneau de focus et tokens) sont **MERGED**. Sur `master@347af555dba7`, le `minimum-runtime`, le build Next.js et CodeQL étaient `PASS`, tandis que la quality gate était `FAIL` sur `QG_LARGE_DELETION` (451/773 lignes du CSS Architecture retirées dans #321). L'auteur de #321 a documenté un contrôle visuel comparatif et un acquittement spécifique du changement ; **ne pas supprimer ni désactiver** le garde-fou général. La CI d'une nouvelle PR doit vérifier son propre diff au SHA exact.

**G8 — lot en cours (16/11) :** extraction du décodeur d'attributs HTML et des fonctions `linkHref`/`metaContent` de `scripts/post-deploy-smoke.mjs` vers `scripts/lib/production-smoke-html.mjs`, avec maintien de l'export historique `decodeHtmlAttributeValue`. Aucun ajout de requête HTTP, de sonde ou de secret ; tests Node purs pour SEO/canonical/hreflang/social card. **FinOps smoke :** une réponse explicitement interceptée par Vercel (`x-vercel-mitigated`) arrête désormais immédiatement les tentatives ; les erreurs transitoires sans mitigation restent réessayées. Test de non-régression à **une requête** ajouté dans `postDeploySmoke.test.ts`. La réduction des lignes de code est une mesure de maintenabilité, **pas une économie Vercel mesurée**. Tests Node 24, CI/L3, déploiement et navigateur restent `NOT_RUN` tant que non exécutés.

**Passe roadmap du 21/11 (branche `feat/roadmap-20261121`) :** retrait du pfSense (18/11) reflété sur `/pfsense`, l'Architecture et le graphe OWNER, garde H17 contre tout lecteur V1/legacy et tests Stripe exécutés. Passe 2, après accord du propriétaire : 9 icônes du catalogue Compose, graphe OWNER recâblé Freebox → R7000 + Pi-hole sans mode « direct », et registre **A5** des événements Stripe dans Postgres (Neon via Marketplace, provisionnement `NOT_RUN`). Détail dans [la roadmap homelab](homelab-roadmap.md#passe-roadmap-du-21-novembre-2026) ; résultat L3 exact-SHA dans la PR Draft. Déploiement et recette navigateur `NOT_RUN`.

## Livrables ouverts et garde-fous

### P0 — Qualité et publication

- [ ] Exécuter sur le **HEAD exact** de la PR (Node `>=24.22.1 <25` / npm `>=12.2.0 <13`) : `npm ci`, `npm run test:unit`, `npm run lint`, `npm run lint:css`, `npm run typecheck`, `npm run build` et `npm run quality:agent:publish`. Documenter les résultats, les échecs et le SHA ; CI `skipped` ≠ `PASS`.
- [ ] Exécuter les contrôles AppSec appropriés et confirmer la protection `master`. Vérifier le rapport ZAP de production : un scanner qui n'a pas démarré est `NOT_RUN`, pas sain. **01/12** : `master` protégé par le ruleset « Protect master » (suppression et non fast-forward interdits, historique linéaire, PR, GitGuardian requis) ; DAST ZAP production du 29/11 **success**. Nuclei échoué le 23/11 et annulé au timeout le 30/11 : il scannait sans l'en-tête de contournement Vercel, donc la page de challenge 429 ; corrigé (précontrôle, `www`, 75 min, [détail](nuclei-security-scan.md#run-du-3011-annulé-au-timeout-correctif-du-0112)), prochain run planifié `NOT_RUN`.
- [ ] Relever dans Vercel les compteurs CPU et mémoire des fonctions, les appels, les requêtes Edge, les transferts et le temps de réponse ; si l'API Hobby ne les fournit pas, conserver `NOT_MEASURED`.
- [ ] Terminer la persistance/idempotence Stripe et les tests de sandbox avant tout retour `2xx` sur événement financier.

### P1 — Produit et expérience

- [ ] Tester FR/EN, défilement, clavier, thème, navigation et contraste ; inspecter les 320/390 px, ReactFlow et pages YubiKey. **27/11 — TESTED (L2 local, Chromium, serveur de dev)** : Axe, clavier, responsive, SEO/indexation, YubiKey, ReactFlow, catalogue privé et repli support, **84/84 PASS**. Passe 2 sur Firefox, WebKit, Mobile Chrome et Mobile Safari : **trois défauts réels corrigés** — tableaux défilants non atteignables au clavier (`InferenceModelSummary` sur `/truenas`, heatmap DSOMM : `role="region"`, libellé, `tabIndex={0}`, motif de la page pfSense) et contraste 3,77:1 du titre `.intro-section__heading` de `/ai` (passé sur `--link-color`, AA dans les deux thèmes). Le test clavier attend désormais la fin du défilement doux de `theme.css` (CTA de `/fr/contact` mesuré en pleine animation). Après correctifs : Axe + clavier 100/100 (Chromium et mobiles), clavier et parcours homelab 80/80 sur les 5 projets ; SEO Firefox 8/8 en série (les échecs parallèles venaient de la compilation à froid du serveur de dev). Restent la production `www.albanandrieu.com` et le contrôle visuel humain.
- [ ] Valider canonical, `hreflang`, sitemap, redirections et indexabilité sur `www.albanandrieu.com` ; mesurer Lighthouse/P75 sur une période comparable. **01/12 — BLOCKED pour un agent** : la règle Vercel `bot_protection` (challenge, active depuis le 04/08) répond 429 à tout client automatisé ; validation par navigateur humain ou avec le secret de contournement.
- [ ] Analyser les coûts du SSR, les dépendances et les styles historiques avant refactor ; ne jamais activer de cache partagé pour OWNER.

- [ ] Chatbot de support : option A retenue le 26/11 ([étude et exploitation](support-chatbot-study.md)). Côté site **CODED** (page `/support`, routes `/api/support-chat` et `/api/support-contact`, tests unitaires, FAQ `support/knowledge/`) ; non déployé ni accepté. Reste, porté par nabla-compose : secrets dans Vercel, modèle `site-support` et base de connaissance OpenWebUI (import de la FAQ), politique Cloudflare Access *Service Auth*, widget Turnstile et webhook Slack  ; puis règle de limitation de débit Vercel. **Test réel depuis la workstation (28/11)** : OpenWebUI LAN et modèle `site-support` déjà en place répondent ; délai d'en-têtes 8 → 15 s, langue du visiteur et marqueurs `[n]` corrigés côté site ; mode « document entier » de la connaissance à activer dans OpenWebUI ([détail](support-chatbot-study.md#test-réel-depuis-la-workstation--28112026)). **Test Playwright du repli — TESTED (L2 local, 27/11)** : `tests/support-fallback.spec.ts` simule l'assistant indisponible (`503`) puis l'échec du formulaire humain, et vérifie FR/EN l'alerte, l'ouverture de « Parler à un humain » et le lien `mailto` ; 30/30 sur Chromium, Firefox, WebKit et mobiles (`--repeat-each=3`). Recette avec le vrai backend `NOT_RUN`.

### P2 — Efficacité des outils

- [ ] Conserver les points d'entrée canoniques, supprimer un wrapper **uniquement si aucun consommateur ne l'utilise** et si le rollback est documenté. **27/11 (A8, CODED, TESTED L1)** : `npm run audit:dead-code` passe de 24 à 9 exports inutilisés ; `export` retiré des symboles utilisés seulement dans leur fichier, `removeLegacyElementsById` (sans appelant) supprimé, réexports `SITE_NAME`/`TWITTER_HANDLE` retirés de `lib/siteMetadata.ts`. Les 9 restants sont lus par des contrats de test ou sont des points d'entrée CLI ; rollback = revert du commit.
- [ ] Mesurer gains d'exécution et temps agent avant de multiplier les runners, outils ou quality gates.

## Contrat entre dépôts

- **Site Alban :** UX de cartes, affichage des métadonnées déclaratives, ReactFlow/C4, i18n, confidentialité et navigateur.
- **[FastAPI Sample](https://github.com/AlbanAndrieu/fastapi-sample/blob/master/docs/engineering-roadmap.md) :** read-models `/api/site/catalog/v2` et `/api/site/health/v2`, sondes horodatées, provenance, alertes.
- **[nabla-compose](https://github.com/AlbanAndrieu/nabla-compose/blob/master/docs/roadmap-portfolio.md) :** Backstage source d'autorité, apps, DNS/exposition, Gatus/Prometheus, scripts système.
- **Bababou et OpenClaw :** leurs propres roadmaps ; aucune checklist dupliquée ici.

Le détail des décisions du 30/10 au 13/11, les métriques historiques et les explications de PR sont conservés dans [l'archive datée](archive/quality-roadmap-before-v2-reconciliation-2026-11-14.txt).

## Portail cyber — lot validé le 28 novembre 2026

- [ ] SEC-01 : vérifier en Preview la navigation commune Security, CISO, CTEM, CTID et références ; thème, clavier et petits écrans FR/EN.
- [ ] SEC-02 : routes canoniques CISO/CTID sous `/security/`, redirections directes, catalogue SEO et tests legacy implémentés dans #343 ; validation HTTP et Preview restante.
- [ ] SEC-03 : valider le cycle CTEM et la présentation CISO ; aucun KPI privé ou fictif.
- [ ] SEC-04 : valider la page de conformité et compléter filtres par rôle, domaine et juridiction. **01/12 — CODED, TESTED (L1 + L2 local)** : `lib/complianceTags.ts` étiquette les 20 références (rôle, domaine, juridiction), `ComplianceExplorer` filtre côté client (page toujours statique), libellés FR/EN ; `complianceFilters.test.ts` 3/3, `security-compliance-filters.spec.ts` + Axe 15/15 sur 5 navigateurs. Reste la Preview et le contrôle visuel.
- [ ] SEC-05 : valider le tri global CTID, les compteurs 24 h, les filtres par source/catégorie/criticité, les sources Microsoft et la distinction criticité éditoriale / CVSS vérifié.
- [ ] SEC-06 : dans fastapi-sample, enrichir le flux public avec avis MSRC, KEV/EPSS et résumés FR mis en cache ; conserver les preuves et la source originale. Contrat versionné, traduction LiteLLM tracée dans Langfuse, aucun appel LLM par visite ; respecter la publication publique par liste d’autorisation. Le site ne doit afficher aucune traduction non fournie ni aucune note CVSS supposée.
- [ ] SEC-07 : vérifier le rafraîchissement et la consommation Vercel avant activation ; cible 15 minutes côté collecteur, sans poll agressif côté navigateur. **01/12 — CODED** : route en cache CDN 10 min (`s-maxage=600`, au plus ~6 exécutions/h), rafraîchissement du widget toutes les 10 min suspendu quand l'onglet est caché. Consommation Vercel réelle `NOT_MEASURED`.
