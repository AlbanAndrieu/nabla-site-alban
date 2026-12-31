"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import styles from "./HeaderDisclosure.module.css";

const STORAGE_KEY = "site-theme-preference";
const SYSTEM_DARK = "(prefers-color-scheme: dark)";
const MODES = [
	{ theme: "light", icon: "☀️" },
	{ theme: "dark", icon: "🌙" },
	{ theme: "auto", icon: "🌓" },
] as const;

type ThemePreference = (typeof MODES)[number]["theme"];

const LABELS = {
	en: {
		region: "Display theme",
		group: "Color mode",
		light: "Light",
		dark: "Dark",
		auto: "Auto (system)",
	},
	fr: {
		region: "Thème d’affichage",
		group: "Mode de couleur",
		light: "Clair",
		dark: "Sombre",
		auto: "Automatique (système)",
	},
} as const;

function readPreference(): ThemePreference {
	try {
		const stored = localStorage.getItem(STORAGE_KEY);
		return MODES.find(({ theme }) => theme === stored)?.theme ?? "auto";
	} catch {
		return "auto";
	}
}

function applyPreference(preference: ThemePreference) {
	const system = matchMedia(SYSTEM_DARK).matches ? "dark" : "light";
	const theme = preference === "auto" ? system : preference;
	document.documentElement.dataset.theme = theme;
	window.dispatchEvent(
		new CustomEvent("themechange", { detail: { theme, preference } }),
	);
}

function choosePreference(preference: ThemePreference) {
	// site-widgets.js, présent sur certaines pages, enregistre aussi la mesure d'audience.
	if (window.themeToggle) {
		window.themeToggle.set(preference);
		return;
	}
	try {
		localStorage.setItem(STORAGE_KEY, preference);
	} catch {
		// Stockage indisponible : le thème s'applique à la page courante.
	}
	applyPreference(preference);
}

function subscribe(onChange: () => void) {
	window.addEventListener("themechange", onChange);
	window.addEventListener("storage", onChange);
	return () => {
		window.removeEventListener("themechange", onChange);
		window.removeEventListener("storage", onChange);
	};
}

/** Même identifiant et mêmes classes que site-widgets.js, qui n'injecte alors pas son propre bouton. */
export default function ThemeToggle({ locale }: { locale: "en" | "fr" }) {
	const labels = LABELS[locale];
	const [open, setOpen] = useState(false);
	const root = useRef<HTMLElement>(null);
	const trigger = useRef<HTMLButtonElement>(null);
	const preference = useSyncExternalStore(
		subscribe,
		readPreference,
		() => null,
	);

	useEffect(() => {
		const media = matchMedia(SYSTEM_DARK);
		const onSystemChange = () => {
			if (readPreference() === "auto") applyPreference("auto");
		};
		media.addEventListener("change", onSystemChange);
		return () => media.removeEventListener("change", onSystemChange);
	}, []);

	useEffect(() => {
		if (!open) return;
		const closeOutside = (event: PointerEvent) => {
			if (event.target instanceof Node && !root.current?.contains(event.target))
				setOpen(false);
		};
		const escape = (event: KeyboardEvent) => {
			if (event.key === "Escape") {
				setOpen(false);
				trigger.current?.focus();
			}
		};
		document.addEventListener("pointerdown", closeOutside);
		document.addEventListener("keydown", escape);
		return () => {
			document.removeEventListener("pointerdown", closeOutside);
			document.removeEventListener("keydown", escape);
		};
	}, [open]);

	return (
		<section
			id="theme-toggle-root"
			ref={root}
			className={`theme-toggle ${styles.root}`}
			aria-label={labels.region}
		>
			<button
				ref={trigger}
				type="button"
				className={styles.trigger}
				aria-label={labels.region}
				aria-expanded={open}
				aria-controls="theme-options"
				onClick={() => setOpen(!open)}
			>
				<span aria-hidden="true">
					{MODES.find(({ theme }) => theme === preference)?.icon ?? "🌓"}
				</span>
				<span className={styles.label}>{labels[preference ?? "auto"]}</span>
			</button>
			<div
				id="theme-options"
				className={`${styles.panel} ${styles.themePanel}`}
				hidden={!open}
			>
				{MODES.map(({ theme, icon }) => (
					<button
						key={theme}
						type="button"
						className={`theme-toggle__btn ${styles.action}`}
						data-theme={theme}
						aria-label={labels[theme]}
						aria-pressed={preference === theme}
						onClick={() => choosePreference(theme)}
					>
						<span aria-hidden="true">{icon}</span>
						{labels[theme]}
					</button>
				))}
			</div>
		</section>
	);
}
