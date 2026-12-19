# Conception — Ergonomie, accessibilité et découvrabilité

## Contexte et décision

Recettes navigateur historiques présentes, réception déployée et association Business Hub non prouvées.

Conserver routes EN sans préfixe et FR /fr, 404 statique, pages Security et aucune exception WAF générale.

## Réception et retour arrière

Réutiliser les scripts, contrats et gates natifs. Preuve au SHA exact, UTC, environnement, périmètre et résultat attendu/réel. Aucun apply, activation, changement de droits, rotation de secret, scan connecté ou dépense supplémentaire implicite. Ne pas clôturer sur le seul merge ; conserver NOT_RUN et blocages. Tout changement réel suit le runbook revu, l'autorisation opérateur et le rollback.
