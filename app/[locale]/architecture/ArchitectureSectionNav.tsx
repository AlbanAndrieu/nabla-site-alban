import styles from "./ArchitectureSectionNav.module.css";

export default function ArchitectureSectionNav({
	locale,
}: Readonly<{ locale: string }>) {
	const french = locale === "fr";
	const items = french
		? [
				["architecture-overview", "Vue d’ensemble"],
				["service-impact-inspector", "Impact & cause racine"],
				["critical-dependency-hierarchy", "Dépendances critiques"],
				["architecture-c4", "Diagrammes C4"],
				["service-architecture-explorer", "Topologie services"],
				["homelab-network-ingress-paths", "Réseau & ingress"],
				["architecture-principles", "Principes d’architecture"],
			]
		: [
				["architecture-overview", "Overview"],
				["service-impact-inspector", "Impact & root cause"],
				["critical-dependency-hierarchy", "Critical dependencies"],
				["architecture-c4", "C4 diagrams"],
				["service-architecture-explorer", "Service topology"],
				["homelab-network-ingress-paths", "Network & ingress"],
				["architecture-principles", "Architecture principles"],
			];

	return (
		<nav
			className={styles.nav}
			aria-label={
				french ? "Sections de l’architecture" : "Architecture sections"
			}
		>
			<div className={styles.links}>
				{items.map(([id, label]) => (
					<a href={`#${id}`} key={id}>
						{label}
					</a>
				))}
			</div>
		</nav>
	);
}
