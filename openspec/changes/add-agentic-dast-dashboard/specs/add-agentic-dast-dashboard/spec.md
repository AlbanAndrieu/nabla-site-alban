## ADDED Requirements

### Requirement: Dashboard CTEM privé

Le système SHALL respecter le contrat DAST-07 : Consommer uniquement la projection FastAPI autorisée; afficher couverture, résultats validés, coût, durée et fraîcheur; distinguer NOT_RUN, DENIED et résultats observés; aucune preuve sensible ni endpoint opérateur public.

#### Scenario: Préparation et réception contrôlées

- **WHEN** une exécution est demandée
- **THEN** les prérequis, le périmètre autorisé et les limites sont vérifiés avant activation
- **AND** les preuves sont conservées sans données sensibles

#### Scenario: Prérequis absent

- **WHEN** une autorisation ou une preuve d'isolation manque
- **THEN** l'exécution est refusée et le statut reste NOT_RUN ou DENIED sans résultat inventé.
