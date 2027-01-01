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

- [x] Inventorier les gabarits App Router FR/EN et les variantes canoniques publiques ; isoler les frontières OWNER/portfolio, transaction, identité et support. Comptage HTML sans noms de fichiers.
- [ ] Compléter la réception manuelle des anciennes URL HTML, redirections et 404 statique, sans déduire leur disponibilité du comptage.
- [ ] Uniformiser le shell, menus, fil d'Ariane, thème clair/sombre/auto, états actifs et focus ; conserver les routes canoniques et les identités visuelles.
- [ ] Auditer/corriger cartes, titres, liens, tableaux, formulaires, filtres et graphes sur chaque page ; contraste texte 4,5:1, graphes 3:1, cible 44 px nominale.
- [x] Préparer un smoke Playwright/axe isolé et opt-in pour les variantes de shell public, avec cinq profils bornés (320/390/768/1024/1440 px).
- [ ] Exécuter ce smoke sur instance locale synthétique puis compléter les combinaisons restantes, zoom navigateur 200 %, clavier, impression, graphes et recette réelle par route/locale.
- [ ] Vérifier les budgets de performance, SEO, liens, protection des données et régressions ; conserver les contrôles Quality et sécurité natifs.
- [ ] Enregistrer les reçus au SHA exact par page, avec exceptions motivées et résultats attendus/observés ; ne clôturer que les pages réellement reçues. L3/Preview restent NOT_RUN sans preuve.


### Lot audit UX local — 01/01/2027

`node --import tsx scripts/ux-route-inventory.ts` inventorie les chemins sans ouvrir les contenus ; `npx playwright test -c playwright.ux.config.ts --list` énumère le smoke. La commande sans `--list` requiert une instance **locale de test isolée**, sans secrets ni services connectés, à 127.0.0.1 (port `UX_AUDIT_PORT`, défaut 3000). Aucune mise en route automatique, aucun changement de gate CI. Le test Chromium vérifie présence du main, HTTP/canonical, locale, thème effectif, reflow et règles axe A/AA. Cinq profils couvrent thèmes opposés au système et auto, texte 200 % sur 320 px et mouvement réduit ; ce n'est pas le produit cartésien, ni un zoom navigateur réel. Pas de traces/captures, pas de sortie DOM ; seules les règles axe sont rapportées. Les requêtes navigateur externes, redirections, écritures, API/fetch/XHR et navigation vers d'autres pages sont bloquées ; l'isolation réseau du serveur reste un prérequis, pas une garantie du navigateur. Les routes manuelles restent hors smoke, sans génération de paramètres.

Preuves locales du lot : 6 tests unitaires ciblés PASS, typecheck strict ciblé et Biome PASS, OpenSpec strict PASS ; 250 cas listés au total sur instantané des gabarits et catalogues (versions Playwright/axe épinglées au lock source). Aucune de ces exécutions ne vaut recette du site ; navigateur Next.js, Preview, production et L3 NOT_RUN.

### Correction de la recette Preview #475 — 01/01/2027

- [x] Diagnostiquer le seul échec Playwright du SHA `3afd44fb32a4be92a261f30246e06db9c67fccb0` ([run 53132443742](https://github.com/AlbanAndrieu/nabla-site-alban/actions/runs/53132443742)) : sur /architecture, sans fil d'Ariane, `header nav.last()` désignait le sélecteur de langue lui-même. Quality, Pre-commit, Vercel et ZAP avaient réussi.
- [x] Cibler les régions de navigation par noms accessibles FR/EN ; vérifier l'ordre vertical des zones distinctes, le fil d'Ariane conditionnel, le lien de langue canonique et le reflow à 768/390/320 px sur une route racine et une route imbriquée. Aucun changement de styles ou de gate.
- [ ] Recevoir la nouvelle suite Preview au SHA candidat exact (Quality, Playwright et ZAP). Ne pas assimiler la fixture locale à une recette de l'application Next.js ou à L3.

Preuve : Chromium 158, Playwright 1.64.0, rendu statique isolé du composant React et de ses CSS sources au SHA de départ, adaptateurs Next/intl locaux et Bootstrap 5.3.9. Ancien test reproduit à l'identique (110,390625 > 67,390625 px) ; test corrigé PASS pour les deux routes et les trois largeurs en clair et sombre (12 configurations). Contrat source responsive PASS ; application Next.js réelle, Preview et L3 non réexécutés localement.
