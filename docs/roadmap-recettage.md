# File de réception Workstation

Les tests locaux ne prouvent ni déploiement ni réception métier. Cette file décrit les preuves à recevoir si l'accès autorisé devient disponible : elle ne demande aucune action au propriétaire. Une réception impossible reste NOT_RUN, hors file des passes de code ; reprendre seulement sur preuve nouvelle, jamais via SSH supposé, en-têtes LAN simulés ou relance payante.

| Item | Fiche | État | Responsable / déclencheur |
| --- | --- | --- | --- |
| A1 | [Parité qualité](recettes/a1.md) (`docs/recettes/a1.md`) | Parité branches #455 rapportée 0 écart ; réception complète NOT_RUN, Preview Playwright rouge sur `2e33ba5` | Mainteneur des sites, SHAs candidats disponibles sur Workstation |
| A3 | [Scans et import](recettes/a3.md) (`docs/recettes/a3.md`) | Nuclei 21/12 PASS ; import privé NOT_RUN ; ZAP Preview sans rapport sur `2e33ba5`, nouvelle version NOT_RUN | Mainteneur infra, artefacts planifiés disponibles |
| A4 | [Usage Vercel](recettes/a4.md) (`docs/recettes/a4.md`) | CLOSED : mesures agrégées projet avant/après #385, reçues le 23/12 ; routes individuelles non mesurées (A7) | Mainteneur Site, surveillance FinOps habituelle |
| A4/A7 | [Rendu et performance par route](recettes/a7.md) (`docs/recettes/a7.md`) | A4 CLOSED ; 28 contrats locaux PASS le 25/12 ; A7 navigateur et mesures par route NOT_RUN | Mainteneur Site, candidat et mesures comparables disponibles |
| A2 | [Catalogue V2](recettes/a2.md) (`docs/recettes/a2.md`) | S1–S7 tranches fusionnées ; NOT_RUN : versions déployées, audit SHA et accès OWNER/LAN | Mainteneurs Site/FastAPI/Compose, versions candidates accessibles |
| A8 | [Parité PT-01](recettes/a8.md) (`docs/recettes/a8.md`) | 35 contrats Python et 4 contrats Node de portée/404 PASS le 30/12 ; NOT_RUN : adaptateur commun, routes FORMAT/DOC/CODE et métriques PT-01 ; #428/#430/#432/#433/#444 fusionnées | Mainteneurs Site/OpenClaw, versions compatibles après revue |
| SEC | [Portail et FreshRSS](recettes/sec.md) (`docs/recettes/sec.md`) | 21 contrats locaux et rss:check PASS le 30/12 ; réception NOT_RUN : SHAs déployés, preuve H21 et import privé absents | Mainteneurs Site/FastAPI/Compose, candidats déployés et preuves reçues |
| A9 | [Support FR/EN](recettes/a9.md) (`docs/recettes/a9.md`) | 34 tests locaux PASS le 30/12 ; réception NOT_RUN : budget, SHA candidat et traces privées absents | Propriétaire et mainteneur support/Compose, budget et candidat reçus |
| A6 | [Navigation et accessibilité](recettes/a6.md) (`docs/recettes/a6.md`) | 10 contrats locaux PASS le 30/12 ; réception NOT_RUN : navigateur, SHA déployé et matériel absents | Mainteneur Site et propriétaire, candidat et Workstation disponibles |
| SEO-CHATGPT | [Business Hub](recettes/seo-chatgpt.md) (`docs/recettes/seo-chatgpt.md`) | NOT_RUN : SHA servi, profil privé et statistiques absents | Propriétaire, candidat et accès Business Hub reçus |

| UX-01 | [Dialogue de recherche](recettes/ux-01.md) (`docs/recettes/ux-01.md`) | 15 contrats locaux et typecheck PASS ; navigateur/Preview NOT_RUN | Mainteneur Site, candidat et navigateur Workstation disponibles |
