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
