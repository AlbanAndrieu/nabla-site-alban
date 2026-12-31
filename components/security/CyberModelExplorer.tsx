"use client";

import { useState } from "react";
import dataStyles from "@/components/ui/DataView.module.css";
import ExternalLink from "@/components/ui/ExternalLink";
import {
	type CyberModel,
	evidenceCoverage,
	matchesAccess,
	type Quadrant,
	quadrant,
	quadrants,
} from "@/lib/cyberModelAtlas";
import CyberModelRadar, { type RadarCopy } from "./CyberModelRadar";
import styles from "./CyberModels.module.css";

export type CyberCopy = RadarCopy & {
	search: string;
	access: string;
	all: string;
	local: string;
	restricted: string;
	"open-weights": string;
	permissive: string;
	scope: string;
	specialized: string;
	general: string;
	results: string;
	empty: string;
	matrixTitle: string;
	matrixNote: string;
	xAxis: string;
	yAxis: string;
	quadrants: Record<Quadrant, string>;
	selectModel: string;
	model: string;
	license: string;
	forecast: string;
	yes: string;
	no: string;
	notListed: string;
	details: string;
};

export default function CyberModelExplorer({
	models,
	copy,
}: {
	models: CyberModel[];
	copy: CyberCopy;
}) {
	const [query, setQuery] = useState("");
	const [access, setAccess] = useState("all");
	const [scope, setScope] = useState("all");
	const [selectedId, setSelectedId] = useState(models[0]?.id ?? "");
	const term = query.trim().toLocaleLowerCase();
	const visible = models.filter(
		(model) =>
			matchesAccess(model, access) &&
			(scope === "all" || model.scope === scope) &&
			`${model.name} ${model.provider} ${model.license}`
				.toLocaleLowerCase()
				.includes(term),
	);
	const selected =
		visible.find((model) => model.id === selectedId) ?? visible[0];

	return (
		<div className={styles.explorer}>
			<div className={dataStyles.filters}>
				<label>
					{copy.search}
					<input
						type="search"
						value={query}
						onChange={(event) => setQuery(event.target.value)}
					/>
				</label>
				<label>
					{copy.access}
					<select
						aria-label={copy.access}
						value={access}
						onChange={(event) => setAccess(event.target.value)}
					>
						{(
							[
								"all",
								"local",
								"permissive",
								"open-weights",
								"restricted",
							] as const
						).map((value) => (
							<option key={value} value={value}>
								{copy[value]}
							</option>
						))}
					</select>
				</label>
				<label>
					{copy.scope}
					<select
						aria-label={copy.scope}
						value={scope}
						onChange={(event) => setScope(event.target.value)}
					>
						{(["all", "specialized", "general"] as const).map((value) => (
							<option key={value} value={value}>
								{copy[value]}
							</option>
						))}
					</select>
				</label>
			</div>
			<p role="status">
				{copy.results.replace("{count}", String(visible.length))}
			</p>
			<section aria-labelledby="cyber-matrix-heading">
				<h2 id="cyber-matrix-heading">{copy.matrixTitle}</h2>
				<p>{copy.matrixNote}</p>
				<p className={styles.verticalAxis}>{copy.yAxis}</p>
				<div
					className={styles.matrix}
					role="group"
					aria-label={copy.matrixTitle}
				>
					{quadrants.map((key) => (
						<div className={styles.quadrant} key={key}>
							<h3>{copy.quadrants[key]}</h3>
							{visible
								.filter((model) => quadrant(model) === key)
								.map((model) => {
									const { documented, evaluated } = evidenceCoverage(model);
									return (
										<button
											key={model.id}
											type="button"
											className={styles.modelButton}
											aria-pressed={selected?.id === model.id}
											onClick={() => setSelectedId(model.id)}
										>
											<strong>{model.name}</strong>
											<small>
												{copy[model.access]} · {documented}/6 · {evaluated}/6
											</small>
										</button>
									);
								})}
						</div>
					))}
				</div>
				<p className={styles.horizontalAxis}>{copy.xAxis}</p>
			</section>
			{selected ? (
				<section aria-labelledby="cyber-radar-heading">
					<h2 id="cyber-radar-heading">{copy.radarTitle}</h2>
					<label className={styles.modelSelect}>
						{copy.selectModel}
						<select
							className={dataStyles.control}
							aria-label={copy.selectModel}
							value={selected.id}
							onChange={(event) => setSelectedId(event.target.value)}
						>
							{visible.map((model) => (
								<option key={model.id} value={model.id}>
									{model.name}
								</option>
							))}
						</select>
					</label>
					<h3>{selected.name}</h3>
					<p>
						{selected.provider} · {copy[selected.scope]} ·{" "}
						{copy[selected.access]}
					</p>
					<p>
						{copy.license}:{" "}
						<ExternalLink href={selected.licenseSource}>
							{selected.license}
						</ExternalLink>
						{" · "}
						<ExternalLink href={selected.source}>{copy.details}</ExternalLink>
					</p>
					<p>
						{copy.forecast}:{" "}
						{selected.forecastScoreAvailable === null
							? copy.notListed
							: selected.forecastScoreAvailable
								? copy.yes
								: copy.no}
					</p>
					<CyberModelRadar model={selected} copy={copy} />
				</section>
			) : (
				<p>{copy.empty}</p>
			)}
		</div>
	);
}
