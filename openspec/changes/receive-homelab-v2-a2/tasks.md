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
