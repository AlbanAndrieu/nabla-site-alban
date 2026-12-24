# Tâches — Réception du catalogue Homelab V2

## 1. Résidus A2/S1–S9/H17/H05

- [ ] 1.1 Recetter S1–S9 selon l'ordre interne G7→G6→G8, mêmes SHA/version/révision que producteurs ; vérifier relations, icônes et actifs physiques.
- [ ] 1.2 Recetter OWNER/SERVICE, refus anonyme non masqué par challenge Vercel, révocation/cache, navigation et rollback ; aucune ouverture publique.

Les statuts et preuves historiques résident dans la roadmap liée. Ne cocher qu'après preuve de la tâche ; conserver les limites et NOT_RUN. Aucun changement de priorité.

## S2 — Tranche hors ligne : recette liée au SHA déployé

- [x] S2.1 [hors-ligne] Exiger `HOMELAB_AUDIT_SHA` complet dans l'audit OWNER/SERVICE ; comparer `/api/deployment` avant le diagnostic d'accès et après l'inspection du stockage. Bloquer les reçus absents, invalides, non-200 ou divergents sans afficher leur corps. Inclure le SHA vérifié dans le verdict final.

### Preuves — passe 20261224T005928 (2026-12-24 UTC)

- **CODED / TESTED (L1 ciblé)** : classification réelle des reçus, sans mocks ni dépendance ajoutée. Intégration au parcours Playwright contrôlée par contrat source seulement, pas par exécution navigateur.
- Base `98ada84aec801d62081b443d0daea95dc9019b37`, branche `openhands/roadmap-s2`. La PR S1 #446 modifie aussi ce fichier mais seulement en fin de document ; insertion S2 avant la section 2 pour préserver son ajout. Aucun fichier de code partagé. La garde complète signale `PR_GUARD_REUSE` documentaire, pas un PASS global ; garde des cinq chemins code/tests/runbook : `PR_GUARD_NO_MATCH`.
- Avant implémentation : `timeout 120 node --test --test-reporter=tap --test-concurrency=1 unit-tests/homelabAuditPolicy.test.mjs unit-tests/homelabAuditFlow.test.mjs` → **2 PASS, 2 FAIL, 0 SKIP**, sortie 1 : export `classifyAuditDeployment` absent et contrôle d'ordre du pré/postcontrôle en échec.
- Après implémentation, même commande → **15 PASS, 0 FAIL, 0 SKIP**, sortie 0, Node 24.22.3. Cas : égalité exacte, casse hexadécimale, SHA absent/abrégé/invalide, transport/redirection/challenge, payload malformé, bascule de déploiement et absence de fuite dans le verdict.
- `git diff --check`, `node --check scripts/audit-homelab-access.mjs` et `node --check scripts/homelab-audit-policy.mjs` → PASS. `python3 scripts/check_code_size.py --baseline-ref origin/master scripts/audit-homelab-access.mjs scripts/homelab-audit-policy.mjs unit-tests/homelabAuditPolicy.test.mjs unit-tests/homelabAuditFlow.test.mjs` → **4 fichiers, 0 avertissement, 0 erreur**. Formatage automatisé/pre-commit : NOT_RUN (outils absents ; reprise par la porte complète ci-dessous).
- **DEPLOYED NOT_RUN / ACCEPTED NOT_RUN**. S2 et 1.2 restent ouverts : vrais OWNER/LAN et SERVICE/WAN, refus, révocation dans un même profil, stockage, SHA/version/révision producteurs. Deux lectures du SHA ne constituent pas une attestation de toutes les instances ni des déploiements transitoires ; fenêtre de déploiement stable requise.

## Recette

Les scripts cités existent ; aucune installation, suite complète ou requête LAN/WAN n'est effectuée pendant cette passe.

- [ ] **Porte complète, L2/L3, hooks, typecheck/build — NOT_RUN.** Accès requis : poste Node 24/npm 12 déjà équipé, checkout propre du HEAD de cette PR. Commandes : `npm run quality:agent:publish` puis `npm run quality:agent:publish -- --status` (`scripts/agent-publish.sh`). Attendu : preuve au HEAD/base exacts, aucun contrôle ignoré. Retour arrière : conserver Draft, corriger sans désactiver de hook ; ne pas fusionner/déployer.
- [ ] **CLI OpenSpec — NOT_RUN.** Accès requis : poste disposant du CLI verrouillé par `openspec/tooling/package-lock.json`, absent ici. Commande : `OPENSPEC_TELEMETRY=0 ./openspec/tooling/node_modules/.bin/openspec validate receive-homelab-v2-a2 --strict`. Attendu : changement valide, recette non cochée avant réception. Retour arrière : corriger cette section, ne pas archiver.
- [ ] **OWNER/LAN et SERVICE/WAN — DEPLOYED NOT_RUN / ACCEPTED NOT_RUN.** Accès requis : SHA validé déployé par le propriétaire, fenêtre stable, checkout correspondant, Playwright/Chromium et deux réseaux réels ; identité OWNER autorisée dans le shell, jamais dans les rapports. Depuis le LAN : `BASE_URL=https://www.albanandrieu.com HOMELAB_AUDIT_SHA="$(git rev-parse HEAD)" HOMELAB_AUDIT_EXPECT=owner node scripts/audit-homelab-access.mjs`. Depuis le WAN : `BASE_URL=https://www.albanandrieu.com HOMELAB_AUDIT_SHA="$(git rev-parse HEAD)" HOMELAB_AUDIT_EXPECT=service node scripts/audit-homelab-access.mjs`. Attendu : SHA identique avant/après, diagnostic conforme, refus privés 404 en SERVICE, inspection FR/EN et stockage sans donnée OWNER ; un 503 source indisponible ne prouve pas la santé. Retour arrière : propriétaire redéploie le précédent SHA validé, fermer le profil de recette, sans changer les droits ni ouvrir le WAN.
- [ ] **Refus attendu et mauvais SHA — ACCEPTED NOT_RUN.** Accès requis : environnement de recette déjà configuré en refus strict, origine HTTPS approuvée dans `S2_DENIED_ORIGIN` et checkout du SHA déployé, sans désactiver SERVICE en production, Playwright/Chromium. Commande : `BASE_URL="${S2_DENIED_ORIGIN:?origine de recette requise}" HOMELAB_AUDIT_SHA="$(git rev-parse HEAD)" HOMELAB_AUDIT_EXPECT=denied node scripts/audit-homelab-access.mjs`. Attendu : décision applicative denied, routes privées et SERVICE en 404 ; challenge/429 = BLOCKED, jamais refus validé. Commande pour le mauvais SHA : `BASE_URL=https://www.albanandrieu.com HOMELAB_AUDIT_SHA=0000000000000000000000000000000000000000 HOMELAB_AUDIT_EXPECT=service node scripts/audit-homelab-access.mjs` : sortie 4 avant toute sonde privée. Retour arrière : arrêter l'audit et rétablir seulement la variable SHA, aucun changement de sécurité.
- [ ] **Révocation dans le même profil — ACCEPTED NOT_RUN.** Accès requis : propriétaire, vrai profil OWNER ouvert puis révocation autorisée de la seule session de recette. Commande de contrôle séparée depuis le WAN : `BASE_URL=https://www.albanandrieu.com HOMELAB_AUDIT_SHA="$(git rev-parse HEAD)" HOMELAB_AUDIT_EXPECT=service node scripts/audit-homelab-access.mjs`. Complément manuel indispensable dans le profil initial sur `/truenas`, `/architecture`, `/fr/truenas`, `/fr/architecture` : retirer l'autorisation, constater le retrait des vues/liens privés et inspecter localStorage/sessionStorage/IndexedDB/CacheStorage sans exporter leurs valeurs. Le script utilise un profil neuf et ne valide pas cette transition. Attendu : aucune donnée privée résiduelle ni cache OWNER. Retour arrière : fermer le profil de recette, propriétaire restaure uniquement la session autorisée ; aucune extension de droits.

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
