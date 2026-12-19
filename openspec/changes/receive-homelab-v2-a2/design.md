# Conception — Réception du catalogue Homelab V2

## Contexte et décision

Contrat V2 et protections codées ; réception jointure, icônes, ressources et refus/rollback inter-dépôts ouverte.

Site consomme V2 FastAPI et Compose, sans collecte LAN directe. Garder OWNER/SERVICE, révocation, cache et preuves réelles.

## Réception et retour arrière

Réutiliser les scripts, contrats et gates natifs. Preuve au SHA exact, UTC, environnement, périmètre et résultat attendu/réel. Aucun apply, activation, changement de droits, rotation de secret, scan connecté ou dépense supplémentaire implicite. Ne pas clôturer sur le seul merge ; conserver NOT_RUN et blocages. Tout changement réel suit le runbook revu, l'autorisation opérateur et le rollback.
