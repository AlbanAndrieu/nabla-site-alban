"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import CriticalDependencyHierarchy from "@/app/components/homelab/CriticalDependencyHierarchy";
import homelabStyles from "@/app/components/homelab/HomelabServicesBlock.module.css";
import SiteHealthCoverage from "@/app/components/homelab/SiteHealthCoverage";
import {
	type HomelabServicesCatalog,
	homelabServiceId,
} from "@/lib/homelabServices";
import { analyzeServicePresentation } from "@/lib/servicePresentation";
import type {
	ServiceTopology,
	ServiceTopologySource,
} from "@/lib/serviceTopology";
import {
	INACTIVE_LIFECYCLE_REASONS,
	summarizeSiteHealthDisplay,
} from "@/lib/siteHealthPresentation";
import ArchitectureHealthDashboard from "./ArchitectureHealthDashboard";
import ArchitectureServiceHierarchy from "./ArchitectureServiceHierarchy";
import styles from "./ArchitectureTopologyView.module.css";
import {
	countHealthStates,
	filterArchitectureCatalog,
	type GroupFilter,
	type HealthFilter,
	indexHealth,
} from "./architectureTopologyFilters";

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

const NO_HEALTH_INDEX = indexHealth(null);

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
	const { health, siteHealth, healthUnavailable, refreshing, healthSource } =
		useArchitectureHealthPolling(readOnly);
	const [healthFilter, setHealthFilter] = useState<HealthFilter>("all");
	const [groupFilter, setGroupFilter] = useState<GroupFilter>("all");
	const [searchQuery, setSearchQuery] = useState("");
	const [showInactive, setShowInactive] = useState(false);
	const c4Ready = useGraphNearViewport("architecture-c4");
	const explorerReady = useGraphNearViewport("service-architecture-explorer");

	const healthIndex = useMemo(
		() => indexHealth(health, siteHealth, catalog.catalogRevision),
		[health, siteHealth, catalog.catalogRevision],
	);
	const presentation = useMemo(
		() => analyzeServicePresentation(catalog, topology),
		[catalog, topology],
	);
	const inactiveKey = useMemo(
		() =>
			catalog.services
				.map(homelabServiceId)
				.filter((id) => {
					const reason = healthIndex.display.get(id)?.reason;
					return reason !== undefined && INACTIVE_LIFECYCLE_REASONS.has(reason);
				})
				.join("\n"),
		[catalog.services, healthIndex],
	);
	// Clé texte : l'ensemble masqué reste stable entre deux sondages identiques.
	const hiddenRefs = useMemo(
		() => new Set(showInactive || !inactiveKey ? [] : inactiveKey.split("\n")),
		[inactiveKey, showInactive],
	);
	const counts = useMemo(
		() =>
			countHealthStates(
				catalog.services.filter(
					(service) => !hiddenRefs.has(homelabServiceId(service)),
				),
				healthIndex,
			),
		[catalog.services, healthIndex, hiddenRefs],
	);
	const displaySummary = useMemo(
		() =>
			summarizeSiteHealthDisplay(
				healthIndex.display,
				catalog.services.map(homelabServiceId),
			),
		[catalog.services, healthIndex],
	);

	// Health only changes the filtered set under a health filter; otherwise keep
	// the graph input referentially stable across polls.
	const filterHealthIndex =
		healthFilter === "all" ? NO_HEALTH_INDEX : healthIndex;
	const filteredCatalog = useMemo<HomelabServicesCatalog>(
		() =>
			filterArchitectureCatalog(catalog, {
				healthIndex: filterHealthIndex,
				presentation,
				healthFilter,
				groupFilter,
				searchQuery,
				hiddenRefs,
			}),
		[
			catalog,
			filterHealthIndex,
			groupFilter,
			healthFilter,
			hiddenRefs,
			presentation,
			searchQuery,
		],
	);

	return (
		<>
			<div className="container">
				<section
					id="architecture-health-dashboard"
					className={homelabStyles.healthDashboard}
					aria-labelledby="architecture-health-dashboard-title"
				>
					<ArchitectureHealthDashboard
						french={french}
						refreshing={refreshing}
						healthUnavailable={healthUnavailable}
						healthSource={healthSource}
						checkedAt={health?.checked_at}
						counts={counts}
						summary={displaySummary}
						showInactive={showInactive}
						setShowInactive={setShowInactive}
						healthFilter={healthFilter}
						setHealthFilter={setHealthFilter}
						groupFilter={groupFilter}
						setGroupFilter={setGroupFilter}
						searchQuery={searchQuery}
						setSearchQuery={setSearchQuery}
						shownCount={filteredCatalog.services.length}
						totalCount={catalog.services.length}
					/>
				</section>

				<SiteHealthCoverage
					catalog={catalog}
					health={siteHealth}
					french={french}
				/>

				<ArchitectureServiceHierarchy
					readOnly={readOnly}
					catalog={filteredCatalog}
					topology={topology}
					snapshot={health}
					siteHealth={siteHealth}
					healthUnavailable={healthUnavailable}
				/>
			</div>

			<div className={styles.criticalitySection}>
				<CriticalDependencyHierarchy topology={topology} />
			</div>

			<MobileArchitectureHierarchy
				locale={locale}
				catalog={filteredCatalog}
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
						catalog={filteredCatalog}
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
