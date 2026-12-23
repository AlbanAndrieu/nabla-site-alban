# Tâches — Réception du catalogue Homelab V2

## 1. Résidus A2/S1–S9/H17/H05

- [ ] 1.1 Recetter S1–S9 selon l'ordre interne G7→G6→G8, mêmes SHA/version/révision que producteurs ; vérifier relations, icônes et actifs physiques.
- [ ] 1.2 Recetter OWNER/SERVICE, refus anonyme non masqué par challenge Vercel, révocation/cache, navigation et rollback ; aucune ouverture publique.

Les statuts et preuves historiques résident dans la roadmap liée. Ne cocher qu'après preuve de la tâche ; conserver les limites et NOT_RUN. Aucun changement de priorité.

## 2. Tranche S1 hors ligne — état déclaré SERVICE

- [x] 2.1 [hors-ligne] Conserver exclusivement `active|planned|disabled|retired` (`operationalState`) dans la projection SERVICE et son cache navigateur ; vérifier le trajet réel lecture/écriture, l'identité/révision inchangée, l'expurgation des valeurs hors enum et l'absence d'inférence de santé.

S1 reste ouvert : parité complète cartes/graphe, types, criticités, cycles de vie, filtres et libellés FR/EN sur le SHA déployé, avec les parcours OWNER/SERVICE, à réceptionner dans 1.1–1.2.

### Preuves — passe 20261223T231724 (2026-12-23 UTC)

- **CODED / TESTED (L1 ciblé)** : l'allowlist commune aux réponses SERVICE en direct et au cache conserve les quatre états déclarés, jamais un verdict de santé. Aucun champ OWNER supplémentaire autorisé.
- Avant correction : `timeout 120 node --test --test-concurrency=1 unit-tests/homelabPublicBrowserCache.test.mjs` → **26 PASS, 1 FAIL**, `SERVICE preserves declared operational states in live and cached catalogs`, `undefined` au lieu de `active` (code retour 1).
- Après correction : `timeout 120 node --test --test-concurrency=1 unit-tests/homelabPublicBrowserCache.test.mjs unit-tests/homelabCatalogCardMetadata.test.mjs unit-tests/homelabFiltersAccessibility.test.mjs` → **31 PASS, 0 FAIL, 0 SKIP** (code retour 0, Node 24.22.3, aucune dépendance installée). Cache réel avec stockage en mémoire ; métadonnées FR/EN et accessibilité des filtres contrôlées par contrats source, pas par rendu navigateur.
- `git diff --check` → PASS ; `python3 scripts/check_code_size.py --baseline-ref origin/master lib/homelabPublicBrowserCache.ts unit-tests/homelabPublicBrowserCache.test.mjs` → **0 erreur**, 2 avertissements (>300 lignes, tous deux <600).
- **L2/L3, porte complète `npm run quality:agent:publish`, pre-commit, typecheck/build, validation CLI OpenSpec : NOT_RUN** (dépendances absentes, aucune installation ni suite complète autorisée dans cette passe).
- **DEPLOYED NOT_RUN / ACCEPTED NOT_RUN** : aucun accès TrueNAS/LAN/OWNER et aucun déploiement. Après déploiement autorisé du SHA de la PR, réception exacte depuis le WAN/SERVICE : `BASE_URL=https://www.albanandrieu.com HOMELAB_AUDIT_EXPECT=service node scripts/audit-homelab-access.mjs` ; depuis le LAN avec identité OWNER autorisée : `BASE_URL=https://www.albanandrieu.com HOMELAB_AUDIT_EXPECT=owner node scripts/audit-homelab-access.mjs`. Ces audits ne remplacent pas la comparaison visuelle FR/EN des deux vues ni la recette complète de S1.
- Cache antérieur sans `operationalState` : reste sans état déclaré jusqu'au rechargement réseau ; aucune migration ou déduction d'état implicite.


## 3. Tranche S1 hors ligne — parité des métadonnées cartes/graphe

- [x] 3.1 [hors-ligne] Refuser une topologie SERVICE dont le nom, le type, la catégorie ou la criticité divergent de la carte de même `entityRef`. Couvrir réponse directe, écriture et relecture de cache altéré ; conserver les cartes expurgées, sans reconstruire de relations. Vérifier le cas cohérent avec ordre inversé, criticité absente et jointure exacte ref/révision.

### Preuves — passe 20261223T235928 (2026-12-23 UTC)

- **CODED / TESTED (L1 ciblé)** : comparaison aux cartes déjà expurgées, indexée par référence complète en O(N). Une divergence invalide seulement la topologie (`null`) ; le repli existant affiche les déclarations sans arêtes inventées. Aucun changement de droit, champ OWNER, santé, cache TTL, polling ou libellé.
- Base `98ada84aec801d62081b443d0daea95dc9019b37` ; branche `openhands/roadmap-s1` reprise et synchronisée sans force-push. La tranche 2.1 déjà intégrée via #445 n'est pas réimplémentée ; aucun diff final sur `AGENTS.md`.
- Avant correction : `timeout 120 node --test --test-concurrency=1 unit-tests/homelabCatalogTopologyParity.test.mjs` → **2 PASS, 6 FAIL, 0 SKIP**, code retour 1 (`ERR_ASSERTION` : graphe divergent conservé au lieu de `null`).
- Après correction : `timeout 120 node --test --test-concurrency=1 unit-tests/homelabCatalogTopologyParity.test.mjs unit-tests/homelabPublicBrowserCache.test.mjs unit-tests/homelabCatalogCardMetadata.test.mjs unit-tests/homelabFiltersAccessibility.test.mjs` → **39 PASS, 0 FAIL, 0 SKIP**, code retour 0 (Node 24.22.3). Fonctions de production réellement exécutées avec stockage en mémoire, sans mock ; FR/EN et filtres couverts seulement par contrats source existants, pas par rendu navigateur.
- `git diff --check` → PASS ; `python3 scripts/check_code_size.py --baseline-ref origin/master lib/homelabPublicBrowserCache.ts unit-tests/homelabCatalogTopologyParity.test.mjs` → **0 erreur**, 1 avertissement (cache : 397 lignes, inférieur à 600).
- **L2/L3, porte complète, pre-commit/formatage automatisé, typecheck/build, CLI OpenSpec : NOT_RUN**. Dépendances absentes ; aucune installation et aucune suite complète exécutée. **DEPLOYED NOT_RUN / ACCEPTED NOT_RUN**.
- S1 et 1.1–1.2 restent ouverts : parité complète des cycles de vie, criticités métier, filtres, libellés et rendu FR/EN, puis réception OWNER/SERVICE sur le SHA déployé. Cette tranche ne vaut pas recette globale.

## Recette

Les scripts de publication et d'audit ci-dessous existent dans ce dépôt. Aucun accès réel, déploiement ou résultat distant n'est déduit des tests en mémoire.

- [ ] **Porte complète / L2–L3 — NOT_RUN.** Accès requis : poste de validation Node 24/npm 12 avec dépendances et outils de hooks disponibles, checkout propre du HEAD de la PR. Commandes : `npm run quality:agent:publish` puis `npm run quality:agent:publish -- --status` (script `scripts/agent-publish.sh`). Attendu : preuve complète sur HEAD/base exacts, sans contrôle ignoré ; comprend les contrôles natifs non exécutables ici. Retour arrière : ne rien fusionner ni déployer en cas d'échec, conserver Draft et corriger ; aucune désactivation de hook.
- [ ] **OpenSpec — NOT_RUN.** Accès requis : poste équipé du CLI verrouillé par `openspec/tooling/package-lock.json` (binaire absent ici). Commande : `OPENSPEC_TELEMETRY=0 ./openspec/tooling/node_modules/.bin/openspec validate receive-homelab-v2-a2 --strict`. Attendu : changement valide, tâches de recette toujours ouvertes tant que non reçues. Retour arrière : corriger les documents de cette tranche ; ne pas archiver le changement.
- [ ] **SERVICE/WAN, parité FR/EN et cache — DEPLOYED NOT_RUN / ACCEPTED NOT_RUN.** Accès requis : SHA de la PR déployé par le propriétaire, poste WAN/SERVICE autorisé avec Playwright. Commande : `BASE_URL=https://www.albanandrieu.com HOMELAB_AUDIT_EXPECT=service node scripts/audit-homelab-access.mjs`. Attendu : audit sans échec ; compléter manuellement `/truenas`, `/architecture`, `/fr/truenas`, `/fr/architecture` avant/après rechargement du cache, mêmes refs/révision et nom/type/catégorie/criticité ; aucune donnée OWNER dans le stockage. Une topologie incohérente doit laisser les seules déclarations sans arêtes, jamais des métadonnées contradictoires. Retour arrière : propriétaire redéploie le précédent SHA validé et efface uniquement les caches SERVICE du navigateur de recette.
- [ ] **OWNER/LAN, refus et révocation — DEPLOYED NOT_RUN / ACCEPTED NOT_RUN.** Accès requis : même SHA déployé, vrai LAN et identité OWNER autorisée, Playwright ; aucun en-tête LAN simulé. Commande : `BASE_URL=https://www.albanandrieu.com HOMELAB_AUDIT_EXPECT=owner node scripts/audit-homelab-access.mjs`. Attendu : accès conforme, parité des deux vues FR/EN ; après révocation autorisée, aucune donnée ni navigation privée résiduelle et relecture SERVICE expurgée. Retour arrière : propriétaire restaure le précédent SHA validé et la session de recette autorisée, sans élargir de droits ni exposer le WAN.
