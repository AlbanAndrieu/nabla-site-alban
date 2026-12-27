# Atlas AI Security — données adaptées

Source : [Atlas AI Security](https://security.atlases.dev/), Etienne Debost / Eightwise.
Les textes et données dérivés de cette source conservent la licence
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) ; voir les
[mentions légales](https://security.atlases.dev/fr/mentions-legales/).
Cette licence concerne les instantanés, pas le code du site Alban (Apache-2.0).

Les exports publics [FR](https://security.atlases.dev/fr/index.json) et
[EN](https://security.atlases.dev/en/index.json) sont projetés : identifiants,
titres, descriptions, catégories, licences des plateformes et liens.
Les scores, le code, les logos, les détails de notation et les tarifs ne sont
pas reproduits. Pour les sources primaires et les conditions des offres,
consulter la fiche originale. La licence des outils spécialisés n'est pas
exposée dans cet export. Aucune donnée ne décrit un déploiement local.

## Actualisation

```sh
node scripts/sync-security-atlas.mjs
node --test unit-tests/securityAtlas.test.mjs
```

Le script accepte aussi `--input-dir DIR` avec les fichiers `en-index.json` et
`fr-index.json` téléchargés depuis les URL ci-dessus. Il contrôle les deux
langues, la licence, les identifiants, les catégories et les liens avant
écriture. La révision affichée provient de la source, pas de l'heure du build.
Vérifier le diff, notamment retraits, changements de licence et liens, puis
publier en PR Draft selon la gate habituelle. Si le téléchargement échoue,
conserver les instantanés versionnés précédents. Pas de scraping HTML ni
d'appel à la source dans Next.js ou dans le navigateur.
