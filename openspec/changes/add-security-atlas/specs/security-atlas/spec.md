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

### Requirement: Restauration hors ligne

Le dépôt SHALL contenir les exports JSON intégraux FR/EN des quatre Atlas
avec manifeste, origine, licence, tailles et empreintes d'intégrité.

#### Scenario: Source indisponible

- **WHEN** la source distante ne répond pas
- **THEN** les huit JSON peuvent être reconstruits sans réseau et le catalogue
  Security régénéré à partir de la version archivée.

### Requirement: Références de modèles cyber

Le catalogue SHALL distinguer modèles spécialisés connus de Forecast,
compléments sourcés par les éditeurs et modèles généralistes évalués.

#### Scenario: Score indisponible

- **WHEN** un modèle est absent du benchmark ou n'a pas de score comparable
- **THEN** l'interface indique l'absence de mesure sans inventer de score.

### Requirement: Comparaison documentée des modèles IA cyber

Le site SHALL fournir une sous-page FR/EN indexable pour les modèles cyber,
avec filtres licence, accès, spécialisation, matrice à quatre quadrants,
radar de preuves par domaine et référentiel de benchmarks sourcé.

#### Scenario: Filtrer les poids ouverts

- **WHEN** la personne sélectionne les poids téléchargeables ou la licence permissive
- **THEN** les contrôles, la matrice et la sélection du radar sont synchronisés ;
  les dérivés à conditions spécifiques ne sont pas déclarés open source.

#### Scenario: Compétence non documentée

- **WHEN** un domaine ne dispose pas de source explicite
- **THEN** aucun point n'est tracé et le domaine reste non documenté dans la liste.
  La matrice compte les domaines documentés et évalués, sans score inventé.
