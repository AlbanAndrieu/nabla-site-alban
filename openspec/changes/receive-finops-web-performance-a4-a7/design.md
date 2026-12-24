# Conception — FinOps et performance Next.js

## Contexte et décision

Routage statique/proxy supprimé ; mesures Vercel agrégées avant/après reçues par #440 (A4 CLOSED) ; mesures par route et web vitals restent ouvertes (A7).

Utiliser les données Usage et tests navigateur existants. Pas de polling ni cache OWNER partagé ; conserver fonctionnalités.

## Réception et retour arrière

Réutiliser les scripts, contrats et gates natifs. Preuve au SHA exact, UTC, environnement, périmètre et résultat attendu/réel. Aucun apply, activation, changement de droits, rotation de secret, scan connecté ou dépense supplémentaire implicite. Ne pas clôturer sur le seul merge ; conserver NOT_RUN et blocages. Tout changement réel suit le runbook revu, l'autorisation opérateur et le rollback.
