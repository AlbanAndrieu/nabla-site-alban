## ADDED Requirements

### Requirement: Commandes globales regroupées à droite

L'en-tête SHALL regrouper en haut à droite, dans cet ordre : recherche, flux RSS, accueil, langue, thème. Chaque commande en icône MUST avoir un nom accessible localisé, et aucune MUST NOT apparaître deux fois dans l'en-tête.

#### Scenario: Page intérieure
- **WHEN** une page autre que l'accueil est affichée
- **THEN** les cinq commandes sont présentes et le fil d'Ariane ne garde que le lien vers la page parente.

#### Scenario: Page d'accueil
- **WHEN** l'accueil est affiché
- **THEN** le lien d'accueil porte `aria-current="page"`.

#### Scenario: Flux RSS
- **WHEN** le visiteur active l'icône RSS
- **THEN** le flux public existant `/feed.xml` s'ouvre.

### Requirement: Choix de la langue en un geste

Le sélecteur de langue SHALL présenter FR et EN côte à côte sous forme de liens vers la même page dans l'autre langue, avec l'anglais sans préfixe et le français sous `/fr`.

#### Scenario: Changement de langue
- **WHEN** le visiteur choisit FR sur `/security/ctem`
- **THEN** il arrive sur `/fr/security/ctem` et FR est signalé comme langue courante.

#### Scenario: Sélecteur désactivé
- **WHEN** `NEXT_PUBLIC_ENABLE_LOCALE_SWITCHER` vaut `false`
- **THEN** le choix de langue est absent et les autres commandes restent en place.

### Requirement: Thème conservé

Le choix du thème SHALL garder les modes clair, sombre et automatique, la clé `site-theme-preference` et l'application du thème avant le premier rendu.

#### Scenario: Préférence existante
- **WHEN** un visiteur avait déjà choisi le mode sombre
- **THEN** ce choix est conservé après la mise en place du nouvel en-tête, sans éclair clair au chargement.

### Requirement: Petits écrans

À 320 et 390 px de large, le groupe SHALL tenir sans défilement horizontal, avec des cibles d'au moins 24×24 px qui ne se chevauchent pas.

#### Scenario: Écran de 320 px
- **WHEN** une page est affichée à 320 px
- **THEN** la recherche et le thème restent visibles, et la navigation principale passe à la ligne.
