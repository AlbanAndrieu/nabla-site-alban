# Atlas AI — sources et catalogue

Sources : [Atlas AI Security](https://security.atlases.dev/),
[Agents](https://agents.atlases.dev/), [SDLC](https://sdlc.atlases.dev/) et
[Data](https://data.atlases.dev/), Etienne Debost / Eightwise.
Les exports officiels déclarent la licence
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) ; voir les
[mentions légales](https://security.atlases.dev/fr/mentions-legales/).
Cette licence concerne les données Atlas, pas le code du site Alban (Apache-2.0)
ni les licences propres aux outils et plateformes référencés.

## Restauration hors ligne

Les huit exports JSON FR/EN intégraux sont conservés sans transformation dans
`sources/`, sous forme de membres gzip indépendants et ordonnés. Le manifeste
contient les URL d'origine, la date source, les compteurs, les tailles et les
empreintes SHA-256 de chaque membre et du JSON original. Chaque fichier compressé
est limité à 110 Kio pour respecter les limites de fichiers du projet.

```sh
node scripts/atlas-source-archive.mjs --restore /tmp/atlas-exports
node scripts/sync-security-atlas.mjs --offline
node --test unit-tests/securityAtlas.test.mjs
```

Le premier script reconstruit `{security,agents,sdlc,data}/{en,fr}-index.json`
à l'octet près ; le second régénère les projections de la page Sécurité.
Le catalogue de ce site peut donc être reconstruit sans accès aux sources.
Il ne s'agit pas d'une copie du code, des images ni des interfaces originales.

## Actualisation explicite

```sh
node scripts/atlas-source-archive.mjs --fetch
node scripts/sync-security-atlas.mjs --offline
node --test unit-tests/securityAtlas.test.mjs
```

On peut également fournir les huit exports locaux via
`node scripts/atlas-source-archive.mjs --archive /tmp/atlas-exports`.
Tout échec de téléchargement ou de validation laisse le lot précédent
inchangé. Les langues et la licence sont contrôlées avant remplacement.
Le script de projection est hors ligne par défaut ; `--input-dir DIR` permet
de tester une paire de JSON locaux. Vérifier le diff et publier en PR selon
la gate habituelle. Aucun appel réseau pendant le build ou le rendu Next.js.

La projection affiche les concepts, descriptions, catégories, licences des
plateformes et liens. Elle ne présente pas les scores, tarifs ou notations
d'origine. Ceux-ci restent disponibles dans les exports complets archivés.
Les capacités des outils ne sont pas des preuves de déploiement homelab.

## Modèles IA et benchmarks cyber (Forecast)

- [Catalogue JSON filtré cyber](https://forecast.edebost.com/index.json?tab=table&older=1&q=cyber&page_size=100)
- [Benchmark cyber JSON](https://forecast.edebost.com/index.json?tab=benchmarks&score=cyber&older=1&page_size=100)
- [Méthode](https://forecast.edebost.com/guide/benchmarks.md)

`forecast-cyber-models.json` est une projection éditoriale locale à partir du
27/12/2026 : 255 modèles publiés dans le catalogue complet (3 pages), 253
entrées dans le classement cyber (3 pages), 25 scores de catégorie comparables
et 6 modèles Cyber nommés explicitement dans le catalogue. Ces six modèles
ne disposent pas d'un score de catégorie comparable dans cet instantané.
Six modèles spécialisés complémentaires sont référencés directement depuis
les sources éditeurs et ne figurent pas dans le catalogue Forecast consulté.
Les modèles généralistes disposant d'un score sont listés par ordre alphabétique,
sans reproduire de valeur numérique ni classement.

Forecast avertit que la mise à disposition de données structurées ne confère
pas une licence ouverte sur tous les corpus. Aucun corpus ni score brut n'est
republié ; les références des benchmarks renvoient à leur source primaire.
L'absence de score n'est pas zéro ; l'absence de modèle n'est pas une évaluation.
Les générations catalogue et benchmark sont affichées dans le JSON ; les
pages d'une même génération ont été rapprochées avant de compter les entrées.

## Profils de preuves et benchmarks

`cyber-model-profiles.json` complète le catalogue Forecast avec les fiches
éditeurs examinées le 27 décembre 2026 et Qwen3.8-27B (alternative
généraliste, poids sous licence Apache-2.0 déclarée, observations AA Xhigh).
La sous-page `/security/atlas/models` et sa version FR proposent :

- Recherche, filtre spécialisation et licence/accès (distingue poids ouverts
  sous conditions Llama et licence permissive déclarée).
- Matrice à quatre quadrants : nombre de domaines documentés (seuil 4/6)
  et évalués (seuil 2/6). Aucune note de performance n'est calculée.
- Radar interactif à six axes : documenté / évalué, sans point en cas
  d'absence de source. Chaque élément renvoie à une preuve.
- Référentiel de benchmarks avec provenance et métrique ; les résultats
  de systèmes agentiques, éditeurs ou tiers ne sont pas amalgamés.

Le filtre permissif porte sur la licence publiée des poids, pas sur une
certification Open Source AI. Les modèles et preuves sont une sélection
éditoriale, et non une validation de leurs capacités sur le homelab.
