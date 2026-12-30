## ADDED Requirements

### Requirement: Guide méthodologique de cybersécurité

Le portail sécurité SHALL exposer un guide FR/EN statique de référentiels
et démarches complémentaires, avec finalité, application et preuve attendue.

#### Scenario: Consulter les référentiels

- **WHEN** la page est ouverte dans une langue prise en charge
- **THEN** les six fonctions NIST CSF, les 19 méthodes et la trajectoire illustrative en trois phases sont disponibles
- **AND** les références publiques et limites d'interprétation sont explicites
- **AND** aucune information privée ni état mesuré ou certifié n'est présenté

### Requirement: Découvrabilité et liens publics

Le guide SHALL être atteignable par la navigation Sécurité, le sitemap
canonique et la recherche publique, avec des ancres stables pour les méthodes.

#### Scenario: Trouver une méthode dans la recherche

- **WHEN** un internaute recherche une méthode en anglais ou en français
- **THEN** la projection publique contient un titre, une description et une ancre correspondant au contenu rendu
- **AND** les liens internes vers CTEM, Risques, DSOMM et IA respectent la langue
- **AND** la consultation ne déclenche aucun appel Notion, scan ou accès privé
