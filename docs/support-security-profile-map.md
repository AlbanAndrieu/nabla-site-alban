# A9 — cartographie source des profils de support

## Portée et preuve

Tâche OpenSpec V3 1.1 seulement, examinée le 30/12/2026. Les neuf contrats
`unit-tests/supportSecurityProfiles.test.ts` passent hors ligne, avec réseau
substitué ; 34 tests passent avec les suites support existantes. Aucune route,
autorisation, configuration, dépendance ou politique publique n'est modifiée.

## Chemin réellement implémenté

1. `app/api/support-chat/route.ts`, `POST` : kill switch applicatif avant toute
   entrée-sortie ; `readSupportRequest` puis configuration exclusivement serveur.
2. `lib/server/supportChat.ts`, `readSupportRequest` : taille JSON, validation
   et Turnstile lorsque configuré. Le parseur `lib/supportChat.ts` ne projette
   que les messages utilisateur/assistant, la langue et le jeton Turnstile.
   Les rôles système fournis par le client sont refusés.
3. `supportBackendConfig` : modèle et identifiants issus de l'environnement
   serveur ; aucune valeur client ne sélectionne modèle, profil ou session.
4. `POST` construit explicitement le corps OpenWebUI : consigne de langue
   serveur, messages validés, modèle serveur, plafond de sortie et métadonnées
   créées côté serveur. La réponse SSE (flux d'événements serveur) est convertie
   en texte borné ; les traces conservent le contrat existant.
5. Le quota IP et le budget sont des contrôles externes documentés dans
   [l'étude support](support-chatbot-study.md#contrôles-de-budget-quotas-arrêt-et-traçabilité-28112026).
   Ces tests n'en attestent pas le déploiement.

## Frontière OWNER constatée, non supposée

La route actuelle est **publique** : elle ne valide pas une session OWNER ou
un scope de laboratoire. Elle ne propose pas non plus de branche V3 autorisée.
Un cookie, un en-tête `X-Role: OWNER` ou un identifiant de laboratoire envoyé
par le client ne lui confère donc aucun droit supplémentaire. L'authentification
OIDC du site ne constitue pas à elle seule une autorisation de démonstration.
Le contrôle OWNER/scope/backend décrit dans la conception OpenSpec reste à
implémenter et à recevoir dans une tâche distincte autorisée (1.2/1.3).

## Contrats négatifs

- Les profils `baseline`, `guarded` et `hardened`, en FR et EN, injectés par
  corps, URL et en-têtes ne sont ni activés ni propagés vers OpenWebUI.
- Le champ modèle et les métadonnées de laboratoire clients sont ignorés ;
  le modèle normal et la consigne serveur demeurent. Le support public valide
  répond normalement : refus du profil ne signifie pas rejet HTTP du message.
- Turnstile configuré, kill switch et absence d'identifiants serveur refusent
  avant appel modèle même avec un profil client.

Aucune anomalie fonctionnelle n'a été reproduite : il s'agit de nouveaux tests
de non-régression de l'implémentation existante, pas d'un correctif runtime.
Les cas positifs OWNER, contrôle de sortie V3 et reçu Langfuse restent NOT_RUN.
La tâche 1.4 reste une recette distincte, sans achat ni activation implicite.
