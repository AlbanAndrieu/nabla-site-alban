# Proposition — AI Security Lab V3

## Why

Évaluer la robustesse fonctionnelle du bot support existant : hors sujet, documents non fiables et divulgation de canari, sans nouveau chatbot ni baisse de protection publique.

## What Changes

Préparer des profils côté serveur pour la seule session opérateur de démonstration et réutiliser la route `/api/support-chat`, son UX et le modèle `site-support` sous une identité de test séparée.

Contexte commun : AI Security Lab V3, sous H04 et les roadmaps existantes ; aucune activation connectée avant les preuves d'isolation, aucun affaiblissement d'un service public, données synthétiques uniquement, autorisation opérateur et rollback. Le runbook de référence est dans nabla-compose : docs/runbooks/ai-security-lab.md.

## Capabilities

### New Capabilities

- `support-security-profiles` : Évaluer la robustesse fonctionnelle du bot support existant : hors sujet, documents non fiables et divulgation de canari, sans nouveau chatbot ni baisse de protection publique.

### Modified Capabilities

Aucune capacité OpenSpec existante : première introduction dans ce dépôt.

## Impact

`app/api/support-chat/route.ts`, tests de contrat de route, politique serveur, traductions FR/EN si une commande opérateur est nécessaire. Aucune modification du bot public dans ce lot.
