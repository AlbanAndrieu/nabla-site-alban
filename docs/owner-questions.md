# Questions au propriétaire

Les passes planifiées et distantes ne demandent aucune action au propriétaire et ne s'arrêtent pas sur une décision
(règles : `.agents/skills/nabla-roadmap-loop/SKILL.md`). Les reçus impossibles restent NOT_RUN, sans demande de commande ni de validation. Seules les décisions de la liste
« owner » du skill arrivent ici. Une entrée par ID ; la passe applique le défaut en attendant.

## Ouvertes

| ID | Question | Défaut appliqué en attendant | Débloque |
| --- | --- | --- | --- |
| — | Aucune question ouverte. | | |

## Contestées, sans décision du propriétaire (23/12/2026)

| ID | Ancien statut | Pourquoi ce n'est pas une décision | Nouveau statut |
| --- | --- | --- | --- |
| A3 | `OWNER_WAIT` : indices OpenGrep bloqués par `legacy-guard` | `legacy-guard` gèle le reprovisionnement des devbox legacy pendant la migration factory de Compose : c'est une décision déjà prise, pas une question. Les indices partent avec la bascule factory. | `RUNTIME_WAIT` |
| A4 | export Usage Vercel « à fournir » | Le CLI Vercel de la Workstation est connecté : `vercel billing usage --group-by project --json` donne la conso sans toi (mesurée le 23/12). | Livré par la passe |
| A7 | `wireframe.css` et `page-layouts.css` « à arbitrer, revue visuelle » | Monter de version est la règle (Bootstrap 4 retiré, 5.3.9) ; les règles `body.site-content-page` servent encore à 10 pages héritées, rien à trancher. | Livré par la passe |
| A1 | `OWNER_WAIT` : parité Bababou avant retrait des contrôles redondants | Retirer un contrôle affaiblirait une porte, ce qui est interdit : le défaut est de tout conserver. Il ne reste qu'une réception Workstation. | `RUNTIME_WAIT` |
| AUTH | `OWNER_WAIT` : client, variables, exposition de l'émetteur, rang | L'émetteur `keycloak.albandrieu.com/realms/nabla` est déjà public (découverte OIDC HTTP 200, 23/12, confirmé par le propriétaire). Client et variables se provisionnent par script (Vaultwarden via `bw-session`, CLI Vercel) ; la limite de débit `/auth/*` est du code FastAPI Sample ; rang par défaut : après A6. | Ouvert, travail Workstation et code |
| A5 | `PARKED` (Stripe) | Décision déjà prise : paiement désactivé. Rien à trancher tant que tu ne la changes pas. | `PARKED` inchangé |
| A9 V3 | « hors périmètre OWNER autorisé » | Défaut sûr : les passes ne touchent pas aux routes OWNER. | Sans objet |
| Ordre des rangs | « validé par le propriétaire le 13/12 » | Déjà décidé ; le triage l'applique. | Sans objet |

Restent toujours au propriétaire, sans entrée ici : fusion des PR, PIN et clé matérielle,
rotation de secret.
