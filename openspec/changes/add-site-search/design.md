# Conception — Recherche du site

## Décisions

1. **Index statique, recherche dans le navigateur.** Une route `force-static` par langue produit un JSON au build ; le navigateur filtre localement. Vingt à trente pages ne justifient ni moteur hébergé, ni nouvelle dépendance, ni fonction Vercel par requête. Limite : au-delà d'environ 100 Ko compressés par langue, réévaluer un index fragmenté.
2. **Une seule source de pages.** L'index part de `SITE_PAGES` (`lib/sitePageCatalog.ts`), entrées avec `seo` seulement : une page non indexable (paiement, compte, test) n'y entre pas. Titres et descriptions viennent des messages déjà localisés ; aucune copie.
3. **Sections déclarées.** Les sections ajoutées pointent vers des ancres stables existantes (`TopAnchor`, `AnchoredHeading`, `securityResources`). Un test échoue si une ancre n'existe plus.
4. **Aucune donnée homelab dynamique.** Services, états, hôtes et liens OWNER restent hors de l'index ; leur recherche reste celle du catalogue (`matchesCatalogServiceSearch`).
5. **Chargement à l'ouverture.** L'index n'est demandé qu'à la première ouverture ; les pages visitées sans recherche ne paient rien.
6. **Correspondance simple.** Casse et accents ignorés (`normalize("NFD")`), tous les mots requis, ordre : titre, puis section, puis description. Pas de tolérance aux fautes dans cette version.
7. **Composant natif.** `<dialog>` avec `showModal()` : focus contenu, Échap et retour du focus fournis par le navigateur. Résultats en liste de liens, pas de rôle `combobox`.
8. **Raccourci `Ctrl+K` / `⌘K` seulement.** La touche `/` seule imposerait un réglage de désactivation (WCAG 2.1.4).
9. **Commandes déplacées, pas dupliquées.** L'accueil quitte le fil d'Ariane, la langue devient deux liens FR/EN, le bouton de thème existant est monté dans l'en-tête en gardant la clé `site-theme-preference` et ses trois modes. Le flux RSS reste aussi en pied de page.

## Risques

- **Place à 320 px :** la loupe et le thème restent visibles ; la navigation principale passe à la ligne, sans défilement horizontal.
- **Pages HTML historiques** (`public/*.html`) : elles gardent le thème injecté par `site-widgets.js` et n'ont pas la recherche.
- **404 statique protégé** (`public/404.html`) : inchangé.

## Alternatives écartées

Pagefind et moteurs hébergés (dépendance ou requêtes transmises à un tiers) ; recherche par le chatbot de support (coût par requête, réponse non déterministe).
