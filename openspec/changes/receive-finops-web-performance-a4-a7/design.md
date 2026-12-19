# Conception — FinOps et performance Next.js

## Contexte et décision

Routage statique/proxy supprimé ; mesures Vercel avant/après et web vitals encore non reçues.

Utiliser les données Usage et tests navigateur existants. Pas de polling ni cache OWNER partagé ; conserver fonctionnalités.

## Réception et retour arrière

Réutiliser les scripts, contrats et gates natifs. Preuve au SHA exact, UTC, environnement, périmètre et résultat attendu/réel. Aucun apply, activation, changement de droits, rotation de secret, scan connecté ou dépense supplémentaire implicite. Ne pas clôturer sur le seul merge ; conserver NOT_RUN et blocages. Tout changement réel suit le runbook revu, l'autorisation opérateur et le rollback.
