# Réception SEC — portail cyber et FreshRSS

## Item

SEC P1, SEC-01–07 : code historique conservé ; 21 contrats ciblés et `npm run rss:check` PASS le 30/12 sur le candidat.
Le contrat `unit-tests/securityRssOpml.test.mjs` confirme 92 flux et 12 domaines,
avec le flux Atlas ajouté par #422, non une réalisation de cette passe.

## Préconditions

Workstation autorisée, SHAs déployés Site/FastAPI/Compose relevés et navigateurs
installés selon le lockfile. Accès FreshRSS privé réservé aux mainteneurs.
Ne pas activer la sélection IA ni changer les secrets pendant cette recette.
Ne publier ni KPI privé, ni contenu réservé, ni réponses authentifiées.

## Commandes

Dans le clone candidat, sans contact réseau :

```bash
git rev-parse HEAD
npm run rss:check
node --import tsx --test unit-tests/ctidDigest.test.ts unit-tests/ctidView.test.ts unit-tests/freshRssPublic.test.ts unit-tests/securityRssCategories.test.ts unit-tests/securityRssOpml.test.mjs unit-tests/cisoRssFeeds.test.ts unit-tests/rssRelevancePublic.test.ts
```

Sur le déploiement candidat identifié, relever manuellement les parcours
Security/CISO/CTID en EN et `/fr`, navigation clavier, thèmes et mobile
320/390 px. Comparer l'OPML publié au catalogue producteur et aux abonnements
FreshRSS depuis le contexte autorisé, sans importer ni changer la configuration.
Suivre les résidus [OpenSpec SEC](../../openspec/changes/receive-cyber-portal-sec/tasks.md).

## Critères d'acceptation

- Les 92 flux/12 domaines déclarés correspondent à l'import reçu ; déclaration
  et fraîcheur réellement observée restent distinctes.
- Tri, filtres, redirections canoniques, FR/EN et parcours clavier conformes.
- Résumés MSRC/KEV/EPSS comparés à leur source producteur ; absence de KPI fictif.
- Sélection IA fermée sans preuve H21 ; aucun appel LLM par visite ajouté.
- Cache et rafraîchissement de dix minutes, suspension onglet caché et fraîcheur
  observés ; coût réel reçu dans A4, aucun gain de performance inventé.

## Reçu

NOT_RUN : déploiements candidats, preuve H21 et accès privé FreshRSS non reçus
ici. Responsables : mainteneurs Site/FastAPI/Compose ; déclencheur : SHAs déployés
et preuves producteur disponibles sur Workstation. Conserver les preuves privées
localement, joindre seulement un reçu expurgé à la PR du candidat réceptionné.
