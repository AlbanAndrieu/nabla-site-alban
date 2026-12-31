"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import {
	type ProfileSession,
	parseProfileRole,
	parseProfileSession,
} from "@/lib/siteProfile";
import styles from "./HeaderDisclosure.module.css";

export default function SiteProfileMenu({ locale }: { locale: "fr" | "en" }) {
	const t = useTranslations("profileMenu");
	const [session, setSession] = useState<ProfileSession>({ kind: "loading" });
	const [role, setRole] = useState<"public" | "service" | "owner">("public");
	const [open, setOpen] = useState(false);
	const [busy, setBusy] = useState(false);
	const [failed, setFailed] = useState(false);
	const root = useRef<HTMLDivElement>(null);
	const trigger = useRef<HTMLButtonElement>(null);

	useEffect(() => {
		let controller = new AbortController();
		const refresh = async () => {
			controller.abort();
			controller = new AbortController();
			const signal = controller.signal;
			try {
				const response = await fetch("/api/auth/session", {
					cache: "no-store",
					signal: AbortSignal.any([signal, AbortSignal.timeout(5000)]),
				});
				const data: unknown = await response.json().catch(() => null);
				if (!signal.aborted)
					setSession(parseProfileSession(response.status, data));
			} catch {
				if (!signal.aborted) setSession({ kind: "unavailable" });
			}
		};
		void refresh();
		window.addEventListener("focus", refresh);
		return () => {
			controller.abort();
			window.removeEventListener("focus", refresh);
		};
	}, []);

	useEffect(() => {
		if (!open) return;
		let controller = new AbortController();
		const refresh = async () => {
			controller.abort();
			controller = new AbortController();
			const signal = controller.signal;
			try {
				const response = await fetch("/api/homelab-access", {
					cache: "no-store",
					signal: AbortSignal.any([signal, AbortSignal.timeout(5000)]),
				});
				const data: unknown = response.ok ? await response.json() : null;
				if (!signal.aborted) setRole(parseProfileRole(data));
			} catch {
				if (!signal.aborted) setRole("public");
			}
		};
		void refresh();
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
		window.addEventListener("focus", refresh);
		document.addEventListener("pointerdown", closeOutside);
		document.addEventListener("keydown", escape);
		return () => {
			controller.abort();
			window.removeEventListener("focus", refresh);
			document.removeEventListener("pointerdown", closeOutside);
			document.removeEventListener("keydown", escape);
		};
	}, [open]);

	async function signOut() {
		setBusy(true);
		setFailed(false);
		try {
			const response = await fetch(`/api/auth/logout?locale=${locale}`, {
				method: "POST",
				signal: AbortSignal.timeout(5000),
			});
			const data = (await response.json()) as { logoutUrl?: unknown };
			if (response.ok && typeof data.logoutUrl === "string") {
				setSession({ kind: "anonymous" });
				setRole("public");
				window.location.assign(data.logoutUrl);
				return;
			}
		} catch {
			// Ne pas déclarer une déconnexion sans réponse confirmée.
		}
		setBusy(false);
		setFailed(true);
	}

	const connected = session.kind === "connected";
	const account = locale === "fr" ? "/fr/account" : "/account";
	const status = t(session.kind);

	return (
		<div className={styles.root} ref={root}>
			<button
				type="button"
				ref={trigger}
				className={styles.trigger}
				aria-expanded={open}
				aria-controls="site-profile-panel"
				aria-label={t("trigger", { status })}
				onClick={() => {
					if (!open) setRole("public");
					setOpen(!open);
				}}
			>
				{session.kind === "connected" ? (
					<span aria-hidden="true">
						{session.email.slice(0, 1).toUpperCase()}
					</span>
				) : (
					<i className="fas fa-user" aria-hidden="true" />
				)}
				<span className={styles.label}>
					{connected ? t("profile") : status}
				</span>
			</button>
			<div id="site-profile-panel" className={styles.panel} hidden={!open}>
				{open && (
					<>
						<p role="status">{status}</p>
						{session.kind === "connected" && <p>{session.email}</p>}
						<p role="status">
							<strong>{t(role)}</strong> — {t(`${role}Detail`)}
						</p>
						{connected ? (
							<>
								<a className={styles.action} href={account}>
									{t("account")}
								</a>
								<button
									className={styles.action}
									type="button"
									disabled={busy}
									onClick={signOut}
								>
									{t("signOut")}
								</button>
								{failed && <p role="alert">{t("logoutError")}</p>}
							</>
						) : session.kind !== "disabled" && session.kind !== "loading" ? (
							<a
								className={styles.action}
								href={`/api/auth/login?locale=${locale}`}
							>
								{t("anonymous")}
							</a>
						) : null}
					</>
				)}
			</div>
		</div>
	);
}
