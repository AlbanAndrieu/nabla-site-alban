# Tâches — Recherche du site et commandes en haut à droite

Aucune tâche n'est cochée sans preuve propre.

## 1. Index

- [x] 1.1 [CODE] Générer l'index statique FR/EN depuis `SITE_PAGES` (pages indexables, titres et descriptions localisés, sections déclarées), avec tests : pages techniques absentes, parité FR/EN, ancres existantes, aucune donnée homelab.
  Preuve : `unit-tests/siteSearch.test.ts`, 9 PASS ; index servi par `/api/site-search/<en|fr>`, statique au build.
- [x] 1.2 [CODE] Ajouter la fonction de recherche pure (casse, accents, tous les mots, classement) avec ses tests unitaires.
  Preuve : `node --test unit-tests/siteSearchQuery.test.ts` (Node 24.22.3 natif, sans dépendance) : 9 tests, 9 PASS, 0 FAIL ; avant correction : `ERR_MODULE_NOT_FOUND`, exit 1.
  CODED/TESTED : normalisation NFD, tous les mots, titre > section > description (poids 3/2/1 par mot), ancres et parent, tri stable, index non muté.
  NOT_RUN : commande avec tsx, tests du générateur, lint, typecheck et porte complète (node_modules absent ; aucune installation). DEPLOYED/ACCEPTED NOT_RUN.

## 2. Interface

- [ ] 2.1 [CODE] Regrouper dans `RouteHeader` flux RSS, accueil, langue FR/EN et thème existant, sans doublon ; adapter `routeHeaderI18n.test.ts` et les tests de thème.
- [ ] 2.2 [CODE] Ajouter la loupe et la boîte de dialogue de recherche : `Ctrl+K`/`⌘K`, chargement à l'ouverture, états chargement, vide, aucun résultat et échec, messages FR/EN. Dépend de 1.1, 1.2 et 2.1.
- [ ] 2.3 [CODE] Tests Playwright : clavier, retour du focus, axe-core en clair et sombre, 320/390 px, aucune requête contenant la saisie. Dépend de 2.2.

## Recette

- [ ] **Porte complète** — NOT_RUN ; accès requis : poste Node 24/npm 12. Commande : `npm run quality:agent:publish` sur le commit livré. Attendu : `QG_PUBLISH_PROOF_WRITTEN`. Retour arrière : annuler le commit de la tranche.
- [ ] **Site déployé** — DEPLOYED/ACCEPTED NOT_RUN ; accès requis : navigateur public. Sur `/` et `/fr`, ouvrir la recherche, saisir `securite`, suivre un résultat, puis changer langue et thème, au clavier et à 390 px. Attendu : lien dans la bonne langue, thème conservé, aucune requête contenant la saisie. Retour arrière : annuler la fusion.

- [ ] **Outillage et régression index** — NOT_RUN ; accès requis : poste avec les dépendances du dépôt. Commande : `node --import tsx --test unit-tests/siteSearch.test.ts unit-tests/siteSearchQuery.test.ts && npm run typecheck && ./node_modules/.bin/eslint lib/siteSearchQuery.ts unit-tests/siteSearchQuery.test.ts`. Attendu : 18 tests PASS, typegen/typecheck et lint sans erreur. Retour arrière : annuler le commit de la tranche.
