import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

type ThemeVars = Record<string, string>;

function selectorBlock(css: string, selector: string): string {
	const start = css.indexOf(selector);
	assert.ok(start >= 0, "Missing CSS block for " + selector);
	const open = css.indexOf("{", start);
	const close = css.indexOf("}", open);
	assert.ok(open >= 0 && close > open, "Invalid CSS block for " + selector);
	return css.slice(open + 1, close);
}

function hexVariables(block: string): ThemeVars {
	return Object.fromEntries(
		Array.from(
			block.matchAll(/--([a-z0-9-]+):\s*(#[0-9a-f]{6})\s*;/gi),
			([, name, value]) => [name, value.toLowerCase()],
		),
	);
}

function channel(value: string): number {
	const normalized = Number.parseInt(value, 16) / 255;
	return normalized <= 0.04045
		? normalized / 12.92
		: ((normalized + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
	const value = hex.replace("#", "");
	assert.equal(value.length, 6, "Expected six-digit hex, received " + hex);
	const red = channel(value.slice(0, 2));
	const green = channel(value.slice(2, 4));
	const blue = channel(value.slice(4, 6));
	return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrastRatio(foreground: string, background: string): number {
	const [lighter, darker] = [luminance(foreground), luminance(background)].sort(
		(left, right) => right - left,
	);
	return (lighter + 0.05) / (darker + 0.05);
}

function requireAa(
	variables: ThemeVars,
	foreground: string,
	background: string,
	label: string,
) {
	const foregroundValue = variables[foreground];
	const backgroundValue = variables[background];
	assert.ok(foregroundValue, "Missing --" + foreground);
	assert.ok(backgroundValue, "Missing --" + background);
	const ratio = contrastRatio(foregroundValue, backgroundValue);
	assert.ok(
		ratio >= 4.5,
		label +
			": " +
			foregroundValue +
			" on " +
			backgroundValue +
			" = " +
			ratio.toFixed(2) +
			":1, expected >= 4.5:1",
	);
}

function assertThemeTextContrast(variables: ThemeVars, label: string) {
	for (const background of ["bg-primary", "bg-secondary", "bg-card"]) {
		for (const foreground of [
			"text-primary",
			"text-secondary",
			"text-muted",
			"link-color",
			"link-hover",
			"primary-color",
			"secondary-color",
		]) {
			requireAa(
				variables,
				foreground,
				background,
				label + " " + foreground + " / " + background,
			);
		}
	}
	requireAa(variables, "button-text", "button-bg", label + " primary buttons");
	requireAa(
		variables,
		"button-text",
		"button-hover",
		label + " hovered primary buttons",
	);
	requireAa(
		variables,
		"toggle-segment-muted",
		"toggle-track-bg",
		label + " inactive theme segment",
	);
	requireAa(
		variables,
		"alert-info-text",
		"alert-info-bg",
		label + " info alert",
	);
	requireAa(
		variables,
		"alert-success-text",
		"alert-success-bg",
		label + " success alert",
	);
	requireAa(
		variables,
		"alert-warning-text",
		"alert-warning-bg",
		label + " warning alert",
	);
}

test("shared light and dark theme text tokens meet WCAG AA contrast", async () => {
	const css = await readFile(
		new URL("../public/theme.css", import.meta.url),
		"utf8",
	);
	const defaultLight = hexVariables(selectorBlock(css, ":root"));
	const systemDark = hexVariables(
		selectorBlock(
			css.slice(css.indexOf("@media (prefers-color-scheme: dark)")),
			":root",
		),
	);
	const manualLight = hexVariables(
		selectorBlock(css, 'html[data-theme="light"]'),
	);
	const manualDark = hexVariables(
		selectorBlock(css, 'html[data-theme="dark"]'),
	);

	assertThemeTextContrast(defaultLight, "default light");
	assertThemeTextContrast({ ...defaultLight, ...systemDark }, "automatic dark");
	assertThemeTextContrast(
		{ ...defaultLight, ...systemDark, ...manualLight },
		"manual light on dark OS",
	);
	assertThemeTextContrast(
		{ ...defaultLight, ...manualDark },
		"manual dark on light OS",
	);
	for (const token of ["primary-color", "secondary-color", "text-muted"]) {
		assert.equal(
			manualLight[token],
			defaultLight[token],
			"manual light resets " + token,
		);
		assert.equal(
			manualDark[token],
			systemDark[token],
			"manual dark sets " + token,
		);
	}
});

test("banner colors meet AA independently of the selected theme", async () => {
	const landing = await readFile(
		new URL("../public/landing-sections.css", import.meta.url),
		"utf8",
	);
	const layouts = await readFile(
		new URL("../public/page-layouts.css", import.meta.url),
		"utf8",
	);
	const palette = hexVariables(selectorBlock(landing, ":root"));
	for (const stop of ["hero-bg-start", "hero-bg-end"]) {
		requireAa(palette, "hero-fg", stop, "hero gradient " + stop);
	}
	assert.match(
		selectorBlock(landing, ".hero-section :is(.hero-title"),
		/color: var\(--hero-fg\)/,
	);
	assert.match(
		selectorBlock(layouts, ".site-content-page.page-security .hero-section"),
		/min-height: auto;/,
	);
	const card = selectorBlock(
		layouts,
		".site-content-page.page-security .resource-card",
	);
	assert.match(card, /background: var\(--bg-card\)/);
	assert.match(card, /color: var\(--text-primary\)/);
	assert.match(
		selectorBlock(layouts, ".site-content-page.page-security .resource-list a"),
		/color: var\(--link-color\)/,
	);
});

test("data views retain severity, scheduled, signal and control contrast in every theme", async () => {
	const [theme, tokens, globals] = await Promise.all(
		["public/theme.css", "app/design-tokens.css", "app/globals.css"].map(
			(path) => readFile(new URL(`../${path}`, import.meta.url), "utf8"),
		),
	);
	const light = hexVariables(selectorBlock(theme, ":root"));
	const base = hexVariables(selectorBlock(tokens, ":root"));
	const dark = hexVariables(
		selectorBlock(
			theme.slice(theme.indexOf("@media (prefers-color-scheme: dark)")),
			":root",
		),
	);
	const autoDark = hexVariables(
		selectorBlock(tokens, ':root:not([data-theme="light"])'),
	);
	const manualLight = hexVariables(
		selectorBlock(tokens, 'html[data-theme="light"]'),
	);
	const manualDark = hexVariables(
		selectorBlock(tokens, 'html[data-theme="dark"]'),
	);
	const aliases = {
		"ui-info-text": "alert-info-text",
		"ui-info-surface": "alert-info-bg",
		"ui-success-text": "alert-success-text",
		"ui-success-surface": "alert-success-bg",
		"ui-warning-text": "alert-warning-text",
		"ui-warning-surface": "alert-warning-bg",
		"ui-text-muted": "text-muted",
		"ui-text-secondary": "text-secondary",
		"ui-text-primary": "text-primary",
		"ui-link": "link-color",
		"ui-surface": "bg-primary",
		"ui-surface-muted": "bg-secondary",
		"ui-surface-card": "bg-card",
	};
	function semantic(variables: ThemeVars): ThemeVars {
		return {
			...variables,
			...Object.fromEntries(
				Object.entries(aliases).map(([key, value]) => [key, variables[value]]),
			),
		};
	}
	const palettes = {
		light: semantic({ ...light, ...base }),
		autoDark: semantic({ ...light, ...base, ...dark, ...autoDark }),
		manualLight: semantic({
			...light,
			...base,
			...dark,
			...autoDark,
			...hexVariables(selectorBlock(theme, 'html[data-theme="light"]')),
			...manualLight,
		}),
		manualDark: semantic({
			...light,
			...base,
			...hexVariables(selectorBlock(theme, 'html[data-theme="dark"]')),
			...manualDark,
		}),
	};
	const truenas = selectorBlock(globals, ".page-truenas");
	const scoped = hexVariables(truenas);
	const scopedAliases = Object.fromEntries(
		[...truenas.matchAll(/--(ui-[a-z-]+): var\(--(truenas-[a-z-]+)\);/g)].map(
			([, key, value]) => [key, scoped[value]],
		),
	);
	for (const [label, palette] of Object.entries(palettes)) {
		for (const [scope, colors] of Object.entries({
			site: palette,
			truenas: { ...palette, ...scoped, ...scopedAliases },
		})) {
			for (const state of [
				"danger",
				"info",
				"warning",
				"success",
				"scheduled",
				"severity-high",
			]) {
				if (scope === "truenas" && state === "severity-high") continue;
				requireAa(
					colors,
					`ui-${state}-text`,
					`ui-${state}-surface`,
					`${label} ${scope} ${state}`,
				);
				requireAa(
					colors,
					`ui-${state}-text`,
					"ui-surface-card",
					`${label} ${scope} signal ${state}`,
				);
			}
			for (const surface of [
				"ui-surface",
				"ui-surface-muted",
				"ui-surface-card",
			]) {
				for (const fg of [
					"ui-link",
					"ui-text-muted",
					"ui-text-secondary",
					"ui-text-primary",
				])
					requireAa(colors, fg, surface, `${label} ${scope} control ${fg}`);
			}
		}
	}
	assert.match(
		tokens,
		/:root:not\(\[data-theme="light"\]\)\s*\{\s*color-scheme: dark/,
	);
	assert.match(tokens, /html\[data-theme="light"\]\s*\{\s*color-scheme: light/);
	assert.match(tokens, /html\[data-theme="dark"\]\s*\{\s*color-scheme: dark/);
	assert.match(truenas, /color-scheme: dark/);
});
