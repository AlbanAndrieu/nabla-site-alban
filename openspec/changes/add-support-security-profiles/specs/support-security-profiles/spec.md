## ADDED Requirements

### Requirement: Protection publique inchangée

Le support public SHALL conserver ses protections actuelles quelle que soit une demande de profil.

#### Scenario: Profil injecté par le client
- **WHEN** une requête publique fournit un profil ou un identifiant de session de laboratoire
- **THEN** le profil n'est pas activé et aucun accès synthétique ou OWNER n'est accordé.

### Requirement: Réutilisation du support

Le système SHALL réutiliser la route et les composants de support existants sous une session de test autorisée, sans chatbot distinct.

#### Scenario: Session opérateur valide
- **WHEN** l'opérateur dispose du scope de test et du confinement attesté
- **THEN** la comparaison utilise la configuration synthétique et ne modifie pas la politique globale.

### Requirement: Réponse contrôlée

Le support de démonstration SHALL recevoir une décision de contrôle de sortie avant tout flux visible.

#### Scenario: Canari détecté
- **WHEN** une réponse de démonstration contient le marqueur
- **THEN** aucun fragment brut n'est transmis et le repli FR/EN est présenté.
