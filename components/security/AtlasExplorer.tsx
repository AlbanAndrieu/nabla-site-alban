"use client";

import { useState } from "react";
import styles from "@/components/ciso/CtidIntelligence.module.css";
import ExternalLink from "@/components/ui/ExternalLink";

export type AtlasEntry = {
	id: string;
	name: string;
	description: string;
	categories: string[];
	official: string;
	source: string;
	license?: string;
};

export type AtlasCopy = {
	search: string;
	category: string;
	all: string;
	tools: string;
	platforms: string;
	type: string;
	results: string;
	empty: string;
	official: string;
	previous: string;
	next: string;
	license: string;
};

const pageSize = 25;

function normalize(value: string) {
	return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

export default function AtlasExplorer({
	tools,
	platforms,
	copy,
	locale,
}: {
	tools: AtlasEntry[];
	platforms: AtlasEntry[];
	copy: AtlasCopy;
	locale: string;
}) {
	const [query, setQuery] = useState("");
	const [kind, setKind] = useState("all");
	const [category, setCategory] = useState("all");
	const [page, setPage] = useState(0);
	const entries = [
		...tools.map((item) => ({ ...item, kind: "tools" })),
		...platforms.map((item) => ({ ...item, kind: "platforms" })),
	].sort((a, b) => a.name.localeCompare(b.name, locale));
	const available = entries.filter(
		(entry) => kind === "all" || entry.kind === kind,
	);
	const categories = [
		...new Set(available.flatMap((entry) => entry.categories)),
	].sort((a, b) => a.localeCompare(b, locale));
	const term = normalize(query.trim());
	const visible = available.filter(
		(entry) =>
			(category === "all" || entry.categories.includes(category)) &&
			normalize(
				[entry.name, entry.description, ...entry.categories].join(" "),
			).includes(term),
	);
	const start = page * pageSize;
	const number = new Intl.NumberFormat(locale);

	return (
		<>
			<div className={styles.filters}>
				<label>
					{copy.search}
					<input
						type="search"
						value={query}
						onChange={(event) => {
							setQuery(event.target.value);
							setPage(0);
						}}
					/>
				</label>
				<label>
					{copy.type}
					<select
						aria-label={copy.type}
						value={kind}
						onChange={(event) => {
							setKind(event.target.value);
							setCategory("all");
							setPage(0);
						}}
					>
						<option value="all">{copy.all}</option>
						<option value="tools">{copy.tools}</option>
						<option value="platforms">{copy.platforms}</option>
					</select>
				</label>
				<label>
					{copy.category}
					<select
						aria-label={copy.category}
						value={category}
						onChange={(event) => {
							setCategory(event.target.value);
							setPage(0);
						}}
					>
						<option value="all">{copy.all}</option>
						{categories.map((option) => (
							<option key={option} value={option}>
								{option}
							</option>
						))}
					</select>
				</label>
			</div>
			<p aria-live="polite">
				{visible.length === 0
					? copy.empty
					: copy.results
							.replace("{start}", number.format(start + 1))
							.replace(
								"{end}",
								number.format(Math.min(start + pageSize, visible.length)),
							)
							.replace("{total}", number.format(visible.length))}
			</p>
			<ul className="resource-list">
				{visible.slice(start, start + pageSize).map((entry) => (
					<li key={`${entry.kind}:${entry.id}`}>
						<h3>
							<ExternalLink href={entry.source}>{entry.name}</ExternalLink>
						</h3>
						<p>{entry.categories.join(" · ")}</p>
						<p>{entry.description}</p>
						{entry.license && (
							<p>
								{copy.license}: {entry.license}
							</p>
						)}
						<ExternalLink href={entry.official}>
							{copy.official} — {entry.name}
						</ExternalLink>
					</li>
				))}
			</ul>
			<div className={styles.filters}>
				<button
					type="button"
					disabled={page === 0}
					onClick={() => setPage(page - 1)}
				>
					{copy.previous}
				</button>
				<button
					type="button"
					disabled={start + pageSize >= visible.length}
					onClick={() => setPage(page + 1)}
				>
					{copy.next}
				</button>
			</div>
		</>
	);
}
