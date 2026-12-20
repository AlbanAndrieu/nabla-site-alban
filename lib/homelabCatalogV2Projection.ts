import { homelabCatalogIconSrc } from "./homelabCatalogIcons";
import {
	catalogV2ServiceViews,
	type HomelabCatalogV2,
} from "./homelabCatalogV2";
import type { HomelabServicesCatalog } from "./homelabServices";
import type { ServiceRelationType, ServiceTopology } from "./serviceTopology";

/**
 * One canonical Backstage v2 source for cards and the architecture graph.
 * Every service, node and edge endpoint is the full entity ref.
 */
export function projectHomelabCatalogV2(catalog: HomelabCatalogV2): {
	services: HomelabServicesCatalog;
	topology: ServiceTopology;
} {
	const views = catalogV2ServiceViews(catalog);
	const refs = new Set(views.map((view) => view.entityRef));
	const shared = views.map((view) => ({
		view,
		id: view.entityRef,
		kind: view.type ?? view.entityKind.toLowerCase(),
		category: view.category ?? "other",
	}));
	const services: HomelabServicesCatalog = {
		version: 2,
		catalogRevision: catalog.catalogRevision,
		services: shared.map(({ view, id, kind, category }) => ({
			id,
			entityRef: view.entityRef,
			name: view.name,
			iconSrc: homelabCatalogIconSrc(id),
			description: view.description,
			kind,
			category,
			criticality: view.operationalCriticality,
			catalogEntityKind: view.entityKind,
			lifecycle: view.lifecycle,
			operationalState: view.operationalState,
			businessCriticality: view.businessCriticality,
			// No endpoint, tunnel, internal host or port exists in the safe v2 DTO.
			endpointEnabled: false,
		})),
	};
	const nodes: ServiceTopology["nodes"] = shared.map(
		({ view, id, kind, category }) => ({
			id,
			name: view.name,
			kind,
			category,
			criticality: view.operationalCriticality,
			securityFunctions: view.securityFunctions,
			sourcePath: view.sourcePath,
		}),
	);
	const relationFields = {
		dependsOn: "dependsOn",
		consumesApis: "consumesApi",
		providesApis: "providesApi",
		subcomponentOf: "partOf",
	} as const satisfies Record<string, ServiceRelationType>;
	const relations: ServiceTopology["relations"] = [];
	const seen = new Set<string>();
	for (const entity of catalog.entities) {
		const source = entity.entityRef;
		if (!refs.has(source)) continue;
		for (const [field, type] of Object.entries(relationFields) as [
			keyof typeof relationFields,
			ServiceRelationType,
		][]) {
			const raw = entity.spec[field];
			// Backstage's subcomponentOf is a scalar reference, unlike dependsOn.
			const targets =
				field === "subcomponentOf" && typeof raw === "string"
					? [raw]
					: Array.isArray(raw)
						? raw
						: [];
			for (const target of targets) {
				if (
					typeof target !== "string" ||
					!refs.has(target) ||
					target === source
				)
					continue;
				const key = `${source}:${target}:${type}`;
				if (seen.has(key)) continue;
				seen.add(key);
				relations.push({
					source,
					target,
					type,
					strength: "required",
					evidence: [],
				});
			}
		}
	}
	// Stable React Flow edges regardless of the order received from FastAPI.
	relations.sort(
		(left, right) =>
			left.source.localeCompare(right.source) ||
			left.target.localeCompare(right.target) ||
			left.type.localeCompare(right.type),
	);
	return {
		services,
		topology: {
			version: 2,
			catalogRevision: catalog.catalogRevision,
			name: "Nabla Backstage v2",
			nodes,
			relations,
		},
	};
}
