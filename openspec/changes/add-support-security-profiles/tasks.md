# Tâches — AI Security Lab V3

## 1. Mise en œuvre et réception

- [x] 1.1 Cartographier la route existante et son autorisation OWNER ; tester l'injection de profil public niée. Preuve hors ligne le 30/12 : [cartographie](../../../docs/support-security-profile-map.md), neuf contrats `unit-tests/supportSecurityProfiles.test.ts` PASS ; route publique sans branche OWNER/V3, aucun accès accordé.
- [ ] 1.2 Ajouter le sélecteur de profil exclusivement serveur et scoped à la session ; préserver le contrat normal et les limites.
- [ ] 1.3 Brancher les décisions synthétiques MCP/LiteLLM sur le support existant et tester le garde avant SSE.
- [ ] 1.4 [A9/H12] Recetter FR/EN, hors sujet, repli humain, Turnstile, quota IP, kill switch, citations et rétention ; corrélation agrégée LiteLLM/OpenWebUI/Langfuse ; aucun changement de configuration publique. Prompt v8 et repli historique déjà codés/testés, preuves déployées à refaire uniquement si manquantes.

La roadmap conserve priorité, état et preuve ; ce fichier est le backlog détaillé du lot. Une case cochée ne prouve pas un déploiement.
