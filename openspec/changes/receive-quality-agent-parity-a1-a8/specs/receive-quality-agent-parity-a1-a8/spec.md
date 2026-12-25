## ADDED Requirements

### Requirement: Gates et parité

Le moteur SHALL conserver les gates et preuves au SHA exact sans dupliquer l'exécution.

#### Scenario: Reçu incomplet
- **WHEN** une gate, un SHA ou un test de parité manque
- **THEN** le wrapper actuel reste en service et la validation ne passe pas.

### Requirement: Routes Site et parité des politiques

L'adaptateur SHALL exposer les faits CODE_READY/RUNTIME_WAIT, gates et invariants Site au moteur commun ; conserver l'ordre global existant.

#### Scenario: Réconciliation documentaire face à un défaut de code
- **WHEN** une correction porte uniquement sur une doc publique autorisée, ou nécessite une modification React/test/CI
- **THEN** le moteur peut sélectionner DOC dans le premier cas et CODE dans le second, sans modifier la politique Site ni déployer ; un FORMAT seul reste CPU.

#### Scenario: Contrôle Preview ou parité manquant
- **WHEN** une preuve Preview, 404/noindex ou gate requise n'est pas démontrée au SHA candidat, ou que la parité Bababou manque
- **THEN** la réception correspondante reste NOT_RUN ou FAIL selon le fait, jamais PASS simulé ; aucun retrait du wrapper.
