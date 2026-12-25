# Roadmap d'ingénierie — interfaces homelab Site Alban

> Réconciliation le 2026-12-24 (base master `6c3dd62`), lot A2 au rang 4 de la roadmap générale validée.

Backlog du **consommateur Next.js/React** de Backstage V2 : TrueNAS et Architecture, FR/EN, cartes, états, graphes, accès et cache. Gates transverses, FinOps et sécurité applicative : [roadmap générale](quality-roadmap.md).

[Historique au 02/12 avant consolidation](https://github.com/AlbanAndrieu/nabla-site-alban/blob/87657ab95712aba8e7a39d795060084fb374e5cc/docs/homelab-roadmap.md) · [Archive au 14/11](archive/homelab-roadmap-before-v2-reconciliation-2026-11-14.txt) · [Contrat V2 vivant](homelab-services-catalog.md) · [Runbook frontend](frontend-runtime-scripts-runbook.md) · [Contrat de santé](homelab-dependency-health-ui.md).

## Jalons historiques et état de réception au 13 décembre

| Chantier | Réalisé dans Git | Limite de preuve |
| --- | --- | --- |
| S0/H17 — Coupure V1 → V2 (clos côté Site) | [#301](https://github.com/AlbanAndrieu/nabla-site-alban/pull/301), [#329](https://github.com/AlbanAndrieu/nabla-site-alban/pull/329) fusionnées ; seuls `/api/site/catalog/v2` et `/api/site/health/v2` sont consommés ; garde `homelabNoLegacyCatalogReaders.test.mjs` | Pas de nouvelle migration V1 à faire ; parité du producteur et du déploiement à réceptionner |
| S1/S2 — Catalogue, données, permissions | [#303](https://github.com/AlbanAndrieu/nabla-site-alban/pull/303), [#305](https://github.com/AlbanAndrieu/nabla-site-alban/pull/305), [#306](https://github.com/AlbanAndrieu/nabla-site-alban/pull/306) fusionnées ; types, cycle de vie, criticités, FR/EN, cache SERVICE allowlisté, liens et détails OWNER isolés | Recette LAN/WAN sur vrais accès et révocation non attestée |
| S3/S4 — Observations plutôt que déclarations | [Site #348](https://github.com/AlbanAndrieu/nabla-site-alban/pull/348), [#352](https://github.com/AlbanAndrieu/nabla-site-alban/pull/352), [FastAPI #472](https://github.com/AlbanAndrieu/fastapi-sample/pull/472) fusionnées ; état, provenance et fraîcheur, HTTP distinct de santé, protection des boards legacy périmés | Corrélation par référence/révision sur le DTO réel des deux producteurs |
| S5/S6 — UX, icônes, topo | [#321](https://github.com/AlbanAndrieu/nabla-site-alban/pull/321), [#336](https://github.com/AlbanAndrieu/nabla-site-alban/pull/336), [#340](https://github.com/AlbanAndrieu/nabla-site-alban/pull/340), [#359](https://github.com/AlbanAndrieu/nabla-site-alban/pull/359) fusionnées ; focus, CSS, retrait pfSense, icônes, extraction hooks et cibles SSD accessibles | Preview #359 verte, aucun test LAN/OWNER déduit ; contrôler rendu de toutes les cartes |
| S9 — Fenêtre nocturne | [#320](https://github.com/AlbanAndrieu/nabla-site-alban/pull/320) fusionnée ; état `scheduled` violet avec lune, pas un UP/DOWN | Recette jour/nuit après déploiement producteur |
| Lot #363 — V2 pending et preuves | [#363](https://github.com/AlbanAndrieu/nabla-site-alban/pull/363) fusionnée ; TrueNAS et Architecture affichent zéro statut confirmé lorsque le tableau V2 est en attente | Parcours avec API simulée ; recette réelle OWNER/SERVICE sur déploiement à faire |
| Lot #360 — Couverture des preuves et filtre | [#360](https://github.com/AlbanAndrieu/nabla-site-alban/pull/360) fusionnée. Résumé commun TrueNAS/Architecture, historique et filtre scheduled | 29/29 tests ciblés sur le snapshot `87657ab`. Recette du déploiement à faire |
| Lot STALE/raisons Architecture | **CODED** (branche `fix/architecture-service-health-20261219`) : relais périmé affiché STALE avec dernier état et âge, raison explicite de chaque UNKNOWN (champ `reason` fastapi-sample optionnel), retirés/planifiés/désactivés masqués par défaut, synthèse fraîcheur ; clé de diagnostic sur `/api/homelab-status` OWNER (401 amont → 503) | Résiduel (propriétaire Site) : graphe ReactFlow et vue mobile gardent UNKNOWN pour un STALE. Recette : `/architecture` entre deux créneaux relais, puis après déploiement de `reason` amont |
| Lot couverture — déclarés hors service | **CODED** (branche `fix/coverage-declared-off-20261220`) : le label `albandrieu.com/operational-state` (`planned`/`disabled`/`retired`, valeur énumérée seulement) sort un service sans verdict des « inconnus » vers « Déclarés hors service » ; un verdict observé reste compté, la dérive reste visible | Tests ciblés 21/21 et `tsc` ; L3 sur le SHA commité, recette du déploiement à faire |

### Invariants de réception

- Joindre uniquement par `entityRef` et `catalogRevision` identiques. Une entité déclarée n'est ni une observation ni une attestation de disponibilité.
- Sources non exclusives : tableau FastAPI, relais TrueNAS, HTTP public joignable/injoignable, historique. Ne pas additionner ces compteurs comme s'il s'agissait de services distincts.
- Un verdict du DTO avec observations exige une preuve individuelle non-HTTP correspondante et fraîche ; un DTO legacy, une révision divergente, une absence de preuve ou un relais périmé restent explicitement distingués. Le code Site actuel (`TRUENAS_RELAY_FRESH_SECONDS` dans `lib/siteHealthV2.ts`) exige un âge strictement inférieur à 4500 s (relais horaire + 15 min ; ancien seuil 900 s). Réception de la cadence producteur et du SHA déployé à faire ; aucun seuil modifié par cette réconciliation.
- HTTP seul n'est pas la santé ; une sonde refusée, absente, périmée ou non exécutée n'est pas un DOWN. `scheduled` n'est pas Healthy ; un badge coloré ne vaut pas preuve.
- OWNER seulement après autorisation serveur, révocation = retrait immédiat des données privées ; SERVICE expurgé, aucun lien privé, secret ou état OWNER dans le cache. Aucun polling supplémentaire, aucune arête inventée.

## Backlog restant — options de priorité

Les tranches S1–S7 ci-dessous sont fusionnées (PR #445–#450, #452–#453) ; preuves ciblées dans [OpenSpec A2](../openspec/changes/receive-homelab-v2-a2/tasks.md) et S7 ci-dessous. Les portes locales non exécutées sur certaines branches, les recettes navigateur et l'acceptation métier ne sont pas déduites des fusions. S1 à S9 restent ouverts pour leurs résidus ; les seuls travaux locaux actuellement sélectionnables sont S7 (inventaire de consommateurs). S1–S6/S9 attendent des reçus réels, S8 des preuves producteur. Aucun accès SSH, aucune sonde simulée ni demande d'action au propriétaire. Les états de la [roadmap générale](quality-roadmap.md#exécution-autonome--sans-ssh-ni-intervention-opérateur-2412) gouvernent la sélection, pas la fermeture des recettes.

| ID | P | Action vérifiable / critère de clôture |
| --- | --- | --- |
| **S1** | P0 | **RUNTIME_WAIT** : **CODED/TESTED** #445/#446 : état déclaré allowlisté dans SERVICE/cache, graphe divergent rejeté sans arête inventée. Reste : valider la parité cartes/graphe, les identités, types, criticités, cycles de vie, le cache SERVICE expurgé, les filtres et libellés FR/EN |
| **S2** | P0 | **RUNTIME_WAIT** : **CODED/TESTED** #447 : audit exige `HOMELAB_AUDIT_SHA` complet et vérifie `/api/deployment` au début et à la fin. Reste : recette OWNER/LAN et SERVICE/WAN sur SHA réellement déployé. Vérifier `/api/homelab-access?diagnose=1`, refus attendus, retrait des vues privées à révocation et inspection du stockage navigateur |
| **S3** | P1 | **RUNTIME_WAIT** : **CODED/TESTED** #448 : conserver HTTP/historique des déclarés hors service après expiration, sans confirmer la santé. Reste : comparer les observations Cloud/TrueNAS, Gatus/Prometheus et sondes OWNER effectivement disponibles, par ref/révision/fraîcheur. Réconcilier totaux avec DTO avant/après expiration du relais ; toute métrique absente = inconnu |
| **S4** | P1 | **RUNTIME_WAIT** : **CODED** : #363 distingue le tableau en attente. #365 aligne TrueNAS sur Architecture quand les révisions divergent, avec zéro statut confirmé et sans mise en cache des observations incompatibles. #449 masque aussi les observations du tableau pending (59 tests ciblés rapportés). Recetter ces cas sur le déploiement, ainsi que format ancien, déclaré sans sonde, historique et indisponibilité |
| **S5** | P1 | **RUNTIME_WAIT** : **CODED/TESTED** #453 : annonces ReactFlow FR/EN, instructions lecture seule. Reste : mesurer ReactFlow/taille catalogue et tester navigation clavier, lecteur d'écran, thèmes, badges, axe WCAG et 320/390 px sur vrais parcours FR/EN |
| **S6** | P1 | **RUNTIME_WAIT** : **CODED/TESTED** #450 : exclure identités C4 ambiguës et leurs arêtes. Reste : vérifier icônes pour chaque service déclaré par Compose ; C4/topologie avec arêtes canoniques uniquement, liens OWNER sur preuve autorisée. Contrôler retrait pfSense et navigation profonde |
| **S7** | P2 | **CODE_READY** : **CODED/TESTED (tranche hors ligne)** : inventaire `7730103`, puis filtre `--only-unreferenced` des scripts sans référence npm directe. [Preuves et recette S7](#s7--tranche-hors-ligne-du-24-décembre-2026). Prochaine tranche source : inventorier imports, commandes, CI et consommateurs hors dépôt lisibles ; retirer seulement un wrapper prouvé inutilisé avec tests. Mesures temps/coût en RUNTIME_WAIT ; `scripts/homelab-script-inventory.mjs`, `unit-tests/homelabScriptInventory.test.mjs`, `npm run audit:homelab:inventory` |
| **S8** | P2 | **DEPENDENCY_WAIT** : Afficher CPU/RAM/GPU/ZFS uniquement si les producteurs fournissent des mesures horodatées autorisées ; valider couverture et unités, sinon inconnu. Dimensionnement infrastructure dans Compose Factory OpenHands : H17 catalogue Compose + H05 FastAPI uniquement, futur GPU si preuve autorisée ; pas de lien interne, nom de nœud, secret ou état privé dans la vue publique, pas de nouvelle sonde Site. |
| **S9** | P1 | **RUNTIME_WAIT** : Vérifier `scheduled` de jour et état observé dans la fenêtre 01:00–07:00 pour les apps réellement étiquetées ; filtre commun cartes/Architecture, pas d'inférence de disponibilité |

**Ordre interne conservé : G7 (S1–S4/S9) → G6 (S5–S6) → G8 (S7).** La priorité globale Site est [A1 → A3 → A4/A7 → A2 → A8 → SEC → A9 → A6](quality-roadmap.md#priorités-validées-le-13-décembre-2026). H17/H05 demeurent les prérequis des recettes opérationnelles H13 ; aucune priorité ne permet de contourner S2. S2 et la qualité A1 sont des gates, non des tâches implicitement validées. Le chantier S8 conserve exclusivement les ressources homelab. La sélection FreshRSS IA (ancien doublon S8) relève de [SEC-06](quality-roadmap.md#portail-cyber--lot-validé-le-28-novembre-2026) et de FastAPI. Le suivi d'inventaire de scripts est désormais centralisé sur S7/A8 avec la commande unique `npm run audit:homelab:inventory`.

### S7 — tranche hors ligne du 24 décembre 2026

- [x] **[hors-ligne]** Ajouter `npm run audit:homelab:inventory -- --only-unreferenced`, compatible texte, `--json` et `--check`, sans changer la sortie par défaut. `--check` contrôle toujours l'inventaire complet : une sélection filtrée vide n'est pas une erreur, un inventaire réellement vide reste une erreur.
  - Preuve : `node --test unit-tests/homelabScriptInventory.test.mjs` avant correction **2 réussites / 3 échecs** (filtre absent), après correction **5 réussites / 0 échec** ; vrais processus CLI et fixtures temporaires, sans mock ni dépendance ajoutée.
  - `npm run audit:homelab:inventory`, `npm run audit:homelab:inventory -- --only-unreferenced` et `node scripts/homelab-script-inventory.mjs --check --only-unreferenced --json` : **PASS**. Le filtre retourne `homelab-audit-policy.mjs` et `sync-homelab-icons.mjs`. Node **24.22.3** / npm **12.2.2** ; avertissement npm attendu, le dépôt épingle Node **24.22.1**.
  - Sans référence npm directe ne signifie **ni sans consommateur, ni supprimable** : `homelab-audit-policy.mjs` est importé par `audit-homelab-access.mjs` et `diagnose-homelab-429.mjs`. Aucun wrapper supprimé, aucune commande inventoriée exécutée, aucun gain de temps revendiqué.
- **25/12 — consommateurs vérifiés dans le checkout #458 :** `homelab-audit-policy.mjs` reste importé par `scripts/audit-homelab-access.mjs:15` et `scripts/diagnose-homelab-429.mjs:10` ; `sync-homelab-icons.mjs` est appelé par `justfile:95` et `justfile:98`, et conservé explicitement par `scripts/README.md:56`. Aucun des deux candidats sans référence npm directe n'est supprimable. Les 5 contrats d'inventaire et `npm run test:catalog:v2` passent ; consommateurs hors dépôt NOT_RUN (non présents dans ce checkout), pas de suppression ni de gain mesuré.
- [ ] **S7 reste ouvert** : mesurer la préparation avant/après sur un poste comparable, vérifier imports/CI/commandes opérateur puis retirer un wrapper prouvé inutilisé avec ses tests. Cette tranche livre seulement le filtre recommandé dans la roadmap qualité.

#### Recette

- [ ] **L2/L3 — NOT_RUN** : accès requis à un checkout propre avec Node 24.22.1/npm 12.2.2 et dépendances déjà disponibles ; commande `npm run quality:agent:publish && npm run quality:agent:publish -- --status` (`scripts/agent-publish.sh` présent). Attendu : preuve complète sur le SHA final, sans remplacer les contrôles par les cinq tests ciblés. Retour arrière : ne pas fusionner en cas d'échec, corriger sur la branche. Aucune installation ni porte complète exécutée dans ce conteneur.
- [ ] **Mesure avant/après — NOT_RUN** : accès requis au même poste opérateur et à ses checkouts avant/après, mêmes outils et caches ; commandes `/usr/bin/time -f 'elapsed_s=%e max_rss_kib=%M' bash scripts/agent-offline-context.sh preflight` et `/usr/bin/time -f 'elapsed_s=%e max_rss_kib=%M' npm run audit:homelab:inventory -- --only-unreferenced` (`scripts/agent-offline-context.sh` et `scripts/homelab-script-inventory.mjs` présents). Attendu : relevés répétés associés aux SHA, coût du filtre distingué de la préparation complète ; aucune économie déduite d'un seul relevé. Retour arrière : conserver le mode sans filtre et ne retirer aucun wrapper sans preuve.
- [ ] **DEPLOYED — NOT_RUN** : accès requis au checkout opérateur après fusion autorisée ; commande `git rev-parse HEAD && npm run audit:homelab:inventory -- --only-unreferenced`. Attendu : SHA livré identifiable et filtre disponible ; aucun déploiement Site/TrueNAS ni accès LAN requis pour cette tranche. Retour arrière : revenir à la commande sans filtre, ou faire révoquer le commit S7 par le propriétaire.
- [ ] **ACCEPTED — NOT_RUN** : accès requis au poste et aux usages réels de l'opérateur ; commandes `node --test unit-tests/homelabScriptInventory.test.mjs` et `git grep -n -E 'homelab-audit-policy|sync-homelab-icons' -- scripts unit-tests .github justfile package.json`. Attendu : 5 tests réussis, consommateurs trouvés conservés et usages hors dépôt examinés avant toute suppression. Retour arrière : abandonner le retrait envisagé et garder les wrappers.

## Critères de clôture

- [ ] **S5–S6 / S9** : valider clavier, mobile, icônes et état scheduled avec données autorisées, sans déduire une disponibilité.
- [ ] **S1–S4** : rapprocher en FR/EN les données des deux vues sur le SHA déployé, avec les parcours OWNER/LAN et SERVICE/WAN du runbook.

1. **L0/L1 :** SHA de la branche et de la base, contrat V2 et tests ciblés ; L2/L3 selon [AGENTS.md](../AGENTS.md). Une preuve sur snapshot n'est pas L3.
2. **Recette réelle :** sur `/truenas` et `/architecture` (et préfixe FR), comparer déclarés/confirmés/inconnus, `entityRef`, révision et preuves horodatées aux réponses SERVICE ; répéter depuis LAN/OWNER et WAN/SERVICE, avant/après révocation et expiration.
3. **Cas négatifs :** board pending/stale, refus d'accès, format legacy et catalogue incompatible ; secrets et données privées ne doivent pas apparaître dans les sorties publiques. Les statuts 401/403/429 ne prouvent pas une panne du service amont.
4. **UI et coût :** clavier, responsive 320/390, axe, parité FR/EN et icônes ; capturer une baseline de latence, rendu et requêtes avant toute modification de cadence. Ne pas simuler un LAN autorisé par en-têtes.

## Priorités de modularisation — G7 / G6 / G8

- **G7 :** historiques au 27/11, `HomelabServicesBlock.tsx` 447 lignes et `useHomelabHealth.ts` 469 lignes après extractions de lecteurs, horloge et liens profonds. Prochain lot : mesurer au HEAD final, extraire sélecteurs/composants sur la base de tests, préserver identité, état, cache et cadence.
- **G6 :** découpage CSS Architecture déjà fusionné (#321). Refaire inventaire/captures, ne pas refaire le découpage historique ni retirer des styles sans comparaison visuelle.
- **G8 :** inventorier les consommateurs avant toute suppression de wrapper ; smoke production et scripts opérateur suivent A8. `just code-footprint` ; [ancien relevé comparatif](quality-roadmap.md#taille-du-code-et-recommandations--référence-du-14-novembre-2026).

## Optimisations de rendu codées (non mesurées)

Index OWNER O(N), index de santé communs, horloge unique suspendue en arrière-plan, alerte runtime unique, fallback topologie declared-only (zéro relation inventée), recherche et libellés communs, extraction des lecteurs HTTP bornés, effets et liens profonds. Les vues SERVICE invalident les anciennes observations après suspension d'au moins 120 s et ne réutilisent pas un ancien UP/DOWN après erreur réseau. Ces changements sont intégrés dans les PR antérieures ; #360 poursuit la couverture des preuves sans ajouter de polling. Aucune économie CPU/INP/CLS n'est mesurée ici.

## Passe roadmap du 21 novembre 2026

Historique intégré par #336 : retrait de pfSense, H17, synchronisation des icônes Compose et mise à jour du graphe OWNER. [Runbook de la passe](runbooks/2026-11-21-roadmap-loop-state.md) · [Attribution des icônes](homelab-icon-attributions.md). Seuls S1/S2/S6 restent ouverts côté réception ; ne pas recopier la topologie opérationnelle dans la roadmap.

## Vérifications disponibles

```bash
npm ci
npm run test:catalog:v2
npm run test:unit
npm run lint
npm run lint:css
npm run typecheck
npm run build
npm run quality:agent:publish
# Sur réseau autorisé uniquement : just audit-owner / just audit-service.
```

Construction, gate L2/L3 et parcours LAN/WAN du HEAD final ne sont pas déclarés exécutés par cette consolidation.

## Propriété

**Site :** cartes, filtres, accessibilité, C4, sélecteurs, cache et recette. **FastAPI :** read-models V2, observations, provenance/fraîcheur, agrégation et alertes. **Compose :** catalogue source, services, exposition, probes, métriques, scripts système. Les tâches producteur/infrastructure ne restent pas comme implémentation dans le backlog Site.

Les historiques détaillés, décisions et résultats datés restent dans [Git au 02/12](https://github.com/AlbanAndrieu/nabla-site-alban/blob/87657ab95712aba8e7a39d795060084fb374e5cc/docs/homelab-roadmap.md) et les archives de l'index. Le backlog actif ne les répète pas.

## CRYPTO-01 / H13
- Compose [#583](https://github.com/AlbanAndrieu/nabla-compose/pull/583) et [#591](https://github.com/AlbanAndrieu/nabla-compose/pull/591) fusionnées : corpus HTTP et contrat TLS/PQC producteurs, sans preuve runtime déduite. La distribution du corpus Site et la réception CTEM relèvent d'A3 ; la vue OWNER agrégée dépend du contrat FastAPI V2.
- Inventaire edge public par scan TLS [Compose](https://github.com/AlbanAndrieu/nabla-compose/pull/542) ; smoke de production refuse NODE_TLS_REJECT_UNAUTHORIZED=0 et minimum TLS inférieur à 1.2. Pour l'ingress Talos, options nommées après recette, pas de WAF assimilé à un filtre TLS.
- Projection V2 sur données désensibilisées seulement : état classical, PQ transport/signature et fraîcheur du reçu OWNER, jamais inférer conformité à partir de TLS trusted ou publier clés/empreintes. Intégration UI, scan et recette runtime NOT_RUN.
