# Conception — Qualité et parité du moteur agent

## Contexte et décision

Corrections A1 intégrées et CI historique verte ; #388 est CLOSED depuis la vérification du 23/12 ; réception complète de parité Bababou encore ouverte. Moteur natif triage codé, migration commune non reçue.

Garder A1 avant A8 ; moteur OpenClaw canonique, extension Site, gates locales et Draft ; aucun retrait prématuré.

## Réception et retour arrière

Réutiliser les scripts, contrats et gates natifs. Preuve au SHA exact, UTC, environnement, périmètre et résultat attendu/réel. Aucun apply, activation, changement de droits, rotation de secret, scan connecté ou dépense supplémentaire implicite. Ne pas clôturer sur le seul merge ; conserver NOT_RUN et blocages. Tout changement réel suit le runbook revu, l'autorisation opérateur et le rollback.

## Déclinaison PT-01/R2 — contrat consommateur

A8 doit recevoir le routage commun sans réintroduire les défauts de triage corrigés en A1 ni diverger de Bababou. L'extension Site et `scripts/agent-pass-triage.py` sont l'oracle local temporaire. Préserver A1 → A3 → A4/A7 → A2 → A8 → SEC → A9 → A6, A5 différé, CODE_READY/RUNTIME_WAIT ; exposer des faits et gates, aucun routeur local. Comparer les fixtures avec Bababou via `policies/sites/common.json` et `just site-parity` côté OpenClaw, sans synchroniser de contenu propre aux sites. FORMAT via outils natifs, DOC seulement docs autorisées sans contenu OWNER ni policy, CODE y compris UI/test/CI. Gates Node 24, `npm run quality:agent:publish` et preuves exact HEAD, sécurité, a11y, SEO, 404/noindex, Preview conditionnel ; un Preview absent est NOT_RUN.

Le [contrat canonique](https://github.com/AlbanAndrieu/nabla-openclaw/blob/master/openspec/changes/complete-factory-pass-triage/design.md) définit les files maintenance/livraison, les routes et reçus. Parité sur fixtures avant intégration du protocole ; les tâches dépendantes restent en attente jusqu'au contrat commun revu. Sans accès, aucun SSH, aucune demande à l'opérateur et aucune fermeture de recette. Ne retirer les chemins natifs qu'après preuve PT-01.

## CI Dependabot — contexte de credentials et preuve réelle (01/01/2027)

Conserver `pull_request`, sans basculer vers `pull_request_target` avec code candidat. Le smoke public utilise le secret existant quand disponible ; pour Dependabot uniquement, absence de secret signifie visite anonyme du même origin canonique, avec échec sur challenge, erreur ou SHA non conforme. Le fichier Git du SHA déployé conserve son nom CLI et son helper ESM ; vérifier les marqueurs de preuve JSON/deployment et fin effective avant toute réussite, sans modifier la logique déployée. Le post-deploy smoke authentifié reste inchangé.

L'auto-merge natif patch/minor est une automatisation optionnelle, pas une gate sécurité. Vérifier présence de credentials, auteur et HEAD vivants, fichiers racine de dépendances uniquement et commits vérifiés du bot avant de créer le token App. La PR de correction avec des changements manuels demeure NOT_ARMED ; les permissions du GITHUB_TOKEN restent en lecture pour ce workflow. Ne pas copier la clé privée release dans les secrets Dependabot, ne pas introduire d'exception WAF ni désactiver Preview/SAST/DAST. En l'absence de preuve runtime, consigner le blocage exact au lieu de déclarer PASS.
