import type { AriaLabelConfig } from "@xyflow/react";

type HomelabReactFlowLabels = {
	nodeDescription: string;
	edgeDescription: string;
	controls: string;
	zoomIn: string;
	zoomOut: string;
	fitView: string;
	miniMap: string;
};

export function homelabReactFlowAriaLabels(
	labels: HomelabReactFlowLabels,
): Partial<AriaLabelConfig> {
	return {
		"node.a11yDescription.default": labels.nodeDescription,
		"node.a11yDescription.keyboardDisabled": labels.nodeDescription,
		"edge.a11yDescription.default": labels.edgeDescription,
		"controls.ariaLabel": labels.controls,
		"controls.zoomIn.ariaLabel": labels.zoomIn,
		"controls.zoomOut.ariaLabel": labels.zoomOut,
		"controls.fitView.ariaLabel": labels.fitView,
		"minimap.ariaLabel": labels.miniMap,
	};
}
