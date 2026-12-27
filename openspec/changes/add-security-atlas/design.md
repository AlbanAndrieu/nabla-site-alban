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
