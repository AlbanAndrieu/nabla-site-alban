# Authentification du site via FastAPI Sample

Statut au 14/12/2026 : **CODED** et **TESTED** (tests unitaires et porte L2 locaux) ;
**DEPLOYED** et **ACCEPTED** : `NOT_RUN` (aucune connexion réelle essayée, aucune variable posée sur Vercel).

## Contrat amont (FastAPI Sample, fastapi-users)

| Appel | Entrée | Réponse utilisée |
| --- | --- | --- |
| `POST /auth/jwt/login` | formulaire `username` (e-mail) + `password` | `access_token` JWT `bearer`, 1 h ; 400 si refus |
| `GET /users/me` | `Authorization: Bearer` | profil : seul `email` est conservé |

PostgreSQL est requis côté FastAPI (503 sinon). Le site ne propose **pas** l'inscription.

## Flux côté site

```text
navigateur → /api/auth/login | session | logout (Next.js, serveur)
           → FastAPI /auth/jwt/login | /users/me
```

- Cookie `__Host-site-session` : HttpOnly, Secure, SameSite=Lax, `Path=/`, 1 h, sans `Domain`.
  Le jeton n'apparaît ni dans le corps des réponses ni dans le JavaScript.
- `login` et `logout` refusent toute écriture dont l'`Origin` n'est pas l'hôte du site (403).
- Corps limité à 2 Ko, identifiants validés avant tout appel amont, délai amont 5 s,
  redirections amont non suivies, réponses `Cache-Control: no-store`.
- Page `/account` (EN) et `/fr/account` : non indexée, hors sitemap. La page `/login` existante
  est un piège à robots (honeypot) et reste inchangée.

## Activation

Poser `SITE_AUTH_API_URL` (https, sans identifiants ni requête ; `http://localhost` toléré en dev).
Sans elle, les trois routes répondent 404 et `/account` indique que la connexion n'est pas activée.

## Limites connues (arbitrage propriétaire)

- **Pas de révocation** : le JWT FastAPI est sans état ; la déconnexion efface le cookie, un jeton
  volé reste valable jusqu'à 1 h.
- **Pas de limitation de débit ni de MFA côté site** : le bourrage d'identifiants dépend de
  FastAPI/Cloudflare. Vérifié le 16/12 dans le code de FastAPI Sample (`master`, lecture seule,
  pas l'image déployée) : `nabla/app_factory.py` monte `/auth/jwt/login`, `/auth/register`,
  `/auth/forgot-password` et `/auth/verify` avec la seule dépendance `require_database`, et
  SlowAPI (`nabla/rate_limit.py`) ne protège que des routes décorées explicitement, limites par
  défaut désactivées. **Aucune limite applicative sur la connexion ni l'inscription** ;
  l'inscription reste ouverte. Une règle Cloudflare/WAF éventuelle n'est pas observée (`NOT_RUN`).
  Le jeton expire bien à 3600 s (`get_jwt_strategy`). À corriger côté FastAPI (limite par IP de
  confiance) ou WAF avant la recette de production.
- **Keycloak owner** (`/api/ui/session/keycloak/login`) est un autre flux : cookie propre à l'hôte
  FastAPI, réservé au réseau et aux sujets owner ; il ne donne aucune session au site.
- La connexion ne donne **aucun droit OWNER/SERVICE** : ces rôles restent décidés côté serveur
  par réseau et identité vérifiés ([modèle de confiance](homelab-diagnostics-and-access.md)).
