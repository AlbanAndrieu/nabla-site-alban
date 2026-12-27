## ADDED Requirements

### Requirement: Catalogue statique sourcé

Le site SHALL fournir les concepts et outils Atlas en français et anglais
avec attribution CC BY 4.0, date de source et liens vers les fiches originales.

#### Scenario: Filtrer le catalogue

- **WHEN** la personne recherche un outil ou choisit une famille
- **THEN** les entrées correspondantes sont affichées avec leur source sans
  requête vers Atlas ni appel d'API Next.js.

#### Scenario: Actualisation invalide

- **WHEN** un export est absent, invalide ou incompatible avec l'autre langue
- **THEN** les instantanés précédents ne sont pas remplacés par un lot vide
  ou une langue isolée.

#### Scenario: Données externes

- **WHEN** une fiche Atlas apparaît dans le catalogue
- **THEN** elle reste distincte d'un outil déployé ou d'une preuve de sécurité
  du homelab et le texte distant est rendu comme texte, jamais comme HTML.
