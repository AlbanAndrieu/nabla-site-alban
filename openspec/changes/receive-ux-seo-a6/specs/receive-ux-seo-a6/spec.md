## ADDED Requirements

### Requirement: Accessibilité et navigation

Les parcours SHALL rester accessibles et cohérents FR/EN sur mobile et desktop.

#### Scenario: Recette visuelle non reçue
- **WHEN** un parcours clavier, thème ou lien canonique échoue
- **THEN** la réception reste ouverte.


### Requirement: Contraste du thème et des bandeaux

Le site SHALL utiliser les couleurs sémantiques de la palette commune pour les surfaces neutres, les titres et les liens. Les textes, liens normaux et survolés SHALL atteindre au moins 4,5:1 sur les surfaces principale, secondaire et carte. Les bandeaux à gradient SHALL utiliser un texte contrasté en clair et sombre.

#### Scenario: Préférence système opposée au thème explicite
- **WHEN** la préférence système est sombre et le thème explicite clair, ou inversement
- **THEN** les accents, liens, textes secondaires et surfaces correspondent au thème choisi
- **AND** les cartes Sécurité et Atlas n'ont pas de texte clair sur un fond blanc imposé.

### Requirement: Navigation cohérente et accessible

Les menus principal et Sécurité SHALL partager le même style de lien, la même indication non exclusivement colorée de l'état courant et un focus clavier contrasté. Ils SHALL conserver les chemins canoniques FR/EN et une cible d'au moins 44 px au réglage de texte nominal.

#### Scenario: Navigation vers une page imbriquée
- **WHEN** la page Modèles cyber est ouverte en français ou en anglais
- **THEN** le menu principal marque Sécurité comme section et le menu secondaire marque uniquement Modèles cyber comme page courante
- **AND** le fil d'Ariane donne accès aux ancêtres Sécurité et Atlas dans l'ordre.

#### Scenario: Navigation sur écran étroit
- **WHEN** le visiteur utilise une largeur de 320 ou 390 px ou navigue au clavier
- **THEN** les menus restent accessibles sans débordement horizontal et le focus reste visible.

### Requirement: Cohérence des vues de données

Les filtres Atlas, Modèles cyber, CTID et Homelab SHALL réutiliser les contrôles sémantiques communs (cible nominale 44 px, focus de 3 px). Les tableaux de référence et matrices SHALL rester lisibles et défilables au clavier sans débordement de la page. Les libellés, les états sélectionnés et les preuves SHALL ne pas dépendre de la couleur seule.

#### Scenario: Filtrer et comparer sur mobile
- **WHEN** le visiteur utilise une largeur de 320 px ou un thème explicite différent de sa préférence système
- **THEN** les contrôles et les textes des cellules atteignent 4,5:1 et les contours et repères du radar atteignent 3:1
- **AND** les tableaux demeurent accessibles avec leurs en-têtes et un focus visible, sans inventer de score pour un axe non évalué.

### Requirement: Sévérité et santé opérationnelle distinctes

Les sévérités CTID et les niveaux illustratifs de risque SHALL utiliser des couples fond/texte sémantiques adaptés au thème. Le homelab SHALL conserver ses états de santé, la fenêtre planifiée étant distincte de l'inconnu et de la panne, et sélectionnable par compteur ou liste FR/EN.

#### Scenario: Fenêtre planifiée
- **WHEN** un service est présenté comme planifié hors fenêtre
- **THEN** le compteur, le filtre et le badge exposent cet état sans l'assimiler à une erreur
- **AND** les couleurs de texte et des éléments d'interaction sont résolues dans la palette de la surface (dont TrueNAS sombre), sans modification des règles de calcul, des sondes ou des droits.
