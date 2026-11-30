"use client";

import { useState } from "react";
import styles from "@/components/ciso/CtidIntelligence.module.css";
import ExternalLink from "@/components/ui/ExternalLink";
import {
	type ComplianceFilter,
	complianceDomains,
	complianceJurisdictions,
	complianceRoles,
	matchesCompliance,
} from "@/lib/complianceTags";

export type ComplianceGroup = {
	id: string;
	title: string;
	items: { name: string; url: string; description: string }[];
};

export type ComplianceFilterCopy = {
	role: string;
	domain: string;
	jurisdiction: string;
	all: string;
	reset: string;
	results: string;
	empty: string;
	roles: Record<(typeof complianceRoles)[number], string>;
	domains: Record<(typeof complianceDomains)[number], string>;
	jurisdictions: Record<(typeof complianceJurisdictions)[number], string>;
};

const allFilters: ComplianceFilter = {
	role: "all",
	domain: "all",
	jurisdiction: "all",
};

export default function ComplianceExplorer({
	groups,
	copy,
}: {
	groups: ComplianceGroup[];
	copy: ComplianceFilterCopy;
}) {
	const [filter, setFilter] = useState<ComplianceFilter>(allFilters);
	const visible = groups
		.map((group) => ({
			...group,
			items: group.items.filter((item) => matchesCompliance(item.name, filter)),
		}))
		.filter((group) => group.items.length > 0);
	const count = visible.reduce((total, group) => total + group.items.length, 0);

	const select = <K extends keyof ComplianceFilter>(
		key: K,
		label: string,
		options: readonly string[],
		names: Record<string, string>,
	) => (
		<label>
			{label}
			<select
				value={filter[key]}
				onChange={(event) =>
					setFilter({
						...filter,
						[key]: event.target.value as ComplianceFilter[K],
					})
				}
			>
				<option value="all">{copy.all}</option>
				{options.map((option) => (
					<option key={option} value={option}>
						{names[option]}
					</option>
				))}
			</select>
		</label>
	);

	return (
		<>
			<div className={styles.filters}>
				{select("role", copy.role, complianceRoles, copy.roles)}
				{select("domain", copy.domain, complianceDomains, copy.domains)}
				{select(
					"jurisdiction",
					copy.jurisdiction,
					complianceJurisdictions,
					copy.jurisdictions,
				)}
				<button type="button" onClick={() => setFilter(allFilters)}>
					{copy.reset}
				</button>
			</div>
			<p aria-live="polite">
				{count === 0
					? copy.empty
					: copy.results.replace("{count}", String(count))}
			</p>
			{visible.map((group) => (
				<section
					key={group.id}
					className="resource-card"
					aria-labelledby={group.id}
				>
					<h2 id={group.id}>{group.title}</h2>
					<ul className="resource-list">
						{group.items.map((item) => (
							<li key={item.name}>
								<ExternalLink href={item.url}>{item.name}</ExternalLink>
								<p>{item.description}</p>
							</li>
						))}
					</ul>
				</section>
			))}
		</>
	);
}
