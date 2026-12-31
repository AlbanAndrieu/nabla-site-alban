# Tâches — Ergonomie, accessibilité et découvrabilité

## 1. Résidus A6/SEO-CHATGPT

- [ ] 1.1 Recetter navigateur FR/EN, WCAG 2.2 AA, clavier, thèmes, 320/390 px, canonical/hreflang/sitemap, parcours Security et YubiKey sur SHA déployé.
- [ ] 1.2 Vérifier profil structuré/canonique ChatGPT Search, Business Hub et DNS seulement si requis ; statistiques agrégées privées, pas d'exception WAF.

Les statuts et preuves historiques résident dans la roadmap liée. Ne cocher qu'après preuve de la tâche ; conserver les limites et NOT_RUN. Aucun changement de priorité.


## 2. Harmonisation visuelle et navigation (31/12/2026)

- [x] 2.1 Corriger les palettes automatique/explicite, les fonds des cartes Sécurité et les gradients ; couvrir les paires de contraste par des contrats numériques.
- [x] 2.2 Mutualiser les liens des menus principal et Sécurité, le conteneur et les chemins canoniques ; exposer le fil d'Ariane des ancêtres valides.
- [x] 2.3 Écrire les scénarios Playwright FR/EN : thème opposé au système, parcours Security/Atlas/Modèles/Méthodologies, contraste calculé et focus.
- [ ] 2.4 Exécuter les scénarios sur le site Next.js réel au SHA de la PR, sur 320/390 px et desktop ; vérifier notamment le rendu des graphiques, les pages restantes et les deux thèmes, puis recevoir le Preview.

Preuves du 31/12 : 20 contrats ciblés PASS sur un instantané source vérifié de master `97ddfd6c` et les modifications locales. Stylelint ciblé PASS. Fixture HTML/CSS locale Chromium avec Bootstrap 5.3.9 : 24 configurations FR/EN × 4 couples système/thème × 320/390/1280 px PASS ; minimum 5,54:1 sur les éléments mesurés (menus, cartes, bandeau). Fixture synthétique, pas une recette du rendu Next.js ; L3, Preview et production NOT_RUN.

## 3. Vues de données et états opérationnels (31/12/2026)

- [x] 3.1 Mutualiser les contrôles et tableaux Atlas/Modèles/CTID/Risques/Homelab ; corriger les paires de contraste, le focus et la lisibilité du radar et de la matrice.
- [x] 3.2 Harmoniser les états du Homelab, rendre la fenêtre de nuit sélectionnable FR/EN sans changer la logique des sondes ni l'accès OWNER.
- [x] 3.3 Corriger le formatage Biome de page-layouts.css ayant bloqué pre-commit et ajouter les contrats numériques et parcours Playwright.
- [ ] 3.4 Recetter les scénarios réels FR/EN sur le Preview au SHA de ce lot (clavier, graphiques et tables, 320/390 px et desktop, axe), CI complète et L3.

Preuves ciblées du lot 2 : 13 contrats source PASS (palettes, matrice 25 cellules, provenance des modèles, i18n et filtre Homelab). Chromium local, fixture HTML/CSS synthétique avec Bootstrap 5.3.9 : 24 configurations, 648 mesures de contraste, minimum 4,96:1, focus 3 px, contrôles 44 px et absence de débordement global. Ce n'est pas le rendu Next.js de la PR ; Preview/L3 NOT_RUN.

## Harmonisation UX/UI exhaustive (parité Alban ↔ Bababou)

- [ ] Inventorier toutes les routes et locales du site ; identifier les exceptions historiques et protégées (aucune modification de contenu privé).
- [ ] Uniformiser le shell, menus, fil d'Ariane, thème clair/sombre/auto, états actifs et focus ; conserver les routes canoniques et les identités visuelles.
- [ ] Auditer/corriger cartes, titres, liens, tableaux, formulaires, filtres et graphes sur chaque page ; contraste texte 4,5:1, graphes 3:1, cible 44 px nominale.
- [ ] Ajouter et exécuter des scénarios Playwright/axe par route et locale, 320/390/768/1024/1440 px, zoom 200 %, thèmes opposés au système, clavier, animation réduite et impression.
- [ ] Vérifier les budgets de performance, SEO, liens, protection des données et régressions ; conserver les contrôles Quality et sécurité natifs.
- [ ] Enregistrer les reçus au SHA exact par page, avec exceptions motivées et résultats attendus/observés ; ne clôturer que les pages réellement reçues. L3/Preview restent NOT_RUN sans preuve.
