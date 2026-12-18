import styles from "./diagrams.module.css";

type Step = { id: string; label: string };

type FlowProps = {
	label: string;
	caption: string;
	steps: Step[];
	/** Étape mise en avant (la seule qui autorise la publication, par exemple). */
	emphasis?: string;
	/** Affiche le numéro d'ordre devant chaque étape (boucle de passe). */
	numbered?: boolean;
};

/**
 * Diagrammes en HTML/CSS plutôt qu'en SVG : le texte reste sélectionnable,
 * traduisible et se replie en colonne à 320 px sans mise à l'échelle illisible.
 */
export function FlowDiagram({
	label,
	caption,
	steps,
	emphasis,
	numbered,
}: FlowProps) {
	return (
		<figure className={styles.figure}>
			<ol className={styles.flow} aria-label={label}>
				{steps.map((step, index) => (
					<li
						key={step.id}
						className={styles.step}
						data-emphasis={step.id === emphasis || undefined}
					>
						<strong>
							{numbered ? `${index + 1}.` : step.id.toUpperCase()}
						</strong>
						<span>{step.label}</span>
					</li>
				))}
			</ol>
			<figcaption className={styles.caption}>{caption}</figcaption>
		</figure>
	);
}

type DoorsProps = {
	label: string;
	caption: string;
	gateTitle: string;
	gateInput: string;
	mergeTitle: string;
	twoWay: string;
	oneWay: string;
};

const VERDICTS = ["PASS", "FAIL", "NOT_RUN"] as const;

export function DoorsDiagram(props: DoorsProps) {
	return (
		<figure className={styles.figure}>
			<div className={styles.doors} role="group" aria-label={props.label}>
				<div className={styles.panel}>
					<h4 className={styles.panelTitle}>{props.gateTitle}</h4>
					<p className={styles.node}>{props.gateInput}</p>
					<p className={styles.arrow} aria-hidden="true" />
					<ul className={styles.badges}>
						{VERDICTS.map((verdict) => (
							<li key={verdict} data-verdict={verdict}>
								{verdict}
							</li>
						))}
					</ul>
				</div>
				<div className={styles.panel}>
					<h4 className={styles.panelTitle}>{props.mergeTitle}</h4>
					<p className={styles.node}>{props.twoWay}</p>
					<p className={styles.node} data-danger>
						{props.oneWay}
					</p>
				</div>
			</div>
			<figcaption className={styles.caption}>{props.caption}</figcaption>
		</figure>
	);
}
