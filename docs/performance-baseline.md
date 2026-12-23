# Baseline de performance frontend

> Référence historique : ces mesures servent à comparer une régression, pas à décrire le SLO courant. Les garde-fous automatisés actuels vivent dans `tests/performance-baseline.spec.ts` et la roadmap ne recopie pas les anciens runs.

Mesure locale du 30 juillet 2026 avec Next.js 16.3 preview en mode
développement, Chromium et un cache local chaud. Ces valeurs servent à détecter
les régressions entre deux changements ; elles ne remplacent pas un audit
Lighthouse de production avec réseau et CPU simulés.

| Route | TTFB | FCP | LCP | CLS | Hydratation |
| --- | ---: | ---: | ---: | ---: | ---: |
| `/` | 136 ms | 272 ms | 272 ms | 0 | 32 ms |
| `/expertise.html` | 127 ms | 284 ms | 284 ms | 0 | 87 ms |
| `/contact.html` | 140 ms | 328 ms | 328 ms | 0 | 29 ms |
| `/jm` | 125 ms | 376 ms | 376 ms | 0 | 40 ms |
| `/truenas.html` | 230 ms | 412 ms | 412 ms | 0 | 85 ms |

TrueNAS reste la page la plus volumineuse, mais le rendu natif différé de ses
70 petites icônes de services a supprimé les requêtes vers l'optimiseur Next.js,
réduit le HTML d'environ 13 Ko et amélioré le LCP local de 680 à 412 ms. Son
hydratation mesurée est passée de 113 à 85 ms. Les cinq pages restent stables
visuellement (`CLS = 0`). L'INP n'est pas rapporté sans interaction utilisateur
représentative.

## Reproduire la mesure

Lancer le serveur Next.js, puis ouvrir un navigateur avec l'instrumentation
React :

```bash
npm run dev:test -- --port 3000
agent-browser --session perf-baseline --headed --enable react-devtools \
  open http://127.0.0.1:3000/
agent-browser --session perf-baseline vitals \
  http://127.0.0.1:3000/truenas.html --json
```

Toujours comparer des mesures prises avec le même mode Next.js, le même cache,
le même navigateur et la même machine. Pour valider une livraison, compléter
avec Lighthouse sur le build de production et les métriques Vercel réelles.

## Audit Lighthouse du build de production

Un second relevé a été exécuté sur le build de production local, avec le profil
mobile par défaut de Lighthouse. Les scores fonctionnels sont stables ; les
durées restent sensibles à la charge de la machine locale.

| Route | Performance | Accessibilité | Bonnes pratiques | SEO | FCP | LCP | TBT | CLS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `/` | 83 | 100 | 100 | 92* | 2,14 s | 4,39 s | 66 ms | 0 |
| `/truenas.html` | 71–94 | 100 | 100 | 100 | 2,08–3,62 s | 2,74–4,82 s | 35–135 ms | 0 |

L'écart de performance TrueNAS entre deux exécutions consécutives illustre la
variabilité d'un audit local. Les deux passages restent sans erreur console et
avec un `CLS` nul. Le score SEO de 92 sur l'accueil vient du contrôle de
l'origine canonique effectué sur `localhost` ; le HTML de production contient
bien la canonical `https://albanandrieu.com/`.

Le mode analytique léger par défaut a eu l'effet le plus important sur
l'accueil : performance de 57 à 83, JavaScript tiers transféré d'environ
591 Ko à 30 Ko et JavaScript inutilisé d'environ 372 Ko à 53 Ko. Les intégrations
marketing lourdes restent disponibles en opt-in via
`NEXT_PUBLIC_ANALYTICS_MODE`.

## Couverture CSS du build de production (23 décembre 2026)

Couverture Chromium (Playwright `page.coverage`) agrégée sur `/`, `/fr`,
`/expertise.html`, `/contact.html`, `/jm` et `/truenas.html`, en 390 et
1280 px, sur `next start` local.

| Feuille | Taille | Octets utilisés | Couverture |
| --- | ---: | ---: | ---: |
| Bootstrap 5.2.1 (CDN) | 195 Ko | 16,3 Ko | 8,3 % |
| `wireframe.css` (Bootstrap 4.1.3 Pingendo) | 146 Ko | 9,4 Ko | 6,5 % |
| `fontawesome.css` | 84 Ko | 2,4 Ko | 2,8 % |
| `page-layouts.css` | 24 Ko | 0,3 Ko | 1,3 % |
| `site-content-page.css` | 1,9 Ko | 0 | 0 % |

`site-content-page.css` ne cible que `body.site-content-page`, alors que le
`<body>` Next.js ne porte jamais cette classe (elle est sur une `div`). La
feuille a été retirée de `app/[locale]/layout.tsx` et du layout checkout :
une requête CSS bloquante de moins par page (`/` : 16 → 15 liens
`stylesheet`), sans changement de rendu puisque aucune règle ne
s'appliquait. Les pages HTML héritées de `public/` la chargent toujours.

Suite du 23/12 : `wireframe.css` (Bootstrap 4 sous Bootstrap 5) est retiré du layout Next
et des 65 pages héritées ; seule `.box-shadow` (8 cartes) en était encore utilisée, reportée dans
`theme.css`. Bootstrap CDN passe de 5.2.1 à 5.3.9 : le SRI du bundle JS 5.2.1 ne correspondait
pas au fichier servi et le navigateur le bloquait (`window.bootstrap` indéfini sur `security.html`).
Comparaison des styles calculés (Playwright, 1280 px, `index`, `security`, `contact`,
`expertise`) : 25 à 79 éléments sur 335 à 720 changent, uniquement par les défauts Bootstrap 5
(pile de polices `system-ui`, boutons sans ombre interne, `small` en graisse 400 au lieu de 200).
Les 79 règles `body.site-content-page` de `page-layouts.css` sont mortes pour Next mais vivantes
sur 10 pages héritées qui portent cette classe sur `<body>` : elles restent.

`print.css` n'était utile qu'à l'impression mais se chargeait sans attribut `media` sur 67 pages,
donc bloquait le premier rendu. Son seul bloc `@media screen` (bouton Imprimer injecté par
`site-widgets.js`) passe en fin de `style.css`, chargée juste avant elle ; les liens portent
`media="print"`. Styles calculés du bouton identiques avant/après (écran et impression) sur
`ai`, `contact`, `cv/cv-full-fr` et `jm/yearly-review-2025-aandrieu`.

Le layout Next chargeait `fontawesome.css`, `brands.css` et `solid.css` (105 Ko, 21,9 Ko gzip,
trois requêtes bloquantes). Il charge désormais `subset.css` (13,5 Ko, 3,3 Ko gzip), généré par
`node scripts/build-fontawesome-subset.mjs` à partir des icônes citées dans le code et dans
`public/**/*.html`. **Après l'ajout d'une icône, relancer ce script** ; un test unitaire échoue
sinon. Comparaison sur le build de production : 3 877 icônes, aucune différence de glyphe, police,
graisse ni largeur avec les feuilles complètes. Les pages héritées gardent ces dernières.
