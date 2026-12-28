# Tâches — Recherche du site et commandes en haut à droite

Aucune tâche n'est cochée sans preuve propre.

## 1. Index

- [x] 1.1 [CODE] Générer l'index statique FR/EN depuis `SITE_PAGES` (pages indexables, titres et descriptions localisés, sections déclarées), avec tests : pages techniques absentes, parité FR/EN, ancres existantes, aucune donnée homelab.
  Preuve : `unit-tests/siteSearch.test.ts`, 9 PASS ; index servi par `/api/site-search/<en|fr>`, statique au build.
- [x] 1.2 [CODE] Ajouter la fonction de recherche pure (casse, accents, tous les mots, classement) avec ses tests unitaires.
  Preuve : `unit-tests/siteSearchQuery.test.ts`, 9 PASS ; classement titre de page, puis section, puis description.

## 2. Interface

- [ ] 2.1 [CODE] Regrouper dans `RouteHeader` flux RSS, accueil, langue FR/EN et thème existant, sans doublon ; adapter `routeHeaderI18n.test.ts` et les tests de thème.
  Tranche livrée : RSS puis accueil unique regroupés à droite avec le sélecteur existant ; fil d’Ariane limité au parent, accueil actif sur la racine FR/EN.
  Preuve : `node --import tsx --test unit-tests/routeHeaderI18n.test.ts unit-tests/themeBootstrap.test.ts` : rouge 1 FAIL avant correction, puis 4 PASS / 0 FAIL ; ESLint ciblé et Stylelint du CSS modifié PASS.
  Reste 2.1 ouvert : liens segmentés FR/EN, montage/localisation du thème dans le groupe et adaptation de ses tests ; thème historique et clé de préférence inchangés.
  CODED (tranche) / TESTED (contrats ciblés) ; Playwright, typecheck, porte complète, DEPLOYED/ACCEPTED NOT_RUN.

- [ ] 2.2 [CODE] Ajouter la loupe et la boîte de dialogue de recherche : `Ctrl+K`/`⌘K`, chargement à l'ouverture, états chargement, vide, aucun résultat et échec, messages FR/EN. Dépend de 1.1, 1.2 et 2.1.
- [ ] 2.3 [CODE] Tests Playwright : clavier, retour du focus, axe-core en clair et sombre, 320/390 px, aucune requête contenant la saisie. Dépend de 2.2.

## Recette

- [ ] **Porte complète** — accès requis : poste Node 24/npm 12. Commande : `npm run quality:agent:publish` sur le commit livré. Attendu : `QG_PUBLISH_PROOF_WRITTEN`. Retour arrière : annuler le commit de la tranche.
- [ ] **Site déployé** — accès requis : navigateur public. Sur `/` et `/fr`, ouvrir la recherche, saisir `securite`, suivre un résultat, puis changer langue et thème, au clavier et à 390 px. Attendu : lien dans la bonne langue, thème conservé, aucune requête contenant la saisie. Retour arrière : annuler la fusion.

- [ ] **En-tête de la tranche 2.1 — NOT_RUN** — accès requis : poste avec dépendances du dépôt et navigateurs Playwright. Commandes : `npm run typecheck` puis `npm run test -- tests/responsive.spec.ts tests/theme-toggle.spec.ts --project=chromium --workers=1` (scripts présents dans `package.json`). Attendu : aucun échec TypeScript, RSS et accueil uniques, navigation sous les commandes, absence de débordement à 320/390 px, thème conservé. Retour arrière : annuler le commit de la tranche.
