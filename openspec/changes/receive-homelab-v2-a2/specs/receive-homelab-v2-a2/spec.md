## ADDED Requirements

### Requirement: Catalogue cohérent

Le consommateur SHALL utiliser la même révision et refuser les accès non autorisés.

#### Scenario: Révision ou identité incorrecte
- **WHEN** le reçu est périmé ou le client non autorisé
- **THEN** l'UI indique l'état inconnu ou refuse, sans fuite.
