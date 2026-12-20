# Conception

## Context

Ordre global inchangé : H17 → H05 → H13 → H10 → H16 → H04 → H19 → H18. Préparation hors ligne possible; aucune activation sans autorisation et preuve d'isolation. ZAP/Nuclei restent les références. Cibles synthétiques explicitement autorisées uniquement. Aucun secret réel, accès aux données privées ou exposition WAN. Statuts CODED/TESTED/DEPLOYED/ACCEPTED distincts.

## Goals / Non-Goals

Consommer uniquement la projection FastAPI autorisée; afficher couverture, résultats validés, coût, durée et fraîcheur; distinguer NOT_RUN, DENIED et résultats observés; aucune preuve sensible ni endpoint opérateur public.

## Decisions

Contrat FastAPI commun; infrastructure Compose; worker workstation; projection privée Site. Réutiliser les contrôles AISEC et H13 existants. Échec fermé, limites de ressources et arrêt opérateur. Les preuves portent SHA, date UTC, environnement, scope, résultat et rollback.

## Risks / Trade-offs

Coût, faux positifs, capacité GPU et disponibilité des modèles à mesurer. Aucun résultat supposé.
