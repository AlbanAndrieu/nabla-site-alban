# Conception — Convergence des scanners et CTEM

## Contexte et décision

Corpus HTTP 38 cas intégré, scanners et rapports encore à recevoir au même périmètre.

Conserver CLI Compose, contrôle HTTP, native SARIF OASIS et DefectDojo ; ne pas créer un scanner concurrent, ni élargir le WAF.

## Vue ZAP normalisée hors ligne

`node scripts/security/normalize-zap-safe-report.mjs alban report_json.json`
ou `node scripts/security/normalize-zap-safe-report.mjs bababou report.sarif`.

Le profil explicite sélectionne le contrat expurgé existant ; aucun rapport
brut n'est accepté. La sortie JSON v1 ne contient que le profil, la base de
comptage, les compteurs, les IDs numériques, les sévérités et leurs nombres.
Alban compte les règles HIGH par enregistrement de site ; MEDIUM est non
collecté (`null`). Bababou compte les résultats HIGH et MEDIUM, y compris les
répétitions. Les populations ne sont pas comparables entre profils : aucun
delta inter-sites, statut PASS de scan ou preuve de remédiation n'en découle.

Les artefacts producteurs, ZIP TrueNAS JSON, SARIF privé, règles WAF, gates,
rétentions et contrat DefectDojo demeurent inchangés. La vue ne remplace ni
SARIF OASIS ni les reçus de scan. Le consommateur privé reste à recevoir.

## Réception et retour arrière

Réutiliser les scripts, contrats et gates natifs. Preuve au SHA exact, UTC, environnement, périmètre et résultat attendu/réel. Aucun apply, activation, changement de droits, rotation de secret, scan connecté ou dépense supplémentaire implicite. Ne pas clôturer sur le seul merge ; conserver NOT_RUN et blocages. Tout changement réel suit le runbook revu, l'autorisation opérateur et le rollback.
