"use client";

import dynamic from "next/dynamic";
import type { CtemCycleCopy } from "./CtemCycleFlow";
import styles from "./CtemCycleFlow.module.css";

const CycleFlow = dynamic(() => import("./CtemCycleFlow"), { ssr: false });

export default function CtemCycleDiagram({ copy }: { copy: CtemCycleCopy }) {
	return (
		<div className={styles.diagram}>
			<p>{copy.diagram.description}</p>
			<CycleFlow copy={copy} />
		</div>
	);
}
