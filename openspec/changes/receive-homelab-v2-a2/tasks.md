# Tâches — Réception du catalogue Homelab V2

## S3 — Tranche hors ligne : couverture indépendante du cycle de vie

- [x] S3.1 [hors-ligne] Réconcilier les compteurs SERVICE avec le DTO avant, à et après expiration du relais : conserver les observations HTTP et l'historique des services déclarés `planned|disabled|retired`, même sans verdict courant. Garder les sources non exclusives et les totaux distincts ; HTTP seul ne confirme jamais la santé.

### Preuves — passe 20261224T015928 (2026-12-24 UTC)

- **CODED / TESTED (L1 ciblé)** : suppression de la sortie prématurée qui masquait les sources d'un service déclaré hors service. Aucun changement de verdict, seuil, permission, DTO, cache, polling ou donnée OWNER. Imports `.ts` explicites pour exécuter les vrais modules sous Node natif sans installer `tsx`.
- Avant correction : `timeout 120 node --test --test-reporter=tap --test-concurrency=1 unit-tests/siteHealthCoverage.test.ts` → **7 PASS, 6 FAIL, 0 SKIP**, sortie 1 : après expiration, `historical` et `httpReachable`/`httpUnreachable` valaient 0 au lieu de 1 pour les trois états hors service.
- Après correction : `timeout 120 node --test --test-reporter=tap --test-concurrency=1 unit-tests/siteHealthCoverage.test.ts unit-tests/homelabPublicBrowserCache.test.mjs` → **40 PASS, 0 FAIL, 0 SKIP**, sortie 0, Node 24.22.3. Parseur, index et couverture réels, sans mocks ; cache existant avec stockage en mémoire. Cas : seuil −1/égal/+1, HTTP joignable/injoignable, états déclarés, déduplication, ref d'un autre namespace, révision divergente, pending, legacy et preuves absentes. Pas de rendu navigateur.
- `git diff --check` → PASS ; `python3 scripts/check_code_size.py --baseline-ref origin/master lib/siteHealthCoverage.ts unit-tests/siteHealthCoverage.test.ts` → **2 fichiers, 0 avertissement, 0 erreur**.
- Base `98ada84aec801d62081b443d0daea95dc9019b37`, branche `openhands/roadmap-s3`. Garde code/tests : `PR_GUARD_NO_MATCH`. Garde complète : **PR_GUARD_CONFLICT documentaire**, pas PASS : #446 et #447 touchent ce même `tasks.md`. Leurs patches ont été relus ; insertion S3 avant la section 1, distincte de leurs insertions après la section 1 et en fin de document. Aucun code partagé ni reprise de leur périmètre ; réconciliation documentaire à la fusion.
- **L2/L3, porte complète, hooks/formatage automatisé, typecheck/build, CLI OpenSpec : NOT_RUN** (outils/dépendances absents ; aucune installation ni suite complète). **DEPLOYED NOT_RUN / ACCEPTED NOT_RUN**.
- **S3 reste ouvert**, ainsi que 1.1–1.2 : comparaison réelle Cloud/TrueNAS, Gatus/Prometheus et sondes OWNER autorisées, fraîcheur et totaux sur les deux vues FR/EN ; toute métrique absente reste inconnue. La tranche ne crée ni sonde ni métrique et ne simule pas leur disponibilité.
- Le code existant fixe `TRUENAS_RELAY_FRESH_SECONDS` à **4500 s** (relais horaire) alors que la roadmap cite encore **900 s**. Tests paramétrés sur la constante, seuil inchangé ; cohérence producteur/déploiement à réceptionner, aucune extension de fraîcheur dans cette passe.

## Recette

Les scripts cités existent dans ce checkout ; le CLI OpenSpec n'est pas installé. Chaque contrôle reste ouvert jusqu'à sa preuve sur le SHA concerné.

- [ ] **S3 — Porte complète / L2–L3 / hooks / typecheck-build — NOT_RUN.** Accès requis : poste Node 24/npm 12 déjà équipé et checkout propre du HEAD de la PR. Commandes : `npm run quality:agent:publish` puis `npm run quality:agent:publish -- --status` (`scripts/agent-publish.sh`). Attendu : preuve au HEAD/base exacts, aucun contrôle ignoré. Retour arrière : conserver Draft et corriger ; ne pas fusionner/déployer ni désactiver de hook.
- [ ] **S3 — OpenSpec — NOT_RUN.** Accès requis : poste disposant du CLI verrouillé par `openspec/tooling/package-lock.json`. Commande : `OPENSPEC_TELEMETRY=0 ./openspec/tooling/node_modules/.bin/openspec validate receive-homelab-v2-a2 --strict`. Attendu : changement valide, recettes toujours ouvertes avant réception. Retour arrière : corriger les documents S3, sans archiver.
- [ ] **S3 — SERVICE/WAN et expiration réelle — DEPLOYED NOT_RUN / ACCEPTED NOT_RUN.** Accès requis : propriétaire ayant déployé le SHA validé, vérification indépendante du SHA effectif, poste WAN autorisé équipé de Playwright/Chromium. Commande : `BASE_URL=https://www.albanandrieu.com HOMELAB_AUDIT_SHA="$(git rev-parse HEAD)" HOMELAB_AUDIT_EXPECT=service node scripts/audit-homelab-access.mjs`. Complément manuel indispensable sur `/truenas`, `/architecture`, `/fr/truenas`, `/fr/architecture` : comparer le DTO SERVICE et les compteurs par ref/révision avant puis après expiration naturelle du relais, sans arrêter de service ; `déclarés = confirmés + inconnus + déclarés hors service`, sources non additionnables, historique/HTTP conservés sans confirmer la santé. Le script audite les accès et le stockage, pas cette réconciliation temporelle. Attendu : absence de données OWNER, même synthèse dans les deux vues, fenêtre réelle documentée (900 s historique / 4500 s actuellement codé). Retour arrière : propriétaire redéploie le précédent SHA validé ; arrêter la recette sans modifier la cadence du relais ni les droits.
- [ ] **S3 — Cloud/TrueNAS, Gatus/Prometheus et sondes OWNER — DEPLOYED NOT_RUN / ACCEPTED NOT_RUN.** Accès requis : même SHA vérifié, vrai LAN et identité OWNER autorisée, accès lecture aux DTO des producteurs disponibles ; aucun secret dans les reçus. Commande : `BASE_URL=https://www.albanandrieu.com HOMELAB_AUDIT_SHA="$(git rev-parse HEAD)" HOMELAB_AUDIT_EXPECT=owner node scripts/audit-homelab-access.mjs`. Compléter manuellement l'audit par la comparaison ref/révision/horodatage, sources multiples et totaux avant/après expiration dans les deux vues FR/EN ; noter chaque source absente ou refusée comme inconnue/NOT_RUN, jamais DOWN ou saine. Attendu : observations réellement autorisées seulement, HTTP/historique distincts du verdict courant. Retour arrière : fermer la session de recette, propriétaire redéploie le précédent SHA validé si régression ; aucun changement de sonde, droit ou exposition WAN.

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
