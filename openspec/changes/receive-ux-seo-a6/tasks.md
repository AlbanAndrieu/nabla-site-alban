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
