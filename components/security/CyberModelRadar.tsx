import ExternalLink from "@/components/ui/ExternalLink";
import {
	type CyberModel,
	cyberAxes,
	pointOnRadar,
} from "@/lib/cyberModelAtlas";
import styles from "./CyberModels.module.css";

export type RadarCopy = {
	axes: Record<(typeof cyberAxes)[number], string>;
	declared: string;
	evaluated: string;
	unknown: string;
	radarTitle: string;
	radarNote: string;
	domain: string;
	evidence: string;
};

function evidenceFor(model: CyberModel, index: number) {
	return model.domains.find((domain) => domain.axis === cyberAxes[index]);
}

function levelAt(model: CyberModel, index: number) {
	const domain = evidenceFor(model, index);
	return domain ? (domain.level === "evaluated" ? 2 : 1) : null;
}

function ring(level: number) {
	return cyberAxes
		.map((_, index) => {
			const { x, y } = pointOnRadar(index, level);
			return `${x},${y}`;
		})
		.join(" ");
}

export default function CyberModelRadar({
	model,
	copy,
}: {
	model: CyberModel;
	copy: RadarCopy;
}) {
	return (
		<div className={styles.radarLayout}>
			<figure className={styles.radarFigure}>
				<svg
					viewBox="0 0 360 360"
					role="img"
					aria-label={`${copy.radarTitle}: ${model.name}`}
					className={styles.radar}
				>
					{[1, 2].map((level) => (
						<polygon key={level} points={ring(level)} className={styles.ring} />
					))}
					{cyberAxes.map((axis, index) => {
						const edge = pointOnRadar(index, 2);
						const label = pointOnRadar(index, 2.25);
						return (
							<g key={axis}>
								<line
									x1="180"
									y1="180"
									x2={edge.x}
									y2={edge.y}
									className={styles.ring}
								/>
								<text
									x={label.x}
									y={label.y}
									dominantBaseline="middle"
									textAnchor="middle"
									className={styles.axisNumber}
								>
									{index + 1}
								</text>
							</g>
						);
					})}
					{cyberAxes.map((axis, index) => {
						const current = levelAt(model, index);
						const next = (index + 1) % cyberAxes.length;
						const following = levelAt(model, next);
						if (current === null) return null;
						const p = pointOnRadar(index, current);
						const q = following === null ? null : pointOnRadar(next, following);
						return (
							<g key={axis}>
								{q && (
									<line
										x1={p.x}
										y1={p.y}
										x2={q.x}
										y2={q.y}
										className={styles.radarLine}
									/>
								)}
								<circle
									cx={p.x}
									cy={p.y}
									r="5"
									className={
										current === 2 ? styles.evaluatedPoint : styles.declaredPoint
									}
								/>
							</g>
						);
					})}
				</svg>
				<figcaption>{copy.radarNote}</figcaption>
				<div className={styles.legend}>
					<span>
						<i className={styles.legendDeclared} aria-hidden="true" />
						{copy.declared}
					</span>
					<span>
						<i className={styles.legendEvaluated} aria-hidden="true" />
						{copy.evaluated}
					</span>
				</div>
			</figure>
			<dl className={styles.evidenceList}>
				{cyberAxes.map((axis, index) => {
					const item = evidenceFor(model, index);
					return (
						<div key={axis}>
							<dt>
								{index + 1}. {copy.axes[axis]}
							</dt>
							<dd>
								{item ? (
									<>
										<strong>{copy[item.level]}</strong>
										{" · "}
										<ExternalLink href={item.source}>
											{item.evidence}
										</ExternalLink>
									</>
								) : (
									copy.unknown
								)}
							</dd>
						</div>
					);
				})}
			</dl>
		</div>
	);
}
