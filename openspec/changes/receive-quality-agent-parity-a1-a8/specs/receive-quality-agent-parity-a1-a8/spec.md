## ADDED Requirements

### Requirement: Gates et parité

Le moteur SHALL conserver les gates et preuves au SHA exact sans dupliquer l'exécution.

#### Scenario: Reçu incomplet
- **WHEN** une gate, un SHA ou un test de parité manque
- **THEN** le wrapper actuel reste en service et la validation ne passe pas.
