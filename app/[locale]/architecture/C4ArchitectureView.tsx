"use client";

import {
	Background,
	Controls,
	type Edge,
	type Node,
	ReactFlow,
} from "@xyflow/react";
import { useMemo, useState } from "react";
import "@xyflow/react/dist/style.css";
import type { HomelabServicesCatalog } from "@/lib/homelabServices";
import type { ServiceTopology } from "@/lib/serviceTopology";
import styles from "./C4ArchitectureView.module.css";
import {
	type C4Item,
	type C4Level,
	c4NodeRelations,
	projectC4Topology,
} from "./c4ArchitectureModel";

type Props = {
	locale: string;
	topology: ServiceTopology;
	catalog: HomelabServicesCatalog;
	readOnly: boolean;
};

function position(item: C4Item, index: number, level: C4Level) {
	if (level === "context") {
		const coords: Record<string, { x: number; y: number }> = {
			operator: { x: 0, y: 50 },
			visitor: { x: 0, y: 270 },
			nabla: { x: 360, y: 160 },
			github: { x: 720, y: 20 },
			vercel: { x: 720, y: 180 },
			cloudflare: { x: 720, y: 340 },
		};
		return coords[item.id] ?? { x: 0, y: 0 };
	}
	return { x: (index % 4) * 285, y: Math.floor(index / 4) * 185 };
}

export default function C4ArchitectureView({
	locale,
	topology,
	catalog,
	readOnly,
}: Readonly<Props>) {
	const french = locale === "fr";
	const [level, setLevel] = useState<C4Level>("context");
	const [selectedId, setSelectedId] = useState<string | null>(null);
	const projection = useMemo(() => {
		const lifecycle = new Map(
			catalog.services.map((service) => [
				service.entityRef,
				service.operationalState,
			]),
		);
		const matchingRevision =
			catalog.catalogRevision === topology.catalogRevision;
		return projectC4Topology(
			{
				...topology,
				nodes: topology.nodes.map((node) => ({
					...node,
					operationalState: matchingRevision
						? lifecycle.get(node.id)
						: undefined,
				})),
			},
			level,
		);
	}, [catalog, topology, level]);
	const selected = projection.nodes.find((node) => node.id === selectedId);
	const related = selected ? c4NodeRelations(projection, selected.id) : [];
	const nodes = useMemo<Node[]>(
		() =>
			projection.nodes.map((item, index) => ({
				id: item.id,
				position: position(item, index, level),
				draggable: false,
				selectable: true,
				data: {
					label: (
						<div className={styles.nodeContent}>
							<strong>{item.label}</strong>
							<small>{item.description}</small>
						</div>
					),
				},
				style: {
					width: 225,
					minHeight: 85,
					borderRadius: 12,
					background:
						item.role === "person"
							? "#164e63"
							: item.role === "system"
								? "#1e40af"
								: "#172b4d",
					border:
						item.id === selectedId
							? "3px solid #fbbf24"
							: item.role === "system"
								? "2px solid #7dd3fc"
								: "1px solid #64748b",
					color: "#f8fafc",
				},
			})),
		[projection.nodes, level, selectedId],
	);
	const edges = useMemo<Edge[]>(
		() =>
			projection.links.map((link) => ({
				id: link.id,
				source: link.source,
				target: link.target,
				type: "smoothstep",
				label: link.label,
				style: {
					stroke:
						selectedId &&
						(link.source === selectedId || link.target === selectedId)
							? "#fbbf24"
							: "#7dd3fc",
					strokeWidth:
						selectedId &&
						(link.source === selectedId || link.target === selectedId)
							? 3
							: 1.6,
				},
				labelStyle: { fill: "#e2e8f0", fontSize: 11 },
				labelBgStyle: { fill: "#0f172a", fillOpacity: 0.94 },
				labelBgPadding: [5, 3],
				labelBgBorderRadius: 4,
			})),
		[projection.links, selectedId],
	);

	return (
		<section
			id="architecture-c4-diagram"
			className={styles.section}
			aria-labelledby="architecture-c4-title"
			data-c4-view={level}
		>
			<header className={styles.header}>
				<div>
					<h2 id="architecture-c4-title">
						{french ? "Architecture C4" : "C4 architecture"}
					</h2>
					<p>
						{french
							? "Services critiques et composants d’infrastructure déclarés."
							: "Declared critical services and infrastructure components."}
					</p>
				</div>
				<div
					className={styles.switcher}
					role="group"
					aria-label={french ? "Niveau C4" : "C4 level"}
				>
					<button
						type="button"
						aria-pressed={level === "context"}
						onClick={() => {
							setLevel("context");
							setSelectedId(null);
						}}
					>
						{french ? "L1 · Contexte" : "L1 · Context"}
					</button>
					<button
						type="button"
						aria-pressed={level === "containers"}
						onClick={() => {
							setLevel("containers");
							setSelectedId(null);
						}}
					>
						{french ? "L2 · Conteneurs" : "L2 · Containers"}
					</button>
				</div>
			</header>
			<p className={styles.metadata} role="status">
				{projection.nodes.length} {french ? "éléments" : "elements"} ·{" "}
				{projection.links.length} {french ? "relations" : "relations"}
				{projection.omitted
					? " · " +
						projection.omitted +
						(french
							? " autres services dans la topologie complète"
							: " other services in the full topology")
					: ""}
				{projection.revision
					? " · " +
						(french ? "révision " : "revision ") +
						projection.revision.slice(0, 18)
					: ""}
				{readOnly ? " · " + (french ? "lecture publique" : "public view") : ""}
			</p>
			<div
				className={styles.canvas}
				role="region"
				aria-label={
					french
						? "Diagramme d'architecture C4 interactif"
						: "Interactive C4 architecture diagram"
				}
			>
				<ReactFlow
					key={level}
					nodes={nodes}
					edges={edges}
					fitView
					fitViewOptions={{ padding: 0.17, maxZoom: 1.25 }}
					nodesDraggable={false}
					nodesConnectable={false}
					elementsSelectable
					onNodeClick={(_, node) => setSelectedId(node.id)}
					zoomOnScroll={false}
					panOnScroll={false}
					zoomActivationKeyCode={["Control", "Meta"]}
					preventScrolling={false}
					minZoom={0.2}
					maxZoom={1.6}
					proOptions={{ hideAttribution: true }}
				>
					<Background color="#334155" bgColor="#020617" gap={22} />
					<Controls showInteractive={false} />
				</ReactFlow>
			</div>
			<aside
				className={styles.drilldown}
				aria-live="polite"
				aria-label={
					french
						? "Détails du composant sélectionné"
						: "Selected architecture element details"
				}
			>
				{selected ? (
					<>
						<div className={styles.drilldownHeading}>
							<div>
								<strong>{selected.label}</strong>
								<small>{selected.description}</small>
							</div>
							<button type="button" onClick={() => setSelectedId(null)}>
								{french ? "Effacer la sélection" : "Clear selection"}
							</button>
						</div>
						<p>
							{related.length}{" "}
							{french ? "relations déclarées" : "declared relationships"}
						</p>
						{related.length ? (
							<ul>
								{related.map((relation) => {
									const other =
										relation.source === selected.id
											? relation.target
											: relation.source;
									const neighbor = projection.nodes.find(
										(item) => item.id === other,
									);
									return (
										<li key={relation.id}>
											<span>
												{relation.source === selected.id ? "→" : "←"}{" "}
												{relation.label}:{" "}
											</span>
											<button
												type="button"
												onClick={() => setSelectedId(other)}
											>
												{neighbor?.label ?? other}
											</button>
										</li>
									);
								})}
							</ul>
						) : null}
					</>
				) : (
					<p>
						{french
							? "Sélectionnez un nœud pour voir ses relations et naviguer vers ses dépendances."
							: "Select a node to inspect its relationships and navigate to related elements."}
					</p>
				)}
			</aside>
			<details className={styles.alternative}>
				<summary>
					{french
						? "Version textuelle accessible des relations"
						: "Accessible text description of relationships"}
				</summary>
				<ul>
					{projection.links.map((link) => (
						<li key={link.id}>
							{projection.nodes.find((node) => node.id === link.source)
								?.label ?? link.source}
							{" → "}
							{projection.nodes.find((node) => node.id === link.target)
								?.label ?? link.target}
							{" ("}
							{link.label}
							{")"}
						</li>
					))}
				</ul>
			</details>
			<p className={styles.footnote}>
				{level === "containers"
					? french
						? "L2 affiche un sous-ensemble borné des services et relations déclarés. Un service du catalogue n'est pas nécessairement un conteneur C4 au sens strict. L3 attend un modèle de composants validé."
						: "L2 shows a bounded set of declared services and relationships. A catalog service is not necessarily a strict C4 container. L3 awaits a validated component model."
					: french
						? "L1 exprime le contexte conceptuel (utilisateurs et systèmes externes), sans conclure à leur disponibilité."
						: "L1 shows conceptual actors and external systems, not operational availability."}
			</p>
		</section>
	);
}
