## ADDED Requirements

### Requirement: Preuves source et scan

Le site SHALL fournir des reçus d'analyse attribués, valides et dédupliqués.

#### Scenario: Scan incomplet
- **WHEN** le préflight ou import échoue
- **THEN** le reçu n'est pas marqué PASS et aucune correction n'est déduite.
