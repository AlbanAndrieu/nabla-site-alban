"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import CriticalDependencyHierarchy from "@/app/components/homelab/CriticalDependencyHierarchy";
import type { HomelabServicesCatalog } from "@/lib/homelabServices";
import type {
	ServiceTopology,
	ServiceTopologySource,
} from "@/lib/serviceTopology";
import styles from "./ArchitectureTopologyView.module.css";

// Defer heavy ReactFlow chunks until they are about to be visible.
const HierarchicalArchitectureExplorer = dynamic(
	() => import("./HierarchicalArchitectureExplorer"),
	{ ssr: false },
);
const C4ArchitectureView = dynamic(() => import("./C4ArchitectureView"), {
	ssr: false,
});

function useGraphNearViewport(elementId: string): boolean {
	// The target is part of the committed DOM when the effect executes.
	// Return only state, never an object containing a ref and a render value.
	const [ready, setReady] = useState(false);
	useEffect(() => {
		if (ready) return;
		const target = document.getElementById(elementId);
		if (!target) return;
		if (typeof IntersectionObserver === "undefined") {
			const timer = window.setTimeout(() => setReady(true), 0);
			return () => window.clearTimeout(timer);
		}
		const observer = new IntersectionObserver(
			([entry]) => {
				if (entry?.isIntersecting) {
					setReady(true);
					observer.disconnect();
				}
			},
			{ rootMargin: "420px" },
		);
		observer.observe(target);
		return () => observer.disconnect();
	}, [elementId, ready]);
	return ready;
}

import MobileArchitectureHierarchy from "./MobileArchitectureHierarchy";
import useArchitectureHealthPolling from "./useArchitectureHealthPolling";
import useArchitectureLiveData from "./useArchitectureLiveData";

type Props = {
	locale: string;
	initialCatalog: HomelabServicesCatalog;
	initialCatalogSource: string;
	initialTopology: ServiceTopology;
	initialTopologySource: ServiceTopologySource;
	readOnly?: boolean;
};

export default function ArchitectureTopologyView({
	locale,
	initialCatalog,
	initialCatalogSource,
	initialTopology,
	initialTopologySource,
	readOnly = false,
}: Readonly<Props>) {
	const french = locale === "fr";
	const { catalog, catalogSource, topology, topologySource } =
		useArchitectureLiveData({
			initialCatalog,
			initialCatalogSource,
			initialTopology,
			initialTopologySource,
		});
	const { health, siteHealth, healthSource } =
		useArchitectureHealthPolling(readOnly);
	const c4Ready = useGraphNearViewport("architecture-c4");
	const explorerReady = useGraphNearViewport("service-architecture-explorer");

	return (
		<>

			<div className={styles.criticalitySection}>
				<CriticalDependencyHierarchy topology={topology} />
			</div>

			<MobileArchitectureHierarchy
				locale={locale}
				catalog={catalog}
				topology={topology}
				snapshot={health}
				siteHealth={siteHealth}
			/>

			<div
				id="architecture-c4"
				className={styles.explorerSection}
				aria-busy={!c4Ready}
			>
				{c4Ready ? (
					<C4ArchitectureView
						locale={locale}
						topology={topology}
						catalog={catalog}
						readOnly={readOnly}
					/>
				) : (
					<p role="status">
						{french
							? "Diagramme C4 chargé à l’approche de la section"
							: "C4 diagram loads near the viewport"}
					</p>
				)}
			</div>

			<section
				aria-busy={!explorerReady}
				id="service-architecture-explorer"
				className={styles.explorerSection}
				aria-labelledby="service-architecture-explorer-title"
			>
				<div className={styles.sectionHeading}>
					<h2 id="service-architecture-explorer-title">
						{french
							? "Topologie interactive des services"
							: "Interactive service topology"}
					</h2>
				</div>
				{explorerReady ? (
					<HierarchicalArchitectureExplorer
						locale={locale}
						catalog={catalog}
						catalogSource={catalogSource}
						topology={topology}
						topologySource={topologySource}
						healthStatus={health}
						siteHealth={siteHealth}
						healthSource={healthSource}
						readOnly={readOnly}
					/>
				) : (
					<p role="status">
						{french
							? "Topologie chargée à l’approche de la section"
							: "Topology loads near the viewport"}
					</p>
				)}
			</section>
		</>
	);
}
