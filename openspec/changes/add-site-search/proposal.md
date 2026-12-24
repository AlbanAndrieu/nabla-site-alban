# Proposition — Recherche du site et commandes en haut à droite

## Why

Le site compte plus de vingt pages publiques FR/EN et de longues pages Security, mais aucune recherche globale : le visiteur doit connaître la bonne rubrique. Les filtres existants (catalogue homelab, architecture, ressources IA, lexique) ne portent que sur leur page.

Les commandes globales sont dispersées : langue dans une liste déroulante de l'en-tête, accueil dans le fil d'Ariane, flux RSS en pied de page, thème injecté par `public/site-widgets.js`. Le site [watch.edebost.com](https://watch.edebost.com/), pris comme référence par le propriétaire (relevé du 24/12/2026), les regroupe en haut à droite : flux RSS, accueil, sélecteur FR/EN segmenté, bascule clair/sombre. Sa recherche est un champ placé dans la page ; ici elle rejoint le groupe de l'en-tête, à la demande du propriétaire.

## What Changes

- Ajouter une recherche globale, ouverte par une loupe en haut à droite, sur toutes les pages FR/EN.
- Chercher dans un index statique des pages publiques et de leurs sections, dans la langue courante, sans service externe.
- Regrouper dans l'en-tête, à droite : recherche, flux RSS, accueil, langue, thème.
- Garantir clavier, lecteur d'écran, WCAG 2.2 AA et 320/390 px.

Spécification seule : aucun code, aucune dépendance et aucun en-tête de sécurité modifiés par cette proposition.

## Capabilities

### New Capabilities

- `site-search` : recherche plein site, index public et confidentialité des requêtes.
- `site-header-controls` : groupe de commandes en haut à droite de l'en-tête.

### Modified Capabilities

Aucune.

## Impact

`components/RouteHeader.tsx` et son CSS, `lib/sitePageCatalog.ts` (source des pages indexées), messages next-intl FR/EN, `public/site-widgets.js` (emplacement du thème), tests unitaires et Playwright. Le menu profil ([add-site-profile-menu](../add-site-profile-menu/proposal.md)) occupera la dernière place du même groupe : les deux changements modifient `RouteHeader.tsx` et se livrent l'un après l'autre.
