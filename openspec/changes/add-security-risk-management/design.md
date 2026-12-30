## Context

Le cycle CTEM existant conserve ses cinq étapes et ses outils déclaratifs.
Le registre des risques est présenté comme un processus de décision, non
comme un nouveau stockage ni une mesure effective du homelab.

## Goals / Non-Goals

**Objectifs** : lisibilité mobile, contenu accessible, parité FR/EN,
navigation réciproque, signaux contextualisés et références primaires.

**Hors périmètre** : scoring automatique d'actifs réels, acceptation
automatique, inventaire privé, scans, SSR dynamique, dépendances externes.

## Decisions

- Réutiliser les primitives de pages sécurité et les tokens de thème.
  La matrice sémantique 5 × 5 est la visualisation principale ; chaque cellule
  contient le nombre et le libellé, indépendamment de la couleur.
- Échelle ordinale illustrative : 1–4 faible, 5–9 modéré, 10–16 élevé,
  17–25 critique. Aucun seuil n'est normatif ; inconnue n'est jamais zéro.
- Les exemples et textes sont statiques ; le calcul déterministe n'utilise
  aucun service. L'index SEO et de recherche provient du catalogue canonique.
- Séparer risque inhérent, actuel, résiduel et cible ; toute baisse de risque
  est conditionnée à des preuves de l'efficacité des contrôles.

## Risks / Trade-offs

- [La matrice peut donner une illusion de précision] → annoncer les échelles
  ordinales, le caractère fictif, les critères et limites à faire approuver.
- [Tableau large sur mobile] → défilement horizontal local, libellé accessible,
  contrôle navigateur à 320 px et contrôle axe.
- [Vocabulaire variable entre référentiels] → définitions pédagogiques,
  références ANSSI, NIST, FIRST et CISA sans prétention de conformité.
