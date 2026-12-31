"use client";

import "@xyflow/react/dist/style.css";

import {
	Background,
	type Edge,
	MarkerType,
	type Node,
	Position,
	ReactFlow,
} from "@xyflow/react";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import styles from "./CtemCycleFlow.module.css";

const stages = [
	"scope",
	"discovery",
	"prioritization",
	"validation",
	"mobilization",
] as const;

type Stage = (typeof stages)[number];

export type CtemCycleCopy = {
	stages: Record<Stage, string>;
	diagram: {
		description: string;
		referenceMode: string;
		exampleMode: string;
		pause: string;
		resume: string;
		reference: Record<Stage, string>;
		homelab: Record<Stage, string>;
	};
};

const MOTION = "(prefers-reduced-motion: reduce)";
const NARROW = "(max-width: 720px)";

function subscribeTo(mq: string, callback: () => void) {
	const media = matchMedia(mq);
	media.addEventListener("change", callback);
	return () => media.removeEventListener("change", callback);
}

const subscribeMotion = (callback: () => void) => subscribeTo(MOTION, callback);
const subscribeNarrow = (callback: () => void) => subscribeTo(NARROW, callback);

export default function CtemCycleFlow({ copy }: { copy: CtemCycleCopy }) {
	const [example, setExample] = useState(false);
	const [paused, setPaused] = useState(false);
	const reduced = useSyncExternalStore(
		subscribeMotion,
		() => matchMedia(MOTION).matches,
		() => true,
	);
	const narrow = useSyncExternalStore(
		subscribeNarrow,
		() => matchMedia(NARROW).matches,
		() => false,
	);
	const [dark, setDark] = useState(false);
	useEffect(() => {
		const update = () =>
			setDark(document.documentElement.dataset.theme === "dark");
		update();
		const observer = new MutationObserver(update);
		observer.observe(document.documentElement, {
			attributes: true,
			attributeFilter: ["data-theme"],
		});
		return () => observer.disconnect();
	}, []);
	const nodes = useMemo<Node[]>(() => {
		const positions = [
			{ x: 0, y: 0 },
			{ x: 245, y: 0 },
			{ x: 490, y: 0 },
			{ x: 490, y: 175 },
			{ x: 245, y: 175 },
		];
		const target = [
			Position.Bottom,
			Position.Left,
			Position.Left,
			Position.Top,
			Position.Right,
		];
		const source = [
			Position.Right,
			Position.Right,
			Position.Bottom,
			Position.Left,
			Position.Left,
		];
		return stages.map((stage, index) => ({
			id: stage,
			position: narrow ? { x: 0, y: index * 130 } : positions[index],
			data: {
				label: (
					<>
						<strong>
							{index + 1}. {copy.stages[stage]}
						</strong>
						<span>
							{copy.diagram[example ? "homelab" : "reference"][stage]}
						</span>
					</>
				),
			},
			className: styles.node,
			sourcePosition: narrow
				? index === stages.length - 1
					? Position.Left
					: Position.Bottom
				: source[index],
			targetPosition: narrow
				? index === 0
					? Position.Left
					: Position.Top
				: target[index],
			draggable: false,
			selectable: false,
		}));
	}, [example, narrow, copy]);
	const edges = useMemo<Edge[]>(
		() =>
			stages.map((stage, index) => ({
				id: `${stage}-next`,
				source: stage,
				target: stages[(index + 1) % stages.length],
				animated: !paused && !reduced,
				type: "smoothstep",
				markerEnd: { type: MarkerType.ArrowClosed, color: "var(--ui-link)" },
				style: { stroke: "var(--ui-link)", strokeWidth: 2 },
			})),
		[paused, reduced],
	);

	return (
		<>
			<div className={styles.controls}>
				<button
					type="button"
					aria-pressed={!example}
					onClick={() => setExample(false)}
				>
					{copy.diagram.referenceMode}
				</button>
				<button
					type="button"
					aria-pressed={example}
					onClick={() => setExample(true)}
				>
					{copy.diagram.exampleMode}
				</button>
				<button
					type="button"
					aria-pressed={paused || reduced}
					disabled={reduced}
					onClick={() => setPaused(!paused)}
				>
					{copy.diagram[paused || reduced ? "resume" : "pause"]}
				</button>
			</div>
			<div
				className={styles.canvas}
				data-narrow={narrow}
				aria-hidden="true"
				inert
			>
				<ReactFlow
					key={narrow ? "narrow" : "wide"}
					nodes={nodes}
					edges={edges}
					colorMode={dark ? "dark" : "light"}
					fitView
					fitViewOptions={{ padding: 0.1 }}
					nodesDraggable={false}
					nodesConnectable={false}
					nodesFocusable={false}
					edgesFocusable={false}
					elementsSelectable={false}
					panOnDrag={false}
					zoomOnScroll={false}
					zoomOnPinch={false}
					zoomOnDoubleClick={false}
					proOptions={{ hideAttribution: false }}
				>
					<Background />
				</ReactFlow>
			</div>
			{example && (
				<ol className={styles.example}>
					{stages.map((stage) => (
						<li key={stage}>
							<strong>{copy.stages[stage]} :</strong>{" "}
							{copy.diagram.homelab[stage]}
						</li>
					))}
				</ol>
			)}
		</>
	);
}
