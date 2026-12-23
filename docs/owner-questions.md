# Questions au propriétaire

Les passes planifiées ne posent aucune question et ne s'arrêtent jamais sur une décision
(règles : `.agents/skills/nabla-roadmap-loop/SKILL.md`). Seules les décisions de la liste
« owner » du skill arrivent ici. Une entrée par ID ; la passe applique le défaut en attendant.

## Ouvertes

| ID | Question | Défaut appliqué en attendant | Débloque |
| --- | --- | --- | --- |
| AUTH | Exposer l'émetteur Keycloak pour que Vercel le joigne (nouvelle exposition WAN, par exemple tunnel Cloudflare limité à `/realms/<realm>`) ? | Rien n'est exposé ; la connexion du site reste inactive en production. | Variables `SITE_OIDC_*` dans Vercel, recette connexion FR/EN, retrait de `SITE_AUTH_API_URL`. |

## Contestées, sans décision du propriétaire (23/12/2026)

| ID | Ancien statut | Pourquoi ce n'est pas une décision | Nouveau statut |
| --- | --- | --- | --- |
| A3 | `OWNER_WAIT` : indices OpenGrep bloqués par `legacy-guard` | `legacy-guard` gèle le reprovisionnement des devbox legacy pendant la migration factory de Compose : c'est une décision déjà prise, pas une question. Les indices partent avec la bascule factory. | `RUNTIME_WAIT` |
| A4 | export Usage Vercel « à fournir » | Le CLI Vercel de la Workstation est connecté : `vercel billing usage --group-by project --json` donne la conso sans toi (mesurée le 23/12). | Livré par la passe |
| A7 | `wireframe.css` et `page-layouts.css` « à arbitrer, revue visuelle » | Monter de version est la règle (Bootstrap 4 retiré, 5.3.9) ; les règles `body.site-content-page` servent encore à 10 pages héritées, rien à trancher. | Livré par la passe |
| A1 | `OWNER_WAIT` : parité Bababou avant retrait des contrôles redondants | Retirer un contrôle affaiblirait une porte, ce qui est interdit : le défaut est de tout conserver. Il ne reste qu'une réception Workstation. | `RUNTIME_WAIT` |
| AUTH (hors exposition) | `OWNER_WAIT` global | Client Keycloak et variables se provisionnent par script (Vaultwarden via `bw-session`, CLI Vercel) ; la limite de débit `/auth/*` est du code FastAPI Sample. | Livrable par une passe une fois l'exposition décidée ; la limite de débit l'est dès maintenant côté FastAPI Sample. |
| A5 | `PARKED` (Stripe) | Décision déjà prise : paiement désactivé. Rien à trancher tant que tu ne la changes pas. | `PARKED` inchangé |
| A9 V3 | « hors périmètre OWNER autorisé » | Défaut sûr : les passes ne touchent pas aux routes OWNER. | Sans objet |
| Ordre des rangs | « validé par le propriétaire le 13/12 » | Déjà décidé ; le triage l'applique. | Sans objet |

Restent toujours au propriétaire, sans entrée ici : fusion des PR, PIN et clé matérielle,
rotation de secret.
