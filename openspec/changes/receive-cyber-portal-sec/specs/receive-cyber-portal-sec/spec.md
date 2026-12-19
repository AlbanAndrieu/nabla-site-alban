## ADDED Requirements

### Requirement: Informations vérifiables

Le portail SHALL distinguer sources, fraîcheur et données absentes sans publier de preuves privées.

#### Scenario: Source ou lot expiré
- **WHEN** un flux ou indicateur n'est pas reçu
- **THEN** un statut explicite est affiché sans donnée fabriquée.
