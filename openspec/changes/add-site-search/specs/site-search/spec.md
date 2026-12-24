## ADDED Requirements

### Requirement: Recherche accessible depuis toutes les pages

Le site SHALL proposer, en haut à droite de l'en-tête de chaque page FR/EN rendue par Next.js, un bouton qui ouvre la recherche. `Ctrl+K` et `⌘K` SHALL ouvrir la même recherche.

#### Scenario: Ouverture par le bouton
- **WHEN** le visiteur active la loupe
- **THEN** une boîte de dialogue s'ouvre et le focus va dans le champ de recherche.

#### Scenario: Ouverture au clavier
- **WHEN** le visiteur presse `Ctrl+K` ou `⌘K`
- **THEN** la même boîte s'ouvre, sans déclencher l'action du navigateur associée.

### Requirement: Résultats dans la langue courante

La recherche SHALL porter sur le titre, la description et les sections déclarées des pages publiques de la langue courante, sans tenir compte de la casse ni des accents. Tous les mots saisis MUST être présents dans un résultat.

#### Scenario: Accents ignorés
- **WHEN** le visiteur saisit `securite` sur une page française
- **THEN** la page « Sécurité » apparaît et son lien commence par `/fr`.

#### Scenario: Classement
- **WHEN** un mot figure dans le titre d'une page et dans la description d'une autre
- **THEN** la page dont le titre correspond est affichée en premier.

#### Scenario: Section
- **WHEN** la saisie correspond à une section déclarée
- **THEN** le résultat indique la page parente et mène à l'ancre de cette section.

#### Scenario: Aucun résultat
- **WHEN** aucune page ne correspond
- **THEN** un message localisé l'indique et propose un lien vers la page Contact.

### Requirement: Index public uniquement

L'index SHALL être généré au build à partir des pages indexables de `SITE_PAGES`. Il MUST NOT contenir de page non indexable, de service ou d'état homelab, d'hôte interne ni de donnée OWNER.

#### Scenario: Page technique exclue
- **WHEN** l'index est généré
- **THEN** les pages de paiement, de compte, de connexion et de test en sont absentes.

#### Scenario: Ancre supprimée
- **WHEN** une section déclarée vise une ancre qui n'existe plus
- **THEN** un test unitaire échoue avant la publication.

### Requirement: Confidentialité des requêtes

Le texte saisi MUST NOT être transmis à un serveur, à un outil de mesure d'audience ou à un modèle, ni écrit dans l'URL ou le stockage du navigateur.

#### Scenario: Saisie d'une requête
- **WHEN** le visiteur saisit et efface une recherche
- **THEN** aucune requête réseau ne contient ce texte et aucun stockage n'est modifié.

### Requirement: Chargement différé et panne

L'index SHALL être chargé à la première ouverture seulement. En cas d'échec, la recherche MUST l'indiquer sans bloquer la page.

#### Scenario: Page sans recherche
- **WHEN** une page est affichée sans ouvrir la recherche
- **THEN** l'index n'est pas téléchargé.

#### Scenario: Index indisponible
- **WHEN** le chargement échoue ou dépasse 5 s
- **THEN** un message localisé propose de réessayer, et n'affiche pas « aucun résultat ».

### Requirement: Accessibilité de la recherche

La recherche SHALL respecter WCAG 2.2 AA : champ étiqueté, cibles d'au moins 24×24 px, focus visible, contraste suffisant en clair et sombre, nombre de résultats annoncé par une région `status` polie.

#### Scenario: Parcours clavier
- **WHEN** le visiteur saisit un mot puis presse Tab
- **THEN** le focus atteint les résultats dans leur ordre, Entrée ouvre le lien, Échap ferme la boîte et rend le focus à l'élément d'origine.

#### Scenario: Écran de 320 px
- **WHEN** la recherche est ouverte à 320 px de large ou à 200 % de zoom
- **THEN** le champ et les résultats tiennent sans défilement horizontal.

#### Scenario: Mouvement réduit
- **WHEN** `prefers-reduced-motion: reduce` est actif
- **THEN** l'ouverture n'utilise aucune animation.
