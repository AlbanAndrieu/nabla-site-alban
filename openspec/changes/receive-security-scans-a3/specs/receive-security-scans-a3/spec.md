## ADDED Requirements

### Requirement: Preuves source et scan

Le site SHALL fournir des reçus d'analyse attribués, valides et dédupliqués.

#### Scenario: Scan incomplet
- **WHEN** le préflight ou import échoue
- **THEN** le reçu n'est pas marqué PASS et aucune correction n'est déduite.

### Requirement: Vue normalisée des preuves ZAP expurgées

La vue hors ligne SHALL accepter uniquement le contrat expurgé du profil
explicitement sélectionné, conserver la sévérité et les unités de comptage,
et ne jamais exposer de preuve HTTP ni déduire une réception de scan.

#### Scenario: Formats distincts

- **WHEN** les rapports expurgés Alban et Bababou sont normalisés
- **THEN** le profil et la base de comptage sont explicites, les IDs de règles et leurs comptes sont déterministes, et MEDIUM non collecté reste null sur Alban.

#### Scenario: Entrée non expurgée ou profil incorrect

- **WHEN** une entrée contient des champs inattendus, des preuves brutes, des identifiants invalides ou un format incompatible
- **THEN** la normalisation échoue sans imprimer l'entrée, les chemins privés ou une preuve de réussite.
