# Nuclei DAST public — Site Alban

## Coordination CI/DAST au 19 octobre 2026

- **Nuclei** : filtre HIGH/CRITICAL à la source déjà prévu et inchangé ;
  cadence hebdomadaire/manuelle, 3 req/s, une concurrence. **NOT_RUN**
  pour tout nouveau scan `master` non prouvé ; pas de nouveau DAST sur PR.
- **ZAP Site Alban** : modification source-only dans la PR #236 :
  production publie un JSON minimal compatible avec le collecteur privé
  Compose #263, Preview ne publie plus de rapport brut. Validation du
  workflow déployé **INCOMPLETE**, anciens artefacts GitHub déjà publiés
  à inventorier et expirer/purger selon permissions.
- **DefectDojo** : nom du parseur OSS **`ZAP Scan`** ; GitHub App,
  engagement préexistant, RBAC, parsing installé, Celery et déduplication
  **NOT_RUN**. Aucun import ni push depuis un runner public.


## Portée et exécution

Le workflow [Nuclei public DAST](../.github/workflows/nuclei-public.yml) cible exclusivement `https://www.albanandrieu.com` depuis GitHub Actions chaque lundi à 04:19 UTC, ou manuellement via `workflow_dispatch`. **Ce n'est pas un scan de l'homelab**. Il ne suit pas une URL fournie par l'utilisateur, n'injecte pas de Service Token et ne sonde aucune adresse privée. Le trafic de production est limité à 3 requêtes/s et une seule concurrence ; les modèles DoS, fuzzing, brute force et les tests OAST (`-ni`) sont exclus. Le rapport JSONL reste un artefact GitHub à conservation de trois jours.

Nuclei est épinglé à `v3.11.1`, archive Linux amd64 vérifiée par SHA-256 `ea63d4ae232808cd7c6bc00d0142428e231fab59dae01042246097d195835ab6`. Le corpus upstream `projectdiscovery/nuclei-templates` est téléchargé via `actions/checkout` à la révision immuable `573b82acea30711be3ecfbbb472ec8ad7734c895` (GitHub, 25/11/2026). Le job vérifie le commit réellement extrait et la présence d'au moins 1 000 fichiers YAML avant toute requête HTTP de scan. Le binaire ne lance plus `nuclei -ut` : sa réussite apparente ne garantissait pas l'installation des templates. Épingler le corpus apporte la reproductibilité du contenu, mais un run GitHub Actions réel sur `master` reste indispensable pour confirmer l'exécution.

Le workflow écrit un résumé par sévérité et ID de modèle. Un résultat Nuclei est un **signal à confirmer**, pas automatiquement une vulnérabilité avérée. Le job est plafonné à 90 minutes (scanner : 80 minutes) ; un scan interrompu, annulé ou échoué est **INCOMPLETE / NOT_RUN**, même si un fichier JSONL partiel existe. Aucun import DefectDojo ni lecture en retour n'est autorisé après un échec de scan. Une absence de rapport est une erreur de scan, jamais « zéro alerte ». Le workflow ne remplace pas ZAP Preview, Semgrep, BetterLeaks ni les validations de publication.

## DefectDojo : récupération privée, pas d'import par GitHub Actions

Le workflow Nuclei de `master` conserve un profil de scan non intrusif,
plafonné à **3 requêtes/s**, une concurrence et 90 minutes (scanner : 80). Aucun scan DAST
supplémentaire n'est déclenché à chaque PR.

En cas de succès complet, le job crée `nuclei-public-<run-id>` contenant
`nuclei-results/nuclei.jsonl` et son SARIF. **Avant toute publication**,
`scripts/security/minimize-nuclei-report.mjs` réduit le JSONL aux seuls
findings High/Critical et à des champs explicitement autorisés :
`template-id`, `info.name` calculé depuis cet ID, `info.severity`, le
type HTTP et la seule origine HTTPS `albanandrieu.com` ou
`www.albanandrieu.com`. Le JSONL brut est supprimé. Aucun cookie, URI avec
chemin ou paramètres, corps de requête ou réponse, en-tête d'authentification
ne peut être publié dans cet artefact.

L'ingestion vers DefectDojo est **entièrement externe** à cette CI.
Le collecteur déclaré dans
[nabla-compose #263](https://github.com/AlbanAndrieu/nabla-compose/pull/263)
utilise depuis TrueNAS une **GitHub App à jeton éphémère** limitée à
`Actions:read` sur le dépôt Site Alban. Il vérifie l'identité du workflow,
la branche `master`, la conclusion `success`, l'ID du run et le SHA,
puis filtre encore le JSONL avant un éventuel import privé au format
`Nuclei Scan`. Il refuse un ancien succès lorsqu'un scan plus récent a échoué.

**Aucun** secret `DEFECTDOJO_URL`, `DEFECTDOJO_API_TOKEN`, PAT GitHub,
token Cloudflare Access ou droit de push DefectDojo n'est à fournir aux
runners publics de Site Alban. L'instance
`defectdojo.int.albandrieu.com` reste strictement interne. Le collecteur
n'envoie rien automatiquement : import/reimport `--apply` approuvé,
engagement produit identifié, compte dédié et vérification du traitement
asynchrone restent indispensables.

Un rapport absent, partiel, expiré ou sans attestation d'origine reste
`NOT_RUN` / `INCOMPLETE`, jamais `PASS` ni zéro vulnérabilité.
La rétention GitHub de trois jours suppose une collecte interne périodique
et une politique de purge côté TrueNAS.

## Exceptions : équivalent de `nosec`, `noqa` et `trivyignore`

Nuclei ne reconnaît ni `# nosec`, ni `# noqa`, ni `.trivyignore` dans le code cible. L'équivalent retenu est la sélection explicite d'IDs de templates exclus par `-eid`. La liste est `[.nuclei/ignore-templates.txt](../.nuclei/ignore-templates.txt)` (une entrée par ligne).

Avant d'ajouter une exception, créer un enregistrement avec : ID de template, URL/endpoint touché (expurgé), raison documentée, preuve de faux positif ou risque accepté, propriétaire, date d'expiration et lien vers le ticket. Préférer une correction ou un filtrage précis à une exclusion générique ; chaque exception doit être revue et temporaire. **Aucun ID n'est ignoré par défaut.**

Les filtres Nuclei `-etags` (tags exclus) sont réservés aux familles de tests volontairement non sûres sur un site de production. Les findings High/Critical ne doivent pas disparaître silencieusement au motif de `noqa` ; ils doivent être triés et traités. Le workflow n'échoue pas automatiquement sur chaque finding tant qu'une politique de seuils fondée sur des résultats réels n'a pas été définie.

## État initial

Au 12 octobre 2026 : workflow et import préparés, **scan Nuclei non exécuté depuis ce conteneur** (binaire Nuclei absent et DNS public indisponible) ; résultat DefectDojo **non confirmé**. Attendre une preuve d'exécution du workflow sur le HEAD exact avant de publier un inventaire d'erreurs ou warnings.

## SARIF et consultation des findings DefectDojo

La PR génère aussi `nuclei-results/nuclei.sarif` avec `scripts/nuclei-to-sarif.mjs`, inclus avec le JSONL dans l'artefact GitHub. Le SARIF est une **vue expurgée** (règle, gravité, libellé) ; il ne constitue pas une nouvelle analyse et ne doit pas contenir cookies, corps de réponse ni URL avec paramètres sensibles. Un import SARIF dans GitHub Code Scanning est distinct et exige les permissions et décisions de visibilité appropriées : sa présence dans l'artefact **ne signifie pas** que GitHub Code Scanning l'a ingéré.

Depuis une session/API DefectDojo disposant des droits de lecture, les findings se consultent via `GET /api/v2/findings/?product=<ID_PRODUIT>` (et les filtres `test`, `active`, `severity`). L'ID produit doit être résolu depuis `GET /api/v2/products/?name=<NOM_PRODUIT>` ou depuis l'interface, jamais inventé. Paginer les résultats ; protéger les jetons et ne pas publier les URL de reproduction sensibles.

### Réconciliation avec nabla-compose

Le catalogue principal `nabla-compose/catalog/services.json` déclare **le service DefectDojo lui-même** sous `id: defectdojo`, `name: DefectDojo`. Il ne déclare pas `nabla-site-alban` ou `albanandrieu.com` comme service applicatif. Le nom initial de produit DefectDojo `albanandrieu.com` provenait donc de la **cible DAST** et non du catalogue. L'import utilise désormais `vars.DEFECTDOJO_PRODUCT_NAME` : en son absence, aucun produit n'est créé arbitrairement. Il faut une association explicite et revue entre le produit DefectDojo, le dépôt `nabla-site-alban`, le domaine `albanandrieu.com` et une éventuelle future entrée canonique du catalogue.

### Cloudflare security-audit-skill vs Nuclei

Le skill Cloudflare épinglé `c1c8a8c1471069fb0e188eeaff69b8e8db6564a8` organise un **audit de code raisonné** (reconnaissance, ledger de couverture, investigation, vérification contradictoire, registre de findings). Il n'invoque pas Nuclei par défaut et n'impose pas de scan automatisé de l'URL de production. Il pourrait déceler des défauts équivalents quand le code montre leur cause, mais il ne peut pas reproduire automatiquement toutes les anomalies HTTP, TLS, configuration CDN ou comportements runtime observables par Nuclei. Inversement, Nuclei ne couvre pas toutes les vulnérabilités logiques du code. Les résultats doivent être comparés sur des identifiants/CWE et preuves confirmées, **pas présumés identiques**.

## Mode d'exécution et contrôle des secrets (octobre 2026)

Le profil Nuclei hebdomadaire est réservé aux exécutions de `master` (programmation le lundi 04:19 UTC ou déclenchement manuel). Les changements applicatifs n'entraînent pas de scan sur push. Ce profil est délibérément restreint aux tags `cve,misconfig,exposure` et sévérités `medium,high,critical`, afin de limiter les minutes Actions et la charge sur la production ; il ne constitue **pas** une campagne exhaustive. Le workflow tel que modifié dans la PR #219 ne se déclenchera avec cette programmation qu'après fusion sur la branche par défaut. Les PR ne reçoivent **jamais** le jeton DefectDojo. La récupération des findings par API est tentée uniquement depuis `master`, avec secrets et mapping de produit explicitement configurés. Une PR peut consulter les synthèses non sensibles publiées par une exécution de confiance ; elle ne peut pas prétendre lire directement les findings privés en l'absence d'un canal de publication expurgé.

L'instance DefectDojo du homelab est déclarée dans `nabla-compose` sur l'IP LAN `172.17.0.24`, port `31085`, en HTTP, et non accessible directement depuis un runner public sans exposition ou accès réseau supplémentaire. Ce bind LAN est préférable à une écoute WAN, mais **ne constitue ni TLS ni authentification forte**. Tout accès distant API nécessite un frontal HTTPS fiable avec validation du certificat, contrôle d'accès, identité de service dédiée et jeton à privilèges minimaux. Ne pas publier le port ni contourner Cloudflare Access pour faire fonctionner l'import. Le serveur MCP communautaire `dcianciulli/defectdojo-mcp-server` (révision épinglée `4d34d17f346dccab92e97e3d50e77b568689f283`) est déclarable dans `.mcp.json` ; ses outils d'écriture sont puissants et doivent être audités et restreints avant activation sur la production. Aucun connecteur MCP n'est exécuté automatiquement par la déclaration.

## Intégration réelle du collecteur privé DefectDojo (2026-10-19)

Le collecteur prévu dans [nabla-compose #263](https://github.com/AlbanAndrieu/nabla-compose/pull/263)
attend **trois workflows `master` réussis** : `Supply Chain Security (Trivy)`,
`Nuclei public DAST (Site Alban)` et `Production DAST`. Leurs artefacts
restent à conservation limitée et **ne sont jamais envoyés directement vers
`defectdojo.int.albandrieu.com` depuis un runner GitHub**.

- **Trivy** : `trivy-master-<sha>` contient `trivy-security.json` et le
  SBOM CycloneDX. Le collecteur importe seulement CVE npm lockfile
  `HIGH/CRITICAL` ; SBOM, licences, misconfigurations et autres scanners
  sont **exclus** du reimport automatique.
- **Nuclei** : `nuclei-public-<run-id>` contient un
  `nuclei-results/nuclei.jsonl` **minimisé avant publication GitHub**.
  Le fichier de collecte conserve seulement `template-id`, le type HTTP,
  la sévérité `high/critical`, le nom du template et l'origine HTTPS
  autorisée. Réponses, requêtes, chemins et paramètres ne sont pas publiés
  dans ce JSONL. Le scan conserve en mémoire de job un JSONL brut pour
  établir les comptes par sévérité, puis le supprime **avant** upload.
- **ZAP production** : `zap-production-report` produit actuellement
  `report_json.json`. Le collecteur convertit ce JSON en XML expurgé
  et utilise le scanner DefectDojo OSS `ZAP Scan` (format XML),
  avec les alertes `riskcode=3` uniquement. **Point bloquant avant
  ingestion automatique** : `zaproxy/action-baseline` archive encore
  lui-même le rapport non expurgé dans GitHub Actions. Aucun filtre
  applicatif ultérieur sur TrueNAS ne garantit sa confidentialité.
  Remplacer cet upload par un artefact minimisé avant de réautoriser
  l'automatisation ZAP ou exécuter les DAST sensibles dans le LAN.

Contrôles nécessaires : provenance `master`/SHA/run/workflow, test de parser
sur l'édition DefectDojo effectivement installée, interdiction de rejouer
un ancien succès après un nouveau scan échoué, compte import seul,
engagement explicitement choisi et test de déduplication. Aucun de ces
points **runtime** ne devient PASS par la seule présence des scripts.


## Incident du 23 novembre 2026 — templates absents

Le run [45198659596](https://github.com/AlbanAndrieu/nabla-site-alban/actions/runs/45198659596) a échoué **avant un scan effectif** : Nuclei v3.11.1 a annoncé l'installation du corpus, puis `no templates provided for scan`. Le test `test -d ~/nuclei-templates` était insuffisant, car le dossier existait sans YAML. Il n'existe donc **aucune preuve d'absence de findings** pour ce run.

Le premier correctif de la PR #338 vérifiait un fichier YAML après `-ut` mais conservait une dépendance fragile à l'updater et à la disponibilité de l'API GitHub. La PR #339 remplace cette étape par un checkout SHA-pinné (`573b82acea30711be3ecfbbb472ec8ad7734c895`), une vérification du commit et du volume du corpus, puis utilise explicitement `-t "$NUCLEI_TEMPLATE_DIR"`. Aucun jeton DefectDojo n'est introduit. La limite actuelle `-rl 2 -c 1`, les filtres HTTP et les exclusions restent inchangés. **Recette runtime sur un run hebdomadaire futur NOT_RUN.**

### Run du 30/11 annulé au timeout (correctif du 01/12)

Le run [46452927584](https://github.com/AlbanAndrieu/nabla-site-alban/actions/runs/46452927584)
a été annulé à 45 minutes, pendant le scan de 5 048 modèles (environ 4 800
requêtes à 2 requêtes/s). Le scan n'envoyait pas non plus l'en-tête
`x-vercel-protection-bypass` : la protection anti-bot de Vercel (mode
*challenge*) répond 429 aux clients automatisés, donc le scan ne voyait que la
page de challenge. Le workflow vise désormais `www.albanandrieu.com` avec le
même secret de contournement que le DAST ZAP, s'arrête avant le scan sur un 429
ou un en-tête `x-vercel-mitigated` (`NUCLEI_WAF_PREFLIGHT_BLOCK`, INCOMPLETE /
NOT_RUN), et dispose de 75 minutes. Dépôt public : minutes Actions gratuites.

### Plafond relevé et débit à 3 req/s (17/12/2026)

Le run [47856587362](https://github.com/AlbanAndrieu/nabla-site-alban/actions/runs/47856587362)
du 07/12 a réussi en **4 146 s (69 min)** à 2 req/s. #390 a ensuite plafonné le
scanner à 3 300 s : le run [49392691696](https://github.com/AlbanAndrieu/nabla-site-alban/actions/runs/49392691696)
du 14/12 a été coupé à 55 min (`NUCLEI_SCAN_TIMEOUT`), sans changement de profil.
Décision du propriétaire le 17/12 : plafond scanner **4 800 s (80 min)** dans un
job de **90 min**, et `-rl 3` (une concurrence, mêmes tags et sévérités). Un test
de contrat interdit un plafond sous la durée mesurée et tout débit au-delà de
3 req/s. Le gain de `-rl 3` n'est **pas mesuré** : avec `-c 1`, le débit réel peut
rester sous le plafond de débit ; c'est le plafond de durée qui garantit la
correction. Un 429 ou un `x-vercel-mitigated` reste bloquant
(`NUCLEI_COVERAGE_BLOCKED`). Run réel après ce changement : **NOT_RUN**.

## Attribution dans les journaux HTTP — 08/12/2026

Le précontrôle Vercel et les sondes Nuclei HTTP portent les mêmes
en-têtes non sensibles, sur l'origine canonique autorisée :

```http
User-Agent: Nabla-Security-Scan/1.0 (nabla-site-alban; nuclei)
X-Nabla-Scan: nabla-site-alban/nuclei/<github_run_id>
```

`github_run_id` provient de `GITHUB_RUN_ID` (run GitHub Actions exact).
Contrat vérifié par `node --test unit-tests/nuclei-scan-attribution.test.mjs`.
Ce marquage n'active pas de scanner supplémentaire et ne modifie ni
le jeton Vercel existant, ni la cadence (2 req/s), ni le périmètre.
Ne jamais considérer l'en-tête comme authentifiant : il est falsifiable
et ne saurait constituer une exemption WAF/CrowdSec. La validation future
des journaux doit rapprocher run/SHA/heure, provenance egress et réponse
Vercel. Si les en-têtes ne sont pas conservés par l'edge, observation
`NOT_RUN` ; aucune affirmation de corrélation à la production.
Référence commune : `nabla-compose/scripts/security/scan_attribution.py`.

Les deux workflows ZAP (Preview et Production) transmettent désormais
`ZAP_SCAN_RUN_ID` au hook à débit limité. Le Replacer ZAP ajoute
`X-Nabla-Scan: nabla-site-alban/zap/<github_run_id>` et le User-Agent
`Nabla-Security-Scan/1.0 (nabla-site-alban; zap)` aux requêtes HTTP.
`unit-tests/zap-scan-attribution.test.mjs` verrouille le contrat CI et
`unit-tests/test_zap_rate_limit_hook.py` couvre le comportement offline.
L'efficacité dans les logs Vercel et la disponibilité de l'add-on Replacer
restent `NOT_RUN` avant une recette autorisée ; aucun taux ni WAF modifié.

## H13 — reçus de run DAST, sans secrets (09/12/2026)

Les workflows Nuclei et ZAP (production et Preview) génèrent un reçu
de corrélation **dans le résumé GitHub Actions**, sans nouveau rapport
brut ni modification du périmètre : `scripts/security/scan-run-receipt.mjs`.
Le contrat v1 contient l'outil, le marqueur HTTP existant, le numéro du run,
sa tentative, le SHA du workflow, le SHA du déploiement pour ZAP,
le résultat de l'étape et l'heure **d'écriture du reçu**.

Ce reçu est source-only et ne constitue pas un certificat d'origine
de l'en-tête (falsifiable), un rapport terminé, ni la preuve d'une
fenêtre UTC de scan. Il ne contient aucun en-tête d'authentification,
jeton, URL de page ou données personnelles. Le check-out ZAP étant
épinglé au déploiement, l'absence du nouveau fichier sur un ancien SHA
ne doit pas être interprétée comme succès ou comme échec de sécurité.

Validation : `node --test unit-tests/scanRunReceipt.test.mjs` et
`npm run test:unit` au SHA exact. Collecte, IP egress et rapprochement
des journaux Vercel : `NOT_RUN`. Le collecteur hors ligne préparé dans
[nabla-compose #562](https://github.com/AlbanAndrieu/nabla-compose/pull/562)
exige une provenance GitHub et une IP de sortie vérifiées indépendamment.
Aucun bypass WAF, aucun scan automatique supplémentaire, ni publication.
