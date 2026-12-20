"use client";

import { useMemo } from "react";
import type { HomelabServicesCatalog } from "@/lib/homelabServices";
import { siteHealthCoverage } from "@/lib/siteHealthCoverage";
import type { SiteHealthV2 } from "@/lib/siteHealthV2";

const coverageMessages = {
	"revision-mismatch": {
		fr: "Révision du catalogue différente : rapprochement refusé.",
		en: "Catalog revision mismatch: join rejected.",
	},
	pending: {
		fr: "En attente des observations du tableau FastAPI V2.",
		en: "Waiting for observations from the FastAPI V2 board.",
	},
	legacy: {
		fr: "Ancien format : provenance détaillée indisponible.",
		en: "Older format: detailed provenance unavailable.",
	},
	unavailable: {
		fr: "Flux de santé V2 indisponible.",
		en: "V2 health feed unavailable.",
	},
};

/** Public-only coverage; not a claim about OWNER/runtime probe availability. */
export default function SiteHealthCoverage({
	catalog,
	health,
	revisionMismatch = false,
	french,
}: Readonly<{
	catalog: HomelabServicesCatalog;
	health: SiteHealthV2 | null;
	revisionMismatch?: boolean;
	french: boolean;
}>) {
	const coverage = useMemo(
		() =>
			siteHealthCoverage(
				revisionMismatch ? null : health,
				catalog.catalogRevision,
				catalog.services,
			),
		[health, revisionMismatch, catalog.catalogRevision, catalog.services],
	);
	const status = revisionMismatch ? "revision-mismatch" : coverage.status;
	const rows = [
		[french ? "Tableau FastAPI" : "FastAPI board", coverage.fastapi],
		[french ? "Relais TrueNAS" : "TrueNAS relay", coverage.truenas],
		[french ? "HTTP joignable" : "HTTP reachable", coverage.httpReachable],
		[
			french ? "HTTP injoignable" : "HTTP unreachable",
			coverage.httpUnreachable,
		],
		[french ? "Avec historique" : "With history", coverage.historical],
		[
			french ? "Déclarés hors service" : "Declared not running",
			coverage.notRunning,
		],
	] as const;
	return (
		<details className="border rounded p-3 my-3" data-site-v2-coverage={status}>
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
			{status === "matching" ? (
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
					{coverageMessages[status][french ? "fr" : "en"]}
				</p>
			)}
		</details>
	);
}
