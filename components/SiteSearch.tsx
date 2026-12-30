"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { SiteSearchPage } from "@/lib/siteSearch";
import { searchSitePages } from "@/lib/siteSearchQuery";
import styles from "./SiteSearch.module.css";

export default function SiteSearch({ locale }: { locale: "en" | "fr" }) {
	const t = useTranslations("site.search");
	const id = useId();
	const dialog = useRef<HTMLDialogElement>(null);
	const input = useRef<HTMLInputElement>(null);
	const opener = useRef<HTMLElement | null>(null);
	const request = useRef<AbortController | null>(null);
	const [index, setIndex] = useState<SiteSearchPage[] | null>(null);
	const [state, setState] = useState<"idle" | "loading" | "ready" | "error">(
		"idle",
	);
	const [query, setQuery] = useState("");
	const load = useCallback(async () => {
		request.current?.abort();
		const controller = new AbortController();
		request.current = controller;
		const timer = setTimeout(() => controller.abort(), 5000);
		setState("loading");
		try {
			const response = await fetch(`/api/site-search/${locale}`, {
				signal: controller.signal,
			});
			if (!response.ok) throw new Error("INDEX_UNAVAILABLE");
			const pages: SiteSearchPage[] = await response.json();
			if (!Array.isArray(pages)) throw new Error("INDEX_INVALID");
			if (request.current === controller) {
				setIndex(pages);
				setState("ready");
			}
		} catch {
			if (request.current === controller) setState("error");
		} finally {
			clearTimeout(timer);
		}
	}, [locale]);
	const open = useCallback(() => {
		if (dialog.current?.open) return;
		opener.current =
			document.activeElement instanceof HTMLElement
				? document.activeElement
				: null;
		dialog.current?.showModal();
		input.current?.focus();
		if (state === "idle") void load();
	}, [load, state]);
	useEffect(() => {
		const shortcut = (event: KeyboardEvent) => {
			if (
				(event.ctrlKey || event.metaKey) &&
				!event.altKey &&
				event.key.toLowerCase() === "k"
			) {
				event.preventDefault();
				open();
			}
		};
		document.addEventListener("keydown", shortcut);
		return () => document.removeEventListener("keydown", shortcut);
	}, [open]);
	useEffect(
		() => () => {
			request.current?.abort();
			request.current = null;
		},
		[],
	);
	const results = index ? searchSitePages(index, query) : [];
	return (
		<>
			<button
				className={styles.trigger}
				type="button"
				onClick={open}
				aria-label={t("open")}
				aria-haspopup="dialog"
				aria-controls={id}
			>
				<span aria-hidden="true">⌕</span>
			</button>
			<dialog
				className={styles.dialog}
				ref={dialog}
				id={id}
				aria-labelledby={`${id}-title`}
				onClose={() => {
					setQuery("");
					opener.current?.focus();
				}}
			>
				<div className={styles.heading}>
					<h2 id={`${id}-title`}>{t("title")}</h2>
					<button type="button" onClick={() => dialog.current?.close()}>
						{t("close")}
					</button>
				</div>
				<label htmlFor={`${id}-query`}>{t("label")}</label>
				<input
					ref={input}
					id={`${id}-query`}
					type="search"
					value={query}
					onChange={(event) => setQuery(event.target.value)}
					onKeyDown={(event) => {
						// Un champ « search » rempli absorbe le premier Échap pour se vider.
						if (event.key !== "Escape") return;
						event.preventDefault();
						dialog.current?.close();
					}}
					autoComplete="off"
					maxLength={200}
				/>
				<p role="status" aria-live="polite">
					{state === "loading"
						? t("loading")
						: state === "error"
							? t("error")
							: !query.trim()
								? t("empty")
								: t("count", { count: results.length })}
				</p>
				{state === "error" && (
					<button type="button" onClick={() => void load()}>
						{t("retry")}
					</button>
				)}
				{state === "ready" && query.trim() && results.length === 0 && (
					<Link
						href={locale === "fr" ? "/fr/contact" : "/contact"}
						onClick={() => dialog.current?.close()}
					>
						{t("contact")}
					</Link>
				)}
				{state === "ready" && (
					<ul className={styles.results}>
						{results.map((result) => (
							<li key={result.href}>
								<Link
									href={result.href}
									prefetch={false}
									onClick={() => dialog.current?.close()}
								>
									{result.title}
								</Link>
								{result.pageTitle !== result.title && <p>{result.pageTitle}</p>}
								<p>{result.description}</p>
							</li>
						))}
					</ul>
				)}
			</dialog>
		</>
	);
}
