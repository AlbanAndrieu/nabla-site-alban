# Proposition — Menu profil en haut à droite du site

## Why

Le site possède un parcours de connexion Keycloak (`/api/auth/login`, `/api/auth/session`, `/api/auth/logout`, page `/account`) et une décision d'accès homelab distincte (`/api/homelab-access` : réseau de confiance ou Cloudflare Access). Aucun élément global n'indique qui est connecté, ni ce qu'un rôle débloque : sur `/truenas`, le visiteur ne savait pas comment s'identifier et l'OWNER ne voyait pas que son accès venait du réseau et non de sa session.

## What Changes

- Ajouter un menu profil dans l'en-tête global (`components/RouteHeader.tsx`), à droite, sur toutes les pages FR/EN.
- Afficher l'état de session (chargement, anonyme, connecté, expirée, indisponible), l'identité minimale connectée, le rôle effectif OWNER, SERVICE ou public et ce qu'il débloque.
- Proposer « Se connecter » / « Se déconnecter » en réutilisant les routes existantes, sans nouveau fournisseur d'identité.
- Garantir clavier, lecteur d'écran, WCAG 2.2 AA et le comportement mobile 320/390 px.

Cette proposition est une spécification seule : aucune implémentation, aucune modification des règles d'accès OWNER/SERVICE, des en-têtes de sécurité ou des cookies.

## Capabilities

### New Capabilities

- `site-profile-menu` : présentation de l'identité, de la session et du rôle effectif dans l'en-tête du site.

### Modified Capabilities

Aucune. Les décisions d'accès restent celles de `/api/homelab-access` et des routes `/api/auth/*`.

## Impact

`components/RouteHeader.tsx`, messages next-intl `header`/`account` FR/EN, nouveaux tests unitaires et Playwright ciblés. Le bandeau d'accès de `/truenas` (`HomelabPrivateServices`) sera remplacé par ce menu une fois reçu.
