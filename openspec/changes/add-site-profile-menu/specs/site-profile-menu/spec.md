## ADDED Requirements

### Requirement: Affichage de l'identité et de l'état de session

L'en-tête du site SHALL afficher, en haut à droite de chaque page FR/EN, un menu profil qui indique l'état de session (`chargement`, `anonyme`, `connecté`, `expirée`, `indisponible`) et, uniquement à l'état connecté, l'adresse e-mail renvoyée par `/api/auth/session`.

#### Scenario: Visiteur anonyme
- **WHEN** `/api/auth/session` répond `{"authenticated": false}`
- **THEN** le déclencheur affiche « Se connecter » / « Sign in » et aucune identité.

#### Scenario: Utilisateur connecté
- **WHEN** `/api/auth/session` répond `authenticated: true` avec une adresse e-mail
- **THEN** le déclencheur affiche l'initiale et le panneau affiche l'adresse complète, sans jeton ni claim brut.

#### Scenario: Session expirée ou service indisponible
- **WHEN** la route répond 401, 5xx, un JSON invalide ou dépasse 5 s
- **THEN** le menu affiche l'état `expirée` ou `indisponible` avec un lien de reconnexion, et n'affiche aucune identité mise en cache.

### Requirement: Connexion et déconnexion par les routes existantes

Le menu SHALL utiliser exclusivement `/api/auth/login?locale=<fr|en>` et `POST /api/auth/logout`. Il MUST NOT introduire de fournisseur d'identité, de stockage de jeton côté navigateur ni de redirection ouverte.

#### Scenario: Connexion
- **WHEN** un visiteur anonyme active « Se connecter »
- **THEN** le navigateur suit `/api/auth/login` avec la locale courante et revient sur `/account` ou `/fr/account`.

#### Scenario: Déconnexion
- **WHEN** un utilisateur connecté active « Se déconnecter » et que `POST /api/auth/logout` réussit
- **THEN** le menu passe à l'état anonyme puis suit l'URL de fin de session Keycloak renvoyée par le serveur.

#### Scenario: Déconnexion en échec
- **WHEN** `POST /api/auth/logout` échoue
- **THEN** le menu conserve l'état connecté et affiche une erreur annoncée, sans prétendre la session fermée.

### Requirement: Rôle effectif et droits débloqués

Le menu SHALL afficher le rôle effectif issu de `/api/homelab-access` — OWNER (`trusted: true` sans `mode`), SERVICE public (`mode: "public-readonly"`) ou public (refus, erreur) — et la liste de ce que ce rôle débloque. Le rôle MUST NOT être déduit de la session Keycloak.

#### Scenario: OWNER
- **WHEN** `/api/homelab-access` répond `{"trusted": true}`
- **THEN** le panneau indique « OWNER » et liste : diagnostics détaillés TrueNAS, sondes privées, vue opérations ; il précise que l'accès vient du réseau de confiance ou de Cloudflare Access.

#### Scenario: SERVICE public
- **WHEN** `/api/homelab-access` répond `mode: "public-readonly"`
- **THEN** le panneau indique « Lecture seule (SERVICE) » et liste : annuaire public des services et statuts agrégés, sans diagnostic OWNER.

#### Scenario: Connecté mais non OWNER
- **WHEN** la session Keycloak est active et `/api/homelab-access` ne renvoie pas OWNER
- **THEN** le panneau affiche l'identité, le rôle public ou SERVICE et un lien vers le compte et conserve le diagnostic existant dans TrueNAS, sans débloquer de vue OWNER.

#### Scenario: Réponse d'accès invalide
- **WHEN** `/api/homelab-access` répond un JSON invalide ou une erreur
- **THEN** le rôle affiché est « public » (fail closed).

### Requirement: Accessibilité clavier et lecteur d'écran

Le menu SHALL respecter WCAG 2.2 AA : déclencheur `<button>` avec `aria-expanded` et `aria-controls`, nom accessible incluant l'état (« Profil : connecté », « Profil : anonyme »), contraste ≥ 4,5:1 en thème clair et sombre, focus visible, cible ≥ 44×44 px.

#### Scenario: Navigation clavier
- **WHEN** l'utilisateur atteint le déclencheur par Tab et presse Entrée ou Espace
- **THEN** le panneau s'ouvre, Tab accède au premier élément interactif, Échap le ferme et rend le focus au déclencheur, et Tab ne reste jamais piégé.

#### Scenario: Lecteur d'écran
- **WHEN** l'état de session ou de rôle change après chargement
- **THEN** le changement est annoncé une seule fois par une région `role="status"` polie, sans annonce aux rafraîchissements identiques.

#### Scenario: Mouvement réduit
- **WHEN** `prefers-reduced-motion: reduce` est actif
- **THEN** l'ouverture du panneau n'utilise aucune animation.

### Requirement: Comportement mobile 320/390 px

À 320 et 390 px de large, le menu SHALL tenir dans l'en-tête sans défilement horizontal : déclencheur réduit à une icône avec nom accessible, panneau pleine largeur sous l'en-tête.

#### Scenario: Écran de 320 px
- **WHEN** la page est affichée à 320 px
- **THEN** aucun défilement horizontal n'apparaît, le déclencheur reste visible à côté du menu de navigation et le panneau tient dans la largeur disponible.

#### Scenario: Zoom 200 %
- **WHEN** le texte est agrandi à 200 %
- **THEN** l'adresse e-mail se replie sans chevauchement et tous les liens restent atteignables.

### Requirement: Confidentialité et rendu statique

Le HTML statique MUST NOT contenir d'état de session, d'identité ou de rôle ; ces informations SHALL être chargées côté client après hydratation, sans écriture dans `localStorage`/`sessionStorage`.

#### Scenario: Page statique
- **WHEN** une page `force-static` est générée
- **THEN** le HTML ne contient qu'un déclencheur neutre de taille fixe, sans e-mail ni rôle.
