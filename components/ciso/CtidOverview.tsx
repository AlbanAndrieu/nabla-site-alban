import type { AppLocale } from "@/i18n/routing";
import type { CtidItem } from "@/lib/ctidDigest";
import { type NewsFilters, recentSummary } from "@/lib/ctidView";
import { type NewsType, newsTypes } from "@/lib/newsType";
import { type CtidCopy, initialFilters } from "./CtidFilters";
import styles from "./CtidIntelligence.module.css";

export default function CtidOverview({
	items,
	now,
	locale,
	copy,
	active,
	onSelect,
}: {
	items: CtidItem[];
	now: number;
	locale: AppLocale;
	copy: CtidCopy;
	active: NewsFilters;
	onSelect: (filters: NewsFilters) => void;
}) {
	const counts = recentSummary(items, now);
	const cards: {
		label: string;
		count: number;
		filters: Partial<NewsFilters>;
		level?: string;
	}[] = [
		{
			label: copy.critical24h,
			count: counts.critical,
			filters: { severity: "critical" },
			level: "critical",
		},
		{
			label: copy.high24h,
			count: counts.high,
			filters: { severity: "high" },
			level: "high",
		},
	];
	return (
		<section aria-labelledby="ctid-recent-heading">
			<h3 id="ctid-recent-heading">
				{copy.recent} ({new Intl.NumberFormat(locale).format(counts.total)})
			</h3>
			{counts.total === 0 && (
				<p className={styles.notice}>{copy.recentEmpty}</p>
			)}
			<div className={styles.overview}>
				{cards.map((card) => (
					<button
						key={card.label}
						type="button"
						data-level={card.level}
						data-empty={card.count === 0 || undefined}
						// Indique au lecteur d'écran le raccourci actuellement appliqué.
						aria-pressed={
							active.days === 1 && active.severity === card.filters.severity
						}
						onClick={() =>
							onSelect({ ...initialFilters, days: 1, ...card.filters })
						}
					>
						<strong>{new Intl.NumberFormat(locale).format(card.count)}</strong>
						<span>{card.label}</span>
					</button>
				))}
			</div>
		</section>
	);
}

/** Slack-like split: one tab per editorial type, keeping every other filter. */
export function CtidTypeTabs({
	locale,
	copy,
	counts,
	active,
	onSelect,
}: {
	locale: AppLocale;
	copy: CtidCopy;
	counts: Record<NewsType, number>;
	active: NewsFilters;
	onSelect: (filters: NewsFilters) => void;
}) {
	const current = active.type ?? "all";
	const total = newsTypes.reduce((sum, type) => sum + counts[type], 0);
	return (
		<div className={styles.overview} role="group" aria-label={copy.type}>
			{(["all", ...newsTypes] as const).map((type) => {
				const count = type === "all" ? total : counts[type];
				return (
					<button
						key={type}
						type="button"
						aria-pressed={current === type}
						data-empty={count === 0 || undefined}
						onClick={() => onSelect({ ...active, type })}
					>
						<strong>{new Intl.NumberFormat(locale).format(count)}</strong>
						<span>{type === "all" ? copy.all : copy.types[type]}</span>
					</button>
				);
			})}
		</div>
	);
}
