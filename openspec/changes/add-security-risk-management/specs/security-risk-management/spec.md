## ADDED Requirements

### Requirement: CTEM et familles d'outils

Le guide CTEM SHALL conserver le cycle de cinq phases et différencier familles
d'outils, gestion des vulnérabilités, preuves et traitement du risque.

#### Scenario: Consulter CTEM en FR ou EN

- **WHEN** la page CTEM est ouverte dans une langue prise en charge
- **THEN** les six familles, la comparaison VM/CTEM, un exemple fictif et un lien vers la gestion des risques sont disponibles
- **AND** aucun scan ou rapport privé n'est déclenché ou exposé

### Requirement: Guide de gestion des risques public

Le portail sécurité SHALL proposer un guide statique localisé, décrivant
le vocabulaire et les traitements, avec une matrice illustrative.

#### Scenario: Lire une matrice et un exemple de traitement

- **WHEN** le guide est consulté
- **THEN** les 25 cellules présentent un score et un libellé indépendamment de la couleur
- **AND** le caractère fictif, les seuils non normatifs et la nécessité de preuves sont explicités
- **AND** CVSS, EPSS et KEV sont différenciés du risque métier

#### Scenario: Découvrir le guide et changer de langue

- **WHEN** le public navigue depuis Sécurité ou CTEM, ou utilise la recherche ou le sitemap
- **THEN** le guide est accessible via les chemins canoniques anglais et français
- **AND** la navigation indique la page active et les alternatives de langue sont réciproques
