# Conception — Ergonomie, accessibilité et découvrabilité

## Contexte et décision

Recettes navigateur historiques présentes, réception déployée et association Business Hub non prouvées.

Conserver routes EN sans préfixe et FR /fr, 404 statique, pages Security et aucune exception WAF générale.

## Harmonisation du 31/12/2026

- Une palette sémantique commune via `theme.css` et les alias `--ui-*` ; le choix explicite prime sur la préférence système. Le texte et les liens gardent au moins 4,5:1 sur les trois surfaces neutres. Les bandeaux bleu/violet constituent une paire indépendante du thème ; les textes y restent blancs.
- Un seul contrat de style pour les liens du menu principal et du menu Sécurité (44 px, état courant souligné et bord accentué, focus de 3 px). Conserver le regroupement recherche/RSS/accueil/langues/thème, les 5 + 12 destinations et les labels FR/EN.
- Le fil d'Ariane expose uniquement les ancêtres présents dans le catalogue ou le parent dédié aux politiques, dans l'ordre (Sécurité › Atlas sur Modèles cyber). Les deux menus utilisent les chemins canoniques, sans préchargement. Les liens ne dépendent pas de requêtes externes.
- Cartes de ressources et bandeaux Sécurité/Atlas harmonisés avec CISO, CTEM, Risques et Méthodologies ; sections et menus utilisent les marges du conteneur partagé. La palette spécifique TrueNAS et les couleurs sémantiques de risque restent intactes.

## Réception et retour arrière

Réutiliser les scripts, contrats et gates natifs. Preuve au SHA exact, UTC, environnement, périmètre et résultat attendu/réel. Aucun apply, activation, changement de droits, rotation de secret, scan connecté ou dépense supplémentaire implicite. Ne pas clôturer sur le seul merge ; conserver NOT_RUN et blocages. Tout changement réel suit le runbook revu, l'autorisation opérateur et le rollback.

## Lot 2 — Vues de données et états opérationnels

- `DataView.module.css` mutualise les champs, sélecteurs, boutons de filtre, conteneurs de tableaux défilables et tables de référence. Le focus est un contour opaque de 3 px, les contrôles font 44 px et l'état sélectionné reste souligné.
- Les paires sémantiques haut/planifié complètent les paires existantes information/succès/avertissement/danger ; le mode natif des formulaires suit le thème effectif. TrueNAS garde sa palette sombre. Les textes des signaux et liens d'accès se résolvent dans la surface, sans modifier la réconciliation. L'état en attente demeure visible sans clignotement.
- CTID, radar des modèles et matrice des risques partagent ces règles. Le radar conserve la distinction déclaré/évalué, ses axes sans preuve et sa liste textuelle ; la matrice conserve ses 25 scores et son échelle illustrative. Les tables se défilent localement et le premier en-tête de ligne de la matrice reste visible.
- Le filtre Homelab ajoute la fenêtre de nuit, déjà présentée dans les compteurs. Aucune nouvelle dépendance du site, requête réseau ni modification des données. Rejouer la recette sur le Preview au SHA exact avant de recevoir A6.

## Convergence de toutes les pages publiques — Alban et Bababou

Inventorier les pages canoniques, les locales disponibles, les pages imbriquées et les exceptions (accueil/404 historiques, redirections, impression, surfaces protégées). Utiliser un registre par route et locale avec état, anomalies, action et preuve au SHA exact, sans recopier de contenu éditorial ou privé. Traiter d'abord le shell (navigation, thème, focus, accessibilité), puis les composants récurrents (cartes, tableaux, filtres, formulaires, graphes), enfin les exceptions. Réutiliser les tokens existants, conserver les identités visuelles propres et éviter une nouvelle dépendance. Préserver SEO/canonical/hreflang, CLS, chargement différé, contrats de confidentialité et autorisation. Vérifier les thèmes explicites opposés au système, zoom 200 %, largeurs 320/390/768/1024/1440, Playwright et axe, clavier, contraste mesuré, régression de performance. Ne jamais collecter d'identité ou pièces privées dans les captures ou reçus. Réception indépendante par site et par page, sans déduire une preuve de l'autre dépôt.


## Inventaire et smoke opt-in (01/01/2027)

Mutualiser `scripts/lib/uxRouteInventory.ts` et `scripts/lib/uxSmokePlan.ts` entre les deux sites ; conserver un adaptateur local fondé sur le catalogue canonique, les politiques et les locales natives. Un gabarit inconnu ou une frontière d'accès reste manuel ; aucun candidat issu d'un fichier HTML historique. Cinq profils déterministes par variante publique, hors suite CI native : un seul worker Chromium, contextes sans session, origine loopback et aucune redirection, capture ni trace. Le smoke vérifie les invariants du shell isolé, sans prétendre recevoir les contenus, l'impression, le clavier, les graphiques interactifs, la performance ou les services connectés. L'inventaire reste NOT_RUN, même lorsque la génération du plan réussit ; consigner les constats réels séparément, sur SHA et environnement exacts.
