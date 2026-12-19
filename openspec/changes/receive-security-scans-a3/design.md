# Conception — Convergence des scanners et CTEM

## Contexte et décision

Corpus HTTP 38 cas intégré, scanners et rapports encore à recevoir au même périmètre.

Conserver CLI Compose, contrôle HTTP, native SARIF OASIS et DefectDojo ; ne pas créer un scanner concurrent, ni élargir le WAF.

## Réception et retour arrière

Réutiliser les scripts, contrats et gates natifs. Preuve au SHA exact, UTC, environnement, périmètre et résultat attendu/réel. Aucun apply, activation, changement de droits, rotation de secret, scan connecté ou dépense supplémentaire implicite. Ne pas clôturer sur le seul merge ; conserver NOT_RUN et blocages. Tout changement réel suit le runbook revu, l'autorisation opérateur et le rollback.
