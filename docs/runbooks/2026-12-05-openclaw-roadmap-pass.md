# Runbook blocages — passe roadmap 2026-12-05

| item | classe | blocage | question ou commande de réception |
| --- | --- | --- | --- |
| S2/S3/S4/S9 | RUNTIME | Recette OWNER/LAN vs SERVICE/WAN exige navigateur poste autorisé et SHA déployé | Exécuter `npm run audit:homelab` depuis LAN/OWNER puis WAN/SERVICE sur le SHA de la PR |
| A3 (Nuclei/DefectDojo) | RUNTIME | Scan Nuclei réel et import DefectDojo non exécutables depuis devbox offline | Lancer la procédure workstation du runbook `docs/nuclei-security-scan.md` |
| SentryTaskbrokerConsumerMissing | RUNTIME | Alerte service infra confirmée >24h, hors périmètre dépôt Site | Reprise infra côté Compose/TrueNAS (analyse transmise au référent infra) |
