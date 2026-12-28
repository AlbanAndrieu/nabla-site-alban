# Proposition — Atlas de cybersécurité

## Why

SEC-08 : prolonger la référence et le flux RSS introduits par #422 en
intégrant le catalogue ouvert Atlas AI Security à la rubrique Sécurité.

## What Changes

- Importer une projection FR/EN des JSON officiels sous CC BY 4.0.
- Exposer une page statique dédiée avec un catalogue filtrable, les concepts
  et la provenance datée ; ne pas recopier le code ou les logos.
- CB-04 (P1) : afficher les résultats synthétiques CyberBench mesurés et revus, distincts des preuves documentaires, dans la matrice, le radar et le tableau FR/EN ; conserver le JSON valide hors ligne.
- Préserver l'inventaire Homelab, les données OWNER et les flux existants.

## Capabilities

### New Capabilities

- `security-atlas` : référentiel public des concepts et outils de sécurité.

### Modified Capabilities

Aucune.

## Impact

Site Alban uniquement, priorité SEC. CB-04 dépend du contrat de projection publique FastAPI CB-01/05, de la qualification Workstation CB-03 et de la revue. Aucun scan ni déploiement homelab.
