---
name: nabla-site-alban-dev
description: >-
  Boucle de développement de nabla-site-alban (dépendances, vérifications
  ciblées, publication en PR Draft, interdits). À lire avant toute tâche de code
  sur ce site, quel que soit l'exécutant (devbox OpenClaw, worker OpenHands,
  workstation).
---
# nabla-site-alban — boucle de développement

`AGENTS.md` reste canonique (mode d'exécution, niveaux L0-L3, publication).
Ce skill résume ce qui est propre au site ; il ne remplace ni
`local-first-quality` (preuves et porte), ni `nabla-pr` (PR), ni
`next-dev-loop` (Next.js). Charger l'un d'eux seulement si la tâche l'exige.

## 1. Branche

Partir d'une PR ouverte compatible si elle existe (`nabla-pr`, point 3) ;
sinon créer une branche non par défaut depuis `origin/master` à jour. Jamais
de travail sur `master`, jamais une branche de PR déjà fusionnée.

## 2. Dépendances

```bash
npm ci --no-fund
```

`npm ci` suit `package-lock.json` et `.npmrc` (`strict-allow-scripts`). Ne
pas ajouter `--force`, ni modifier `.npmrc`, `allowScripts` ou le lockfile
pour faire passer une installation. `engines` exige Node 24 et npm 12 ;
sinon suivre la ligne « no deps or only Node22/npm10 » de
`local-first-quality`.

## 3. Vérifications, du plus ciblé au plus large

```bash
node --import tsx --test unit-tests/<le_plus_proche>.test.ts   # ou node --test <fichier>.test.mjs
npm run lint
npm run typecheck
npm run test:unit
```

Puis, sur un checkout complet, `npm run quality:agent:fix` après la
dernière modification, commit, et la porte `npm run quality:agent:publish`
(`-- --status`) sur le SHA commité, comme décrit dans `local-first-quality`.

Dans un bac à sable sans réseau sortant, `npm run build`, `npm test`
(Playwright), Lighthouse, ZAP, `just quality` et toute vérification qui
télécharge ou appelle un service externe sont `NOT_RUN` avec leur raison,
jamais un `PASS`. La CI GitHub les exécute.

## 4. Publication

Uniquement sur demande du propriétaire. Règles : `nabla-pr` (identité
`AlbanAndrieu`, PR Draft, SHA exact, pas de fusion) et `AGENTS.md` (pas de
`--no-verify`, pas de `[skip ci]`, pas de micro-push). Corps de PR en
français selon `nabla-pr` (point 10) et `.github/PULL_REQUEST_TEMPLATE.md`.

## Interdits propres au dépôt

- Lire, déchiffrer ou modifier `secrets.env.sops`, `.env*` ou `.sops.yaml`.
- Modifier `vercel.json`, les en-têtes de sécurité (CSP, HSTS) ou les règles
  d'accès OWNER/SERVICE sans demande explicite, et toujours le signaler.
- Publier une information sous NDA : `nabla-nda-guard` avant toute mention
  d'un employeur.
