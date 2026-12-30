# OpenSpec — mode d'emploi du dépôt

Le CLI est épinglé à **2.4.2** dans `tooling/package-lock.json`. Node.js
22.20+ (Node 24 recommandé, conformément au toolchain Nabla). Les commandes
s'exécutent depuis la racine du checkout isolé, sans installation globale :

```bash
npm ci --prefix openspec/tooling --ignore-scripts --no-audit --no-fund
export OPENSPEC_TELEMETRY=0
./openspec/tooling/node_modules/.bin/openspec --version
./openspec/tooling/node_modules/.bin/openspec init --tools none --scope project --no-animation
./openspec/tooling/node_modules/.bin/openspec list
./openspec/tooling/node_modules/.bin/openspec validate --all --strict
```

`init` conserve le config existant ; aucune installation de skills globaux.
Les agents suivent `AGENTS.md` et les skills déjà revus. Ne pas exécuter
`archive` tant que les tâches et la preuve de réception du changement ne
sont pas terminées. Une spec dans `changes/` est une cible, non l'état
déployé. Les specs acceptées rejoignent `specs/` lors de l'archivage revu.

Les roadmaps restent les index des priorités, identifiants historiques,
responsabilités, blocages et reçus. Pour tous les lots migrés,
`changes/<id>/tasks.md` est le seul backlog détaillé ; conserver les IDs
TP/HP/W15/AISEC/A9 et les preuves historiques sans recréer de tâches.
Écrire les propositions, décisions et scénarios en français ; seuls les
mots clés syntaxiques OpenSpec restent en anglais. Le CLI valide la
structure, pas la sécurité ni la réalité du runtime.

Aucune modification de service, d'identité, de réseau, d'OS ou activation
issue de cette initialisation. Appliquer les gates locales et les PR Draft.

## Correspondance des chantiers restants — 19 décembre 2026

La [roadmap canonique](../docs/quality-roadmap.md) conserve l'ordre, les preuves historiques et les blocages. Les liens suivants sont le backlog détaillé, pas un nouveau plan de déploiement.

| Chantiers | Changement OpenSpec |
| --- | --- |
| A1/A8/PT-01 | [receive-quality-agent-parity-a1-a8](changes/receive-quality-agent-parity-a1-a8/tasks.md) |
| A3/H13 | [receive-security-scans-a3](changes/receive-security-scans-a3/tasks.md) |
| A4/A7 | [receive-finops-web-performance-a4-a7](changes/receive-finops-web-performance-a4-a7/tasks.md) |
| A2/S1–S9/H17/H05 | [receive-homelab-v2-a2](changes/receive-homelab-v2-a2/tasks.md) |
| SEC-08 / CB-04 (CyberBench, P1) | [add-security-atlas](changes/add-security-atlas/tasks.md) |
| SEC-09 (CTEM et gestion des risques) | [add-security-risk-management](changes/add-security-risk-management/tasks.md) |
| SEC-10 (méthodologies sécurité) | [add-security-methodology](changes/add-security-methodology/tasks.md) |
| SEC-01–07 | [receive-cyber-portal-sec](changes/receive-cyber-portal-sec/tasks.md) |
| A6/SEO-CHATGPT | [receive-ux-seo-a6](changes/receive-ux-seo-a6/tasks.md) |
| A9/H12 | [add-support-security-profiles](changes/add-support-security-profiles/tasks.md) |
| UX-01 | [add-site-search](changes/add-site-search/tasks.md) |
| UX-02 | [add-site-profile-menu](changes/add-site-profile-menu/tasks.md) |

Ordre A1 → A3 → A4/A7 → A2 → A8 → SEC → A9 → A6 ; A5 PAIEMENT reste parqué et non actif. Les anciennes preuves H17/S1–S9 demeurent dans homelab-roadmap.md. A1 #388 CLOSED ; réception parité complète encore ouverte. A4 mesuré et CLOSED (23/12), A7 reste ouvert ; pas d'archivage automatique.

## Règles pour les agents

Pour tout item migré concernant ce dépôt (index dans openspec/README.md), la roadmap
reste l'index de sélection et des preuves ; les tâches détaillées et leur
critère de sortie sont dans le changement OpenSpec lié. Lire sa proposition,
sa conception, sa spec et ses tâches avant tout code ; traiter la première
tâche non cochée compatible avec la priorité et les dépendances. Ne pas
réimplémenter une tâche déjà reçue. Utiliser l'état explicite CODE_READY de la roadmap ; si un prérequis privé, un reçu runtime ou une décision réservée manque, conserver NOT_RUN et passer au prochain lot exécutable sans demander d'action à l'opérateur. Aucun test simulé ne valide OWNER/LAN. Exécuter la validation OpenSpec locale
selon [le mode d'emploi](openspec/README.md), puis les gates natives ; si
le CLI ou un contrôle manque, noter NOT_RUN. Archiver uniquement après
réception revue et sans fusion automatique. Aucun skill externe ou apply
implicite. Les items différés et reçus ne deviennent pas des tâches actives par cette migration.

## DAST agentique — décision du 20/12/2026

DAST-07 : [tâches OpenSpec](changes/add-agentic-dast-dashboard/tasks.md). Préparation documentaire, runtime NOT_RUN. Extension H13/AISEC, PentAGI conditionné à H10/H04; ordre global inchangé. Ne pas rejouer les acquis ni dupliquer les tâches existantes. Strix prioritaire, ZAP/Nuclei conservés. Référence transverse : [portefeuille Compose](https://github.com/AlbanAndrieu/nabla-compose/blob/docs/agentic-dast-openspec/docs/roadmap-portfolio.md).
