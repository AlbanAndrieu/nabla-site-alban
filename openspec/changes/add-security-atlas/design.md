# Conception

Les données publiques proviennent des deux exports stables annoncés dans
[llms.txt](https://security.atlases.dev/llms.txt). Pas de scraper HTML ni de
dépendance à la structure interne Astro. Les instantanés sont produits hors
ligne de Next.js, validés, limités en taille et revus dans Git. Les liens
sont des HTTPS ; aucun HTML distant n'est exécuté.

La page statique respecte les routes FR/EN et le catalogue SEO. Les filtres
et la pagination s'exécutent côté client sans appel réseau. La date de
révision et l'attribution sont visibles. La documentation d'une capacité
n'est pas une mesure d'efficacité ni une preuve de déploiement.

L'index ne donne pas les licences de chaque outil spécialisé. Les licences
des plateformes peuvent être mixtes ; vérifier la fiche originale. Les
critères, scores, prix, glossaire déjà couvert et sources détaillées restent
accessibles chez l'éditeur ; leur intégration structurée éventuelle fera
l'objet d'une tranche distincte.

Retour arrière : restaurer le précédent instantané ou annuler la PR.
Aucune activation, collecte de secrets ou dépense supplémentaire implicite.

## Résilience et modèles IA

Les quatre Atlas sont archivés en FR/EN, par membres gzip contrôlés via un
manifeste SHA-256. La restauration reconstruit les JSON à l'octet près.
La projection Security est hors ligne par défaut. La collecte est explicite,
limitée et validée avant écriture ; aucun changement de licence implicite.

Forecast utilise des exports JSON paginés et des générations distinctes pour
le catalogue et les benchmarks. Une projection éditoriale recense les modèles
Cyber explicites et les compléments sourcés chez les éditeurs ; les scores
numériques et corpus ne sont pas recopiés faute de licence uniforme.

## Sous-page de modèles cyber

La matrice est une représentation éditoriale à quatre quadrants, non affiliée
à Gartner. L'abscisse compte les domaines documentés (seuil 4/6), l'ordonnée
les domaines évalués (seuil 2/6). Le radar a deux anneaux de niveau de preuve
(déclaration, évaluation rapportée) ; les données inconnues sont omises, jamais
converties en zéro. Une évaluation éditeur, une évaluation indépendante et un
système agentique ne sont pas comparables sans protocole identique.
Les poids téléchargeables sous conditions distinctes et les poids sous licence
permissive sont filtrables séparément. Tout est versionné et statique hors ligne.

## CB-04 — Résultats mesurés CyberBench

FastAPI est propriétaire du corpus de 120 cas, des métriques et du schéma
`cyberbench-public/v1` (changement `add-cyberbench`), Compose de la
plateforme et Workstation des mesures. Site consomme seulement un instantané
JSON public synthétique explicitement revu et versionné dans Git, sans
appel LLM, réseau, OWNER, LAN ou collecte à la visite. Le schéma producteur
reste canonique ; vérifier version, allowlist, provenance et intégrité, comptes,
unités, répétitions, statut et nulls avant remplacement atomique ; conserver
le dernier instantané valide daté si export inaccessible ou refusé. Aucun
prompt, log, identifiant d'actif, coût privé ou trace Langfuse publié. Limiter
taille et cardinalité, données textuelles rendues comme texte.

Conserver distinctes la vue documentaire actuelle et une vue « CyberBench
Homelab » mesurée. Avant qualification : état non évalué, aucun score zéro
ou fictif. La vue mesurée permet filtre par licence, modèle, révision,
quantification, domaine et protocole. Matrice à quatre quadrants originale
(non Gartner officiel) : proposer axe exactitude (%) et axe efficacité
(tokens/s, même backend et profil de mesure, seuils documentés par lot
avant comparaison). Aucun point si mesure absente ou configuration non
comparable ; présenter les échecs de sécurité et lots incomplets séparément,
sans classement par moyenne. Le radar mesuré présente les huit domaines
CyberBench dans une échelle commune d'exactitude, avec nombres évalués et
abstentions ; ne pas assimiler aux six axes de preuve documentaire. Afficher
tableau métriques, seuils, statut, n, date, modèle/révision/quantification,
lien public vers protocole et limites du corpus. Les références benchmarks
tiers restent séparées : pas de conversion/amalgame de leurs scores.
Accessibilité mobile 320/390 px, FR/EN et alternative tabulaire, navigation,
SEO, recherche statique par copie éditoriale ; exclure toute donnée privée
de l'index. Tests hors ligne sur export fictif explicite, absent, invalide
et partiel ; réception Preview réelle seulement après preuve.
