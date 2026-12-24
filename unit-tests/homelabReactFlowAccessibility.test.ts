import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path: string) =>
	readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const labelKeys = [
	"controls",
	"edgeDescription",
	"fitView",
	"miniMap",
	"nodeDescription",
	"zoomIn",
	"zoomOut",
];

for (const locale of ["en", "fr"]) {
	test(`${locale}: read-only graph has translated keyboard instructions and controls`, () => {
		const labels = JSON.parse(read(`messages/homelab/${locale}.json`)).homelab
			.reactFlow;
		assert.ok(labels, `${locale}: missing ReactFlow translations`);
		assert.deepEqual(Object.keys(labels).sort(), labelKeys);
		for (const value of Object.values(labels)) {
			assert.equal(typeof value, "string");
			assert.ok((value as string).trim().length > 0);
		}
		for (const description of [
			labels.nodeDescription,
			labels.edgeDescription,
		]) {
			assert.match(
				description,
				locale === "fr" ? /Entrée.*Espace.*Échap/ : /Enter.*Space.*Escape/,
			);
			assert.doesNotMatch(
				description,
				/delete|remove|arrow|move|supprim|déplac|flèche/i,
			);
		}
		assert.equal(labels.zoomIn, locale === "fr" ? "Zoom avant" : "Zoom in");
		assert.equal(labels.zoomOut, locale === "fr" ? "Zoom arrière" : "Zoom out");
	});

	test(`${locale}: adapter maps the actual message catalog to ReactFlow ARIA keys`, async () => {
		const { homelabReactFlowAriaLabels } = await import(
			"../lib/homelabReactFlowAccessibility.ts"
		);
		const labels = JSON.parse(read(`messages/homelab/${locale}.json`)).homelab
			.reactFlow;
		const original = structuredClone(labels);
		const config = homelabReactFlowAriaLabels(labels);
		assert.deepEqual(config, {
			"node.a11yDescription.default": labels.nodeDescription,
			"node.a11yDescription.keyboardDisabled": labels.nodeDescription,
			"edge.a11yDescription.default": labels.edgeDescription,
			"controls.ariaLabel": labels.controls,
			"controls.zoomIn.ariaLabel": labels.zoomIn,
			"controls.zoomOut.ariaLabel": labels.zoomOut,
			"controls.fitView.ariaLabel": labels.fitView,
			"minimap.ariaLabel": labels.miniMap,
		});
		assert.deepEqual(labels, original);
	});
}

test("shared Architecture/TrueNAS explorer wires translated ARIA without disabling keyboard access", () => {
	const source = read(
		"app/[locale]/architecture/HierarchicalArchitectureExplorer.tsx",
	);
	assert.match(source, /ariaLabelConfig=\{ariaLabelConfig\}/);
	assert.match(source, /useTranslations\("homelab.reactFlow"\)/);
	assert.match(
		source,
		/const ariaLabelConfig = homelabReactFlowAriaLabels\(\{/,
	);
	for (const key of labelKeys) {
		assert.ok(source.includes(`${key}: t("${key}")`), key);
	}
	assert.match(source, /nodesDraggable=\{false\}/);
	assert.match(source, /nodesConnectable=\{false\}/);
	assert.match(source, /deleteKeyCode=\{null\}/);
	assert.match(source, /showInteractive=\{false\}/);
	assert.doesNotMatch(
		source,
		/disableKeyboardA11y|nodesFocusable=\{false\}|edgesFocusable=\{false\}/,
	);
});
