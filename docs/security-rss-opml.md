# Flux RSS sécurité — OPML source de référence

- `data/security/security-feeds.opml` : liste portable OPML 2.0, versionnée.
- `public/ciso-rss-feeds.json` : 78 URL historiques et métadonnées par source ; le tableau `feeds` reste compatible avec les consommateurs existants.
- `public/ciso-security-sources.json` : sélection de secours CTID de dix URL, avec catégories.
- `public/security-sources.opml` : export portable des 78 URL, regroupées par domaine du catalogue.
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

La liste d'autorisation des flux publics de la route FreshRSS provient désormais directement de `public/ciso-rss-feeds.json`, généré depuis l'OPML canonique (78 URL au démarrage). Elle ne dépend plus d'une ancienne sélection de dix sources. La route ne renvoie que les articles dont le `streamId` correspond à un abonnement autorisé ; des sources privées ajoutées accidentellement au compte FreshRSS ne sont jamais publiées.

Tant que FreshRSS est non configuré (503), indisponible (502), renvoie une réponse invalide ou **ne contient aucun article autorisé** (503), le composant déclenche le repli historique : lire `/ciso-rss-feeds.json`, puis interroger les flux publics via `api.rss2json.com`. Ce mécanisme temporaire est volontairement borné à **16 sources et 4 requêtes concurrentes**, non à cause d'un abonnement payant, mais pour limiter les appels directs du navigateur et les quotas du convertisseur tiers. Ce repli n'est **pas une lecture d'articles depuis le JSON** : le JSON ne contient que des URL. Il doit être retiré après acceptation de FreshRSS et de la couverture de ses 78 abonnements.

La route continue à échouer en mode fermé lorsqu'aucun secret ou flag de publication n'est configuré ; les identifiants doivent être injectés en variables d'environnement Vercel côté serveur, sans fichier secret commité. Les erreurs de lecture ne révèlent ni réponse brute FreshRSS ni credentials.

**Critères de bascule** : compte `securitypublic` provisionné et rempli, liste de 78 abonnements vérifiée par l'API GReader, disponibilité Vercel → Access → FreshRSS validée, tests d'exclusion de sources privées, métriques du taux de fallback et désactivation progressive de `rss2json` après observation.

## Taxonomie CTID / catalogue V2

La projection publique des 12 domaines est versionnée dans `data/security/catalog-taxonomy.json`, issue de [nabla-compose/catalog/generated/entities.json](https://github.com/AlbanAndrieu/nabla-compose/blob/a3b22417c5cdef90c85deef4d14620980ac54a50/catalog/generated/entities.json). Le commit source et la révision du catalogue y sont épinglés ; aucune copie de l'inventaire privé.

- Les ID de domaine sont stables et communs aux filtres CTID, aux métadonnées des sources et aux catégories RSS (`domain="nabla:catalog"`). Les libellés de l'interface sont traduits en FR/EN.
- Les thèmes transverses (`api`, `identity`, `crypto`, `vulnerability`, `threat`, `governance`) sont distincts des domaines (`domain="nabla:security-topic"`). Un article peut avoir plusieurs étiquettes. La catégorie d'abonnement sert uniquement de repli ; une étiquette n'établit ni impact ni vulnérabilité locale.
- Les 78 URL et l'ordre du JSON historique sont inchangés. Cinq domaines disposent déjà de dossiers de sources dédiées : sécurité, infrastructure, développement, observabilité, réseau. Les autres domaines restent filtrables grâce au contenu des articles ; compléter la couverture avec des sources officielles nécessite une validation séparée.
- À chaque évolution du catalogue, examiner le diff des tags de domaine dans le fichier généré de Compose, mettre à jour le commit/révision épinglés et adapter les règles et traductions si nécessaire. Ne pas promouvoir les tags produits en domaines.
- Recette locale : `node scripts/generate-security-rss.mjs --check`, `node --test unit-tests/securityRssOpml.test.mjs`, `node --import tsx --test unit-tests/securityTaxonomy.test.ts unit-tests/securityRssCategories.test.ts unit-tests/ctidView.test.ts unit-tests/freshRssPublic.test.ts unit-tests/rssRelevancePublic.test.ts`. Import FreshRSS, disponibilité réelle des flux et recette Vercel restent distincts.
