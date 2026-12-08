# ChatGPT Business Hub — présence publique et réception

**CODED** : politique de crawl dédiée à OAI-SearchBot, URL canonique du profil
Person FR/EN. **NOT_RUN** : association Business Hub, vérification DNS,
recette de production et statistiques. Le site n’embarque pas le tableau de bord
privé Insights, aucun identifiant de profil, token ou nouveau traceur.

## Relier le profil existant

1. Dans [Business Hub](https://chatgpt.com/business-hub), ouvrir le profil
   existant avec le compte autorisé. Vérifier son URL publique :
   `https://www.albanandrieu.com/`. Mettre à jour uniquement si nécessaire.
2. Examiner le statut de vérification. Si déjà vérifié, ne rien modifier au DNS.
   Si ChatGPT propose la méthode domaine du site, copier exactement le nom/host,
   le type TXT et la valeur affichés. Ne pas deviner le nom ni réutiliser un TXT
   d’une autre intégration OpenAI.
3. Si nécessaire, gérer le TXT dans
   [nabla-compose/terraform/cloudflare](https://github.com/AlbanAndrieu/nabla-compose/tree/master/terraform/cloudflare),
   zone `albanandrieu.com` (et non `albandrieu.com` du homelab).
   Inventorier d’abord le TXT exact : adopter un enregistrement existant plutôt
   que le dupliquer. Fournir la valeur par les mécanismes de configuration
   protégés de Compose, sans valeur en Git, logs ou capture d’écran.
   Examiner le plan OpenTofu avant application autorisée ; aucune destruction
   ou modification d’autres TXT, CNAME, règles WAF ou tunnels.
4. Après propagation, contrôler localement la réponse TXT du nom exact
   (`dig +short TXT "$CHATGPT_VERIFICATION_HOST"`) sans publier la sortie.
   Cliquer sur Verify domain dans Business Hub. Si le host ou la valeur
   manquent, laisser le DNS inchangé et contacter le support OpenAI ; ne pas
   confondre présence DNS et validation terminée. Suivre Persona si demandé.

## Découvrabilité sans dérogation à la sécurité

OAI-SearchBot est le robot de recherche, distinct de GPTBot (entraînement) et
ChatGPT-User (actions demandées par l’utilisateur). La politique GPTBot existante
reste inchangée. Les restrictions robots ne remplacent jamais l’authentification,
la politique OWNER, la protection des API ou le WAF.

Sur le SHA déployé, vérifier le robots.txt, sitemap, canonicals FR/EN et les
pages publiques depuis les prévisualisations et la production. Vérifier aussi
les événements Cloudflare/Vercel du robot réel ; un curl avec User-Agent
simulé ne prouve pas l’accès depuis les IP OpenAI. Si un blocage est constaté,
examiner les IP publiées et limiter les corrections aux requêtes vérifiées
vers les pages publiques ; ne jamais désactiver globalement le WAF.

## Mesure

Dans Insights du profil, relever mentions, clics et thèmes agrégés sur la
fenêtre affichée. Dans Vercel Web Analytics (déjà présent), examiner
les referrers chatgpt.com et pages d’entrée sur la même fenêtre. Les
métriques ne sont pas directement équivalentes ; ne pas chercher à rapprocher
des visiteurs individuels. Une statistique absente n’est pas un zéro.
Aucune intégration d’API ou iframe Insights non documentée.

## Sources officielles

- [Configuration et vérification Business Hub](https://help.openai.com/en/articles/20001635-setting-up-your-business-on-chatgpt)
- [Robots OpenAI](https://developers.openai.com/api/docs/bots)
