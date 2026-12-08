# Flux RSS sécurité — OPML source de référence

- `data/security/security-feeds.opml` : liste portable OPML 2.0, versionnée.
- `public/ciso-rss-feeds.json` : 91 URL (78 historiques et 13 flux de projets) et métadonnées par source ; le tableau `feeds` reste compatible avec les consommateurs existants.
- `public/ciso-security-sources.json` : sélection de secours CTID de dix URL, avec catégories.
- `public/security-sources.opml` : export portable des 91 URL, regroupées par domaine du catalogue.
- `node scripts/generate-security-rss.mjs` : régénérer les trois sorties après modification de l'OPML.
- `node scripts/generate-security-rss.mjs --check` : vérifier l'absence de dérive sans modifier de fichier.
- `node --test unit-tests/securityRssOpml.test.mjs` : tests hors ligne.

Migration sans changement fonctionnel initial : les 78 URL HTTPS du JSON historique sont reprises dans l'OPML et le contrat JSON existant est conservé. Les imports/exports FreshRSS sont un chantier distinct ; aucune publication externe ni appel à l'API RSS n'est effectué par le générateur.

Les modifications des trois fichiers générés sont à proscrire : éditer exclusivement l'OPML, puis régénérer. Les flux ne sont **pas** interrogés par la quality gate et leur disponibilité réseau n'est donc pas certifiée.

## Quand la régénération est-elle déclenchée ?

- **Pendant l'édition** : lancer `node scripts/generate-security-rss.mjs` quand on modifie l'OPML ; le skill local `.agents/skills/security-rss-opml/SKILL.md` rappelle ce contrat à l'agent.
- **Avant chaque commit contenant l'OPML** : le hook local `generate-security-rss` de `.pre-commit-config.yaml` écrit automatiquement les trois sorties. Si elles sont modifiées, le hook bloque normalement le premier commit : il faut ajouter les sorties générées au staging et recommencer.
- **À l'ouverture / mise à jour d'une PR** : le workflow `.github/workflows/security-rss-opml.yml` lance `--check` et les tests sans aucun accès en écriture. Le workflow échoue si une sortie ne reflète plus l'OPML. Il ne pousse pas de commits automatiques et économise les permissions GitHub Actions.

Le JSON initial ne figure pas dans le diff de la PR #221 car les 78 URL sont intentionnellement **identiques** : aucune nouvelle donnée n'avait à être régénérée dans ce premier commit. La mécanique de génération devient visible dès une modification effective de l'OPML.

## FreshRSS prioritaire et repli transitoire

La page `ThreatFeed` interroge d'abord `GET /api/ciso/threat-feed`, route Next.js **côté serveur** utilisant l'API Google Reader de FreshRSS. L'authentification `FRESHRSS_GREADER_AUTH` et les éventuels `FRESHRSS_CF_ACCESS_CLIENT_ID` / `FRESHRSS_CF_ACCESS_CLIENT_SECRET` ne sont transmis qu'à l'origine, jamais au navigateur. `FRESHRSS_PUBLICATION_ENABLED=true` reste un opt-in explicite, avec une identité de publication `securitypublic`.

La liste d'autorisation des flux publics de la route FreshRSS provient désormais directement de `public/ciso-rss-feeds.json`, généré depuis l'OPML canonique (91 URL, dont 13 flux de projets). Elle ne dépend plus d'une ancienne sélection de dix sources. La route ne renvoie que les articles dont le `streamId` correspond à un abonnement autorisé ; des sources privées ajoutées accidentellement au compte FreshRSS ne sont jamais publiées.

Tant que FreshRSS est non configuré (503), indisponible (502), renvoie une réponse invalide ou **ne contient aucun article autorisé** (503), le composant déclenche le repli historique : lire `/ciso-rss-feeds.json`, puis interroger les flux publics via `api.rss2json.com`. Ce mécanisme temporaire est volontairement borné à **16 sources et 4 requêtes concurrentes**, non à cause d'un abonnement payant, mais pour limiter les appels directs du navigateur et les quotas du convertisseur tiers. Ce repli n'est **pas une lecture d'articles depuis le JSON** : le JSON ne contient que des URL. Il doit être retiré après acceptation de FreshRSS et de la couverture de ses abonnements déclarés.

La route continue à échouer en mode fermé lorsqu'aucun secret ou flag de publication n'est configuré ; les identifiants doivent être injectés en variables d'environnement Vercel côté serveur, sans fichier secret commité. Les erreurs de lecture ne révèlent ni réponse brute FreshRSS ni credentials.

**Critères de bascule** : compte `securitypublic` provisionné et rempli, liste des 91 abonnements vérifiée par l'API GReader, disponibilité Vercel → Access → FreshRSS validée, tests d'exclusion de sources privées, métriques du taux de fallback et désactivation progressive de `rss2json` après observation.

## Taxonomie CTID / catalogue V2

La projection publique des 12 domaines est versionnée dans `data/security/catalog-taxonomy.json`, issue de [nabla-compose/catalog/generated/entities.json](https://github.com/AlbanAndrieu/nabla-compose/blob/a3b22417c5cdef90c85deef4d14620980ac54a50/catalog/generated/entities.json). Le commit source et la révision du catalogue y sont épinglés ; aucune copie de l'inventaire privé.

- Les ID de domaine sont stables et communs aux filtres CTID, aux métadonnées des sources et aux catégories RSS (`domain="nabla:catalog"`). Les libellés de l'interface sont traduits en FR/EN.
- Les thèmes transverses (`api`, `identity`, `crypto`, `vulnerability`, `threat`, `governance`) sont distincts des domaines (`domain="nabla:security-topic"`). Un article peut avoir plusieurs étiquettes. La catégorie des sources générales sert de repli ; celle d'une source de projet explicite son domaine même lorsque le titre n'est qu'un numéro de version. Une étiquette n'établit ni impact ni vulnérabilité locale.
- Les 78 URL (après correction #380) et leur ordre sont conservés ; 13 sources officielles de projets sont ajoutées en fin de liste. Les 12 domaines disposent désormais de sources dédiées. Les 10 priorités CTID et 16 premiers flux du repli CISO sont inchangés.
- À chaque évolution du catalogue, examiner le diff des tags de domaine dans le fichier généré de Compose, mettre à jour le commit/révision épinglés et adapter les règles et traductions si nécessaire. Ne pas promouvoir les tags produits en domaines.
- Recette locale : `node scripts/generate-security-rss.mjs --check`, `node --test unit-tests/securityRssOpml.test.mjs`, `node --import tsx --test unit-tests/securityTaxonomy.test.ts unit-tests/securityRssCategories.test.ts unit-tests/ctidView.test.ts unit-tests/freshRssPublic.test.ts unit-tests/rssRelevancePublic.test.ts`. Import FreshRSS, disponibilité réelle des flux et recette Vercel restent distincts.

## Veille des projets — 8 décembre 2026

Les nouveaux flux sont déclarés dans l'OPML avec `nablaKind="project"` ; le générateur refuse un type inconnu et interdit de leur attribuer une priorité de secours. Ils complètent les 78 sources de veille existantes (`kind=security`). Le JSON et l'export OPML groupé transportent ce type et le domaine sans nouvelle table.

| Domaine | Sources officielles ajoutées |
| --- | --- |
| ai | LiteLLM, Langfuse, Ollama |
| automation | n8n |
| data | PostgreSQL, Redis, ClickHouse |
| iot | Home Assistant |
| media | Immich, Jellyfin |
| operations | Dockhand |
| productivity | FreshRSS, Paperless-ngx |

Les 13 URL ont répondu HTTP 200 avec un flux XML RSS/Atom non vide le 8 décembre 2026 (lecture externe sans authentification). Le chemin PostgreSQL `/about/news.rss` redirigeait vers une 404 ; seul `/news.rss` valide est retenu. Les flux de releases GitHub restent des sources de veille, pas une API de disponibilité contractuelle. Une réponse HTTP ponctuelle ne prouve pas une collecte FreshRSS réussie.

- CTID conserve le lot public autorisé, ajoute le filtre par type de source et affiche l'annuaire des sources déclarées (pas le nombre d'abonnements réellement collectés).
- CISO et `/security-feed.xml` ne retiennent les annonces de projet qu'en présence d'un signal textuel de sécurité (CVE, vulnérabilité, correctif, avis, etc.). Les tags IA ou la catégorie source seuls ne rendent pas une nouvelle version pertinente pour le digest. La sélection IA facultative reste appliquée ensuite. RSS expose aussi `domain="nabla:source-kind"`.
- Aucun appel supplémentaire à FreshRSS, FastAPI ou au convertisseur tiers : le lot reste borné à 100 articles et le secours navigateur inchangé. La couverture des articles récents par domaine dépend du lot effectivement reçu.
- **Réception TrueNAS NOT_RUN** : après fusion et actualisation du gitlink Site Alban dans Compose, vérifier la parité OPML/GReader des comptes dédiés. Pour la catégorisation des dossiers FreshRSS, importer l'export groupé `public/security-sources.opml` à la révision épinglée ; le script Compose utilise encore l'OPML canonique non groupé. Faire évoluer ce consommateur dans Compose sans téléchargement de master ni import automatique. Ne pas importer dans un compte personnel.
