# Réception SEO-CHATGPT — découvrabilité et Business Hub

## Item

SEO-CHATGPT : code existant, deux contrats locaux PASS le 23/12 ; aucun nouveau
traceur, aucune preuve d'indexation réelle déduite.

## Préconditions

SHA public réellement servi, Workstation avec accès Business Hub du propriétaire.
Ne pas récupérer, publier ou inventer une valeur TXT de vérification. Cette fiche
n'autorise aucune modification DNS, WAF ou publication publique.

## Commandes

```bash
git rev-parse HEAD
node --import tsx --test unit-tests/chatgptDiscovery.test.ts
```

Sur Workstation, suivre [le runbook Business Hub](../chatgpt-business-hub.md) :
consulter le profil existant et son statut ; vérifier robots.txt, sitemap et
canonical FR/EN du SHA servi. Si une association ou preuve DNS est demandée,
réserver l'action au propriétaire selon la procédure Compose autorisée, sans
valeur sensible dans le reçu. Consulter les événements de robot réellement
observés ; un User-Agent simulé n'est pas une preuve d'accès OpenAI.

## Critères d'acceptation

- Profil public canonique `https://www.albanandrieu.com/`, FR/EN cohérents.
- OAI-SearchBot distinct de GPTBot et ChatGPT-User ; règles OWNER inchangées.
- Association réelle vérifiée séparément de la présence d'un TXT.
- Insights et Analytics uniquement agrégés sur une fenêtre explicite ; absence
  de données distincte de zéro, aucune corrélation individuelle.
- Aucun assouplissement global WAF ni intégration privée non documentée.

## Reçu

NOT_RUN : SHA déployé, profil privé Business Hub et statistiques non reçus.
Responsable : propriétaire ; déclencheur : candidat servi et accès autorisé.
La partie navigation commune reste dans [A6](a6.md), sans dupliquer sa recette.
