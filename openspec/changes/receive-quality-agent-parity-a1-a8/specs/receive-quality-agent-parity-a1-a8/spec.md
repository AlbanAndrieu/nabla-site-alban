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

### Requirement: CI sans secret Dependabot et preuve du smoke

Le workflow SHALL exécuter le smoke de production canonique au SHA déployé vérifié, même lorsque les secrets Actions ne sont pas disponibles pour Dependabot. Une exécution vide, un challenge WAF, un SHA différent ou une réponse non conforme SHALL bloquer la gate ; aucun secret privilégié ne doit être ajouté au contexte Dependabot pour contourner ce contrôle.

#### Scenario: PR Dependabot sans secret de bypass
- **WHEN** la PR est ouverte par Dependabot et le secret de bypass est absent
- **THEN** le smoke canonique s'exécute sans credential avec les mêmes contrôles et les preuves de SHA et de complétion sont obligatoires ; un WAF bloquant reste FAIL.

#### Scenario: Auto-merge sans autorisation ou changement manuel
- **WHEN** les credentials App manquent, la PR a changé de SHA, contient des fichiers hors des manifestes de dépendances ou un commit non signé par le bot
- **THEN** l'auto-merge reste NOT_ARMED sans création de token privilégié ni allègement des contrôles de Quality/Security.
