# Conception — Menu profil

## Contexte

Deux sources d'autorité coexistent et ne doivent pas être confondues :

| Source | Prouve | Ne prouve pas |
| --- | --- | --- |
| `/api/auth/session` (cookie scellé Keycloak) | identité du compte site (`email` vérifié) | l'accès OWNER homelab |
| `/api/homelab-access` (`trusted`, `mode`) | rôle effectif OWNER (`trusted` sans `mode`) ou SERVICE public (`mode: public-readonly`) | l'identité nominative |

## Décisions

1. **Rôle affiché = décision serveur.** Le menu ne déduit jamais OWNER d'une session Keycloak ; il affiche la réponse de `/api/homelab-access`. Une réponse invalide, en erreur ou expirée affiche « public » (fail closed), comme `parseHomelabAccessDecision`.
2. **Identité minimale.** Seule l'adresse e-mail déjà renvoyée par `/api/auth/session` est affichée, tronquée visuellement (texte complet accessible). Aucun jeton, claim brut, IP ou diagnostic OWNER dans le DOM ou les logs.
3. **Chargement paresseux.** Le menu interroge les deux routes après hydratation, une seule fois par navigation, puis au focus de l'onglet (même cadence que `useHomelabAccess`). Pendant la vérification, le dernier état connu reste affiché (pas de clignotement) ; le premier rendu montre un état neutre de taille fixe.
4. **Composant natif.** Bouton déclencheur + panneau (`<details>` ou bouton `aria-expanded` + `aria-controls`), pas de rôle `menu` ARIA : le contenu mélange texte et liens.
5. **Déconnexion.** `POST /api/auth/logout` existant ; succès → état anonyme et focus rendu au déclencheur. La déconnexion du site n'altère pas l'accès réseau OWNER ; le panneau l'explique.

## Risques

- Confusion session ↔ OWNER : atténuée par la décision 1 et un libellé explicite.
- Coût Vercel : deux appels légers par navigation, aucun polling périodique.
- Pages statiques (`force-static`) : le menu est un îlot client, le HTML statique ne contient aucun état de session.
