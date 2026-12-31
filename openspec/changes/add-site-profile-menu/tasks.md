# Tâches — Menu profil en haut à droite

Implémentation candidate dans RouteHeader ; réception au SHA exact encore ouverte.

## 1. Contrat et données

- [ ] 1.1 [CODE] Ajouter un hook client la lecture client de `/api/auth/session` et `/api/homelab-access` (fail closed, délai 5 s, dernier état conservé pendant la revérification), avec tests unitaires des cinq états de session et des trois rôles.
- [ ] 1.2 [CODE] Ajouter les messages next-intl FR/EN (`profileMenu.*`) avec parité vérifiée par le test existant.

## 2. Interface

- [ ] 2.1 [CODE] Ajouter `SiteProfileMenu` dans `components/RouteHeader.tsx` (îlot client, déclencheur `<button aria-expanded aria-controls>`, panneau natif, région `status`).
- [ ] 2.2 [CODE] Après réception réelle du nouveau menu, remplacer le bandeau d'accès provisoire de `/truenas` (`HomelabPrivateServices`) par un lien vers le menu, sans retirer le diagnostic d'accès.

## 3. Preuves

- [ ] 3.1 [CODE] Tests Playwright : clavier (Tab, Entrée, Échap), axe-core sans violation, contraste clair/sombre, 320/390 px, zoom 200 %.
- [ ] 3.2 [CODE] Test de non-régression : le HTML statique ne contient ni e-mail ni rôle ; aucune écriture de stockage navigateur.
- [ ] 3.3 Porte `npm run quality:agent:publish` sur le SHA commité et recette navigateur FR/EN déployée ; NOT_RUN explicite sinon.
