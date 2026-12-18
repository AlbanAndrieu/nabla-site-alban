# Authentification du site via Keycloak (OIDC + PKCE)

Statut au 17/12/2026 : **CODED** et **TESTED** (12 tests unitaires, typecheck, ESLint locaux) ;
**DEPLOYED** et **ACCEPTED** : `NOT_RUN` (aucun client Keycloak créé, aucune variable posée,
aucune connexion réelle essayée).

Remplace la connexion par mot de passe via FastAPI Sample (14/12) : le site ne reçoit
plus aucun mot de passe et n'appelle plus `/auth/jwt/login` ni `/users/me`.

## Flux côté site (code d'autorisation + PKCE S256, client public)

```text
/account  →  GET /api/auth/login      state, nonce, verifier → cookie de flux signé ; 302 vers Keycloak (challenge S256)
Keycloak  →  GET /api/auth/callback   state vérifié, code échangé côté serveur (verifier, sans secret client),
                                      ID token validé ; cookie de session signé ; 302 vers /account
/account  →  GET /api/auth/session    lit le cookie (aucun appel à Keycloak)
/account  →  POST /api/auth/logout    efface le cookie ; renvoie l'URL de fin de session Keycloak
```

- Cookies `__Host-site-session` (1 h) et `__Host-site-oidc` (flux, 10 min, usage unique) : HttpOnly,
  Secure, SameSite=Lax (retour inter-sites de Keycloak), `Path=/`, sans `Domain`. Signés HMAC-SHA256
  avec `SITE_SESSION_SECRET` ; un champ `typ` empêche d'échanger session et flux.
- Aucun jeton Keycloak n'est conservé : seuls `sub` et `email` sont gardés dans la session.
- ID token : `iss`, `aud` (+ `azp` si plusieurs), `exp`, `nonce`, `sub`, e-mail et
  **`email_verified: true`** exigés. Points d'accès fixes de Keycloak
  (`/protocol/openid-connect/auth|token|logout`), pas de découverte dynamique.
- `login` redirige, `callback` ne reprend jamais la valeur du paramètre `error` : la page reçoit
  `?auth_error=failed|denied|unavailable|email_not_verified`, retiré de l'URL après lecture.
- `logout` refuse toute écriture dont l'`Origin` n'est pas l'hôte du site (403). Délai amont 5 s,
  redirections amont non suivies, réponses `Cache-Control: no-store`.
- Page `/account` (EN) et `/fr/account` : non indexée, hors sitemap. La page `/login` existante
  est un piège à robots (honeypot) et reste inchangée.

## Activation (propriétaire)

Sans les quatre variables, les routes répondent 404 et `/account` indique que la connexion n'est pas activée.

| Variable | Valeur |
| --- | --- |
| `SITE_OIDC_ISSUER` | `https://<hôte Keycloak>/realms/<realm>` (https, sans identifiants ni requête) |
| `SITE_OIDC_CLIENT_ID` | identifiant du client Keycloak |
| `SITE_OIDC_REDIRECT_URI` | `https://<hôte du site>/api/auth/callback`, exacte |
| `SITE_SESSION_SECRET` | secret aléatoire de 32 caractères minimum (ex. `openssl rand -base64 48`) |

Client Keycloak à créer : **Client authentication = Off** (public), **Standard flow** seul,
**PKCE Code Challenge Method = S256**, *Valid redirect URIs* = l'URL de retour exacte,
*Valid post logout redirect URIs* = `https://<hôte du site>/account` et `/fr/account`.
`SITE_AUTH_API_URL` n'est plus lue : elle peut être retirée de Vercel.

## Limites connues (arbitrage propriétaire)

- **Joignabilité** : le serveur du site (Vercel) appelle le point `/token` de Keycloak et le navigateur
  atteint la page de connexion ; l'émetteur doit donc être joignable depuis Internet. Une exposition
  nouvelle du Keycloak du homelab est une décision propriétaire (non observée ici, `NOT_RUN`).
- **Pas de révocation côté site** : la session est un cookie signé sans état ; un cookie volé reste
  valable jusqu'à 1 h. La déconnexion termine aussi la session SSO Keycloak.
- **Signature de l'ID token non vérifiée** : il vient en direct du point `/token` via TLS
  (OIDC Core 3.1.3.7 §6). À remplacer par une vérification JWKS si un jeton transite par le navigateur.
- **MFA, blocage par force brute, politique de mots de passe** : portés par Keycloak, non observés.
- **FastAPI Sample est hors de ce flux** mais ses routes `/auth/register`, `/auth/jwt/login`,
  `/auth/forgot-password` et `/auth/verify` restent exposées sans limite de débit
  (vérifié le 16/12 dans `master`, lecture seule, pas l'image déployée). Décision FastAPI en attente.
- **Keycloak owner** (`/api/ui/session/keycloak/login`) est un autre flux, propre à l'hôte FastAPI :
  il ne donne aucune session au site.
- La connexion ne donne **aucun droit OWNER/SERVICE** : ces rôles restent décidés côté serveur
  par réseau et identité vérifiés ([modèle de confiance](homelab-diagnostics-and-access.md)).
