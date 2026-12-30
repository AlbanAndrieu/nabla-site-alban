# Passe du 25 décembre 2026 — A1 / Draft #458

## Objectif et correction

Rétablir le contrôle prioritaire de la Draft #458 avant un nouvel item de roadmap.
Le run Pre-commit `51690031297` échoue à l'étape de contrôle canonique.
`npm run quality:agent:fix` reproduit une modification déterministe de
`unit-tests/test_agent_pass_triage.py`, puis converge : les deux arguments de
l'assertion restent identiques, seule leur disposition est corrigée.
Les 31 tests Python du triage et les 6 contrats Node de normalisation ZAP passent.
Le `ResourceWarning` de la suite Python est préexistant ; aucun échec de test.

## Dépendances de réception

| Item | Classe | Blocage | Fiche de recette ou question |
| --- | --- | --- | --- |
| A1 | RUNTIME | CI du nouveau candidat et réception Preview NOT_RUN au moment de l'édition ; aucun déploiement effectué | docs/recettes/a1.md |
| A3 | RUNTIME | Import privé et réception réelle des scanners NOT_RUN : accès privé indisponible | docs/recettes/a3.md |
| A4/A7 | RUNTIME | A4 CLOSED ; A7 navigateur et attribution par route NOT_RUN : candidat et mesures comparables indisponibles | docs/recettes/a7.md |
| A2/S1–S7 | RUNTIME | Réception OWNER/SERVICE et mesures S7 NOT_RUN : versions déployées et environnement comparable indisponibles ; les deux scripts candidats ont des consommateurs locaux | docs/recettes/a2.md |

| A8 | RUNTIME | Comparaison commune FORMAT/DOC/CODE et mesures PT-01 NOT_RUN : adaptateur/version compatible non reçus ; contrats locaux PASS le 30/12, aucun wrapper retiré | docs/recettes/a8.md |

| UX-02 | DEPENDENCY | UX-01 non livré sur master : `git merge-base --is-ancestor f96e1caf origin/master` retourne 1 le 30/12 ; même en-tête, ordre séquentiel explicite | openspec/changes/add-site-profile-menu/tasks.md |
| UX-01 | RUNTIME | Dialogue et 15 contrats locaux PASS le 30/12 ; navigateur/Preview NOT_RUN : Workstation indisponible | docs/recettes/ux-01.md |
| A6 | RUNTIME | Réception navigateur, SHA déployé et matériel NOT_RUN : Workstation indisponible ; dix contrats locaux PASS le 30/12 | docs/recettes/a6.md |
| A9 | RUNTIME | Réception 1.4 NOT_RUN : budget opérationnel, SHA déployé et traces privées absents ; 1.1 vérifiée hors ligne, 1.2/1.3 hors périmètre OWNER autorisé | docs/recettes/a9.md |
| SEC | RUNTIME | CTID/FreshRSS NOT_RUN : SHAs déployés, preuve H21 et accès privé absents ; 21 contrats locaux et rss:check PASS le 30/12 | docs/recettes/sec.md |
| SEC / UX | RUNTIME | CTID/FreshRSS et WebMCP réel NOT_RUN (producteurs absents) ; dialogue UX-01 CODED/TESTED, navigateur/Preview NOT_RUN (Workstation indisponible) | docs/recettes/sec.md ; docs/recettes/ux-01.md |

## Consolidation

1. Statuts et preuves : distinguer le contrôle local corrigé du contrôle distant encore non reçu ; garder A1 et A3 en attente de réception.
2. Doublons : la vue ZAP normalisée de #458 n'est plus proposée comme nouveau code ; les formats producteurs restent distincts.
3. A4/A7 : part code historique vérifiée par 28 contrats locaux PASS ; fiche A7 distincte pour ne pas rouvrir A4 ni dupliquer ses preuves. Aucun retrait CSS sans mesure représentative.
4. A2/S1–S7 : catalogue V2 et 5 tests d'inventaire PASS ; imports et commandes just prouvent que les deux candidats doivent rester. Preuves dans la roadmap homelab, recette A2 réutilisée plutôt que dupliquée.
5. Priorité : A1 avant tout nouveau lot. Aucun workflow ni contrôle de sécurité modifié. Optimisation de performance non entreprise : correction de formatage sans coût applicatif mesurable ; A4 conserve les mesures via sa recette.

6. A8 (30/12) : reprise des seules Draft confirmées, lecture pure de roadmap extraite et contrats locaux vérifiés ; réutilisation de la fiche A8 existante. Aucune réimplémentation des routes communes ni gain de performance revendiqué. Mainteneurs Site/OpenClaw : reprendre la comparaison lorsque les versions compatibles sont reçues.

## Limite du diagnostic distant

Le téléchargement du journal GitHub redirige vers un stockage refusé par le
proxy (403). Aucun contournement ni relance payante : la reproduction locale
utilise les hooks verrouillés du dépôt. Le résultat de publication exact sera
consigné dans la Draft ; ce fichier n'atteste ni L3 ni CI verte par anticipation.

## Réexamen SEC — 30 décembre

Les 21 contrats CTID/FreshRSS et `npm run rss:check` passent sur le candidat.
Inspection de `lib/server/freshRssPublic.ts` et `lib/server/rssRelevancePublic.ts` :
publication fermée sans opt-in, abonnements limités au registre canonique,
classification optionnelle validée avant jointure ; aucun appel LLM ajouté.
La fiche SEC existante est conservée, sans dupliquer les tâches OpenSpec ni
cocher leur réception. SEC est parqué séparément de UX pour que son reçu absent
ne masque pas A9, prochain lot de code. Aucun gain de performance revendiqué :
les mesures de fraîcheur nécessitent les producteurs réellement déployés.

## Consolidation A9 — 30 décembre

Tâche 1.1 cartographiée et testée : neuf nouveaux contrats négatifs, 34 tests
support PASS. La route publique ne contient pas d’autorisation OWNER/V3 :
aucune branche positive ni nouveau droit ajouté. OpenSpec reste le backlog
détaillé ; 1.2/1.3 hors périmètre, 1.4 dans la fiche A9 existante.
Les preuves historiques ne sont pas rejouées comme réalisations. Priorité
suivante : A6 selon le moteur ; ni activation ni mesure de performance sans
environnement de réception. Mainteneur support : reprendre sur candidat et
preuves autorisées, sans solliciter d’opération pendant cette passe.

## Consolidation A6 — 30 décembre

Dix contrats hors ligne de clavier, mouvement réduit, navigation, locale et
404 PASS ; fiche A6 réutilisée sans cocher la réception OpenSpec. Les assertions
locales ne mesurent ni contraste réel ni débordement navigateur. Aucun code
applicatif modifié et aucune fausse validation WCAG. Réception au SHA servi
réservée au mainteneur Site lorsque Workstation et candidat sont disponibles.

## Consolidation UX-01 — 30 décembre

Les 15 contrats du dialogue, de la recherche pure et de l’en-tête passent
à nouveau ; inspection de `SiteSearch.tsx` : requête index sans saisie,
chargement à l’ouverture, délai borné et retour du focus. Aucun nouveau
correctif ni gain de performance inventé. La gate L3 locale PASS de cette
Draft est distincte de la tâche navigateur 2.3, toujours ouverte. Fiche
UX-01 existante conservée, parquée séparément de SEC pour éviter les doublons.

## Dépendance UX-02 — 30 décembre

La conception et les tâches ont été relues ; aucun code ni contrôle d’accès
modifié. La roadmap exige UX-01 livré avant UX-02 sur le même en-tête.
La Draft #463 porte toujours UX-01 ; `origin/master` est `229e73c8` et ne
contient pas son commit. Coder reprend 1.1 après livraison revue de UX-01,
sans demander ni exécuter une fusion dans cette passe. Ceci est une dépendance
de livraison, pas une panne runtime ni une réception exécutée.
