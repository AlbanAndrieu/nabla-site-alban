# Tâches — Recherche du site et commandes en haut à droite

Aucune tâche n'est cochée sans preuve propre.

## 1. Index

- [x] 1.1 [CODE] Générer l'index statique FR/EN depuis `SITE_PAGES` (pages indexables, titres et descriptions localisés, sections déclarées), avec tests : pages techniques absentes, parité FR/EN, ancres existantes, aucune donnée homelab.
  Preuve : `unit-tests/siteSearch.test.ts`, 9 PASS ; index servi par `/api/site-search/<en|fr>`, statique au build.
- [x] 1.2 [CODE] Ajouter la fonction de recherche pure (casse, accents, tous les mots, classement) avec ses tests unitaires.
  Preuve : `unit-tests/siteSearchQuery.test.ts`, 9 PASS ; classement titre de page, puis section, puis description.

## 2. Interface

- [x] 2.1 [CODE] Regrouper dans `RouteHeader` flux RSS, accueil, langue FR/EN et thème existant, sans doublon ; adapter `routeHeaderI18n.test.ts` et les tests de thème.
  Preuve : `unit-tests/routeHeaderI18n.test.ts` ; Playwright `responsive`, `theme-toggle`, `accessibility-keyboard`.
- [x] 2.2 [CODE] Ajouter la loupe et la boîte de dialogue de recherche : `Ctrl+K`/`⌘K`, chargement à l'ouverture, états chargement, vide, aucun résultat et échec, messages FR/EN. Dépend de 1.1, 1.2 et 2.1. Preuve 30/12 : `SiteSearch.tsx`, 15 contrats recherche/en-tête PASS et typecheck PASS ; délai de 5 s, reprise, recherche locale et retour du focus. Réception navigateur NOT_RUN.
- [ ] 2.3 [CODE] Tests Playwright : clavier, retour du focus, axe-core en clair et sombre, 320/390 px, aucune requête contenant la saisie. Dépend de 2.2. Scénarios écrits dans `tests/site-search.spec.ts` le 30/12 ; exécution navigateur/Preview NOT_RUN dans la devbox, donc tâche non cochée.

## Recette

- [x] **Porte complète** — preuve locale `QG_PUBLISH_PROOF_OK` sur `b3be2cb13fcd53fe0b4156ef39fc96b9e42df5d2` le 30/12 ; ne vaut pas réception navigateur. accès requis : poste Node 24/npm 12. Commande : `npm run quality:agent:publish` sur le commit livré. Attendu : `QG_PUBLISH_PROOF_WRITTEN`. Retour arrière : annuler le commit de la tranche.
- [ ] **Site déployé** — accès requis : navigateur public. Sur `/` et `/fr`, ouvrir la recherche, saisir `securite`, suivre un résultat, puis changer langue et thème, au clavier et à 390 px. Attendu : lien dans la bonne langue, thème conservé, aucune requête contenant la saisie. Retour arrière : annuler la fusion.
