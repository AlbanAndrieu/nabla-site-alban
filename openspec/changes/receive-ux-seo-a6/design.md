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
