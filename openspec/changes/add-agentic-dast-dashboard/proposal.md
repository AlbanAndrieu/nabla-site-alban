# Dashboard CTEM privé

## Why

Étendre CTEM par un DAST agentique sans dupliquer les capacités existantes.

## What Changes

Consommer uniquement la projection FastAPI autorisée; afficher couverture, résultats validés, coût, durée et fraîcheur; distinguer NOT_RUN, DENIED et résultats observés; aucune preuve sensible ni endpoint opérateur public.

Ordre global inchangé : H17 → H05 → H13 → H10 → H16 → H04 → H19 → H18. Préparation hors ligne possible; aucune activation sans autorisation et preuve d'isolation. ZAP/Nuclei restent les références. Cibles synthétiques explicitement autorisées uniquement. Aucun secret réel, accès aux données privées ou exposition WAN. Statuts CODED/TESTED/DEPLOYED/ACCEPTED distincts.

## Capabilities

### New Capabilities

- `add-agentic-dast-dashboard` : Dashboard CTEM privé.

### Modified Capabilities

Aucune dans ce lot documentaire.

## Impact

DAST-07. Dépendances coordonnées :
- [fastapi-sample / add-agentic-dast-orchestration](https://github.com/AlbanAndrieu/fastapi-sample/tree/docs/agentic-dast-openspec/openspec/changes/add-agentic-dast-orchestration)
- [nabla-compose / add-agentic-dast-infrastructure](https://github.com/AlbanAndrieu/nabla-compose/tree/docs/agentic-dast-openspec/openspec/changes/add-agentic-dast-infrastructure)
- [ansible-workstation / add-isolated-dast-worker](https://github.com/AlbanAndrieu/ansible-workstation/tree/docs/agentic-dast-openspec/openspec/changes/add-isolated-dast-worker)
- [nabla-site-alban / add-agentic-dast-dashboard](https://github.com/AlbanAndrieu/nabla-site-alban/tree/docs/agentic-dast-openspec/openspec/changes/add-agentic-dast-dashboard)
