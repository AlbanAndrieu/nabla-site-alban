"use client";

import { useMemo } from "react";
import type { HomelabServicesCatalog } from "@/lib/homelabServices";
import { siteHealthCoverage } from "@/lib/siteHealthCoverage";
import type { SiteHealthV2 } from "@/lib/siteHealthV2";

/** Public-only coverage; not a claim about OWNER/runtime probe availability. */
export default function SiteHealthCoverage({
	catalog,
	health,
	french,
}: Readonly<{
	catalog: HomelabServicesCatalog;
	health: SiteHealthV2 | null;
	french: boolean;
}>) {
	const coverage = useMemo(
		() => siteHealthCoverage(health, catalog.catalogRevision, catalog.services),
		[health, catalog.catalogRevision, catalog.services],
	);
	const rows = [
		[french ? "Tableau FastAPI" : "FastAPI board", coverage.fastapi],
		[french ? "Relais TrueNAS" : "TrueNAS relay", coverage.truenas],
		[french ? "HTTP joignable" : "HTTP reachable", coverage.httpReachable],
		[
			french ? "HTTP injoignable" : "HTTP unreachable",
			coverage.httpUnreachable,
		],
		[french ? "Avec historique" : "With history", coverage.historical],
	] as const;
	return (
		<details
			className="border rounded p-3 my-3"
			data-site-v2-coverage={coverage.status}
		>
			<summary>
				<strong>
					{french ? "Couverture FastAPI V2" : "FastAPI V2 coverage"}
				</strong>
				{" · "}
				{french
					? `${coverage.confirmed}/${coverage.declared} statuts confirmés`
					: `${coverage.confirmed}/${coverage.declared} confirmed statuses`}
			</summary>
			<p className="small mb-2">
				{french
					? `${coverage.unknown} services sans statut courant confirmé.`
					: `${coverage.unknown} services without a confirmed current status.`}
			</p>
			{coverage.status === "matching" ? (
				<>
					<dl className="small mb-2">
						{rows.map(([label, count]) => (
							<div key={label} className="d-flex justify-content-between gap-2">
								<dt>{label}</dt>
								<dd className="mb-1">{count}</dd>
							</div>
						))}
					</dl>
					<p className="small mb-0">
						{french
							? "Les sources se recoupent : un service peut apparaître plusieurs fois. HTTP et historique ne prouvent pas la santé interne."
							: "Sources overlap: one service can appear more than once. HTTP and history do not prove internal health."}
					</p>
				</>
			) : (
				<p className="small mb-0">
					{coverage.status === "revision-mismatch"
						? french
							? "Révision du catalogue différente : rapprochement refusé."
							: "Catalog revision mismatch: join rejected."
						: coverage.status === "legacy"
							? french
								? "Ancien format : provenance détaillée indisponible."
								: "Older format: detailed provenance unavailable."
							: french
								? "Flux de santé V2 indisponible."
								: "V2 health feed unavailable."}
				</p>
			)}
		</details>
	);
}
