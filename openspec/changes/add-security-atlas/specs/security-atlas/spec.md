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

### Requirement: Résultats CyberBench mesurés et vérifiables

Le site SHALL représenter séparément les résultats documentaires et les
agrégats synthétiques CyberBench mesurés sous `cyberbench-public/v1`, avec
matrice, radar des huit domaines et tableau FR/EN accessibles, provenance,
version, effectifs, unités, critères et valeurs manquantes.

#### Scenario: Aucun résultat mesuré

- **WHEN** aucune qualification comparable n'est disponible ou le lot est incomplet
- **THEN** la vue mesurée indique NOT_RUN ou le statut reçu, n'affiche aucun score inventé et conserve la vue documentaire.

#### Scenario: Résultats comparables disponibles

- **WHEN** des lots complets, synthétiques et revus ont les mêmes protocole/conditions comparables
- **THEN** les filtres pilotent la vue mesurée, le radar montre exactitude par domaine et effectifs, les seuils/axes de matrice sont explicités et les échecs de sécurité ne sont jamais masqués.

#### Scenario: Source indisponible ou projection invalide

- **WHEN** l'export public est absent, inconnu, partiel ou contient un champ hors allowlist
- **THEN** la mise à jour est refusée, le dernier JSON valide reste reconstructible sans réseau, la date et l'état restent visibles et aucune donnée privée n'est publiée.

#### Scenario: Index de recherche et accès FR/EN

- **WHEN** une nouvelle route publique indexable est ajoutée au catalogue SEO
- **THEN** son titre et sa description éditoriale existent dans l'index statique pour les deux langues, sans agréger de données opérationnelles.
