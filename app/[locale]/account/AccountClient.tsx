"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

const ERROR_KEYS = [
	"failed",
	"denied",
	"unavailable",
	"email_not_verified",
] as const;
type ErrorKey = (typeof ERROR_KEYS)[number];

type State =
	| { kind: "loading" }
	| { kind: "disabled" }
	| { kind: "signedOut"; error?: ErrorKey }
	| { kind: "signedIn"; email: string };

// Le jeton ne quitte jamais le serveur : seul l'état de session est lu ici.
async function fetchSession(signal?: AbortSignal): Promise<State> {
	try {
		const res = await fetch("/api/auth/session", { cache: "no-store", signal });
		if (res.status === 404) return { kind: "disabled" };
		const data = (await res.json()) as {
			authenticated?: boolean;
			email?: string;
		};
		return data.authenticated
			? { kind: "signedIn", email: String(data.email ?? "") }
			: { kind: "signedOut" };
	} catch {
		return { kind: "signedOut", error: "unavailable" };
	}
}

// Code posé par /api/auth/callback : lu une fois, retiré de l'URL, jamais affiché tel quel.
function takeAuthError(): ErrorKey | undefined {
	const params = new URLSearchParams(window.location.search);
	const code = params.get("auth_error");
	if (code === null) return undefined;
	params.delete("auth_error");
	const query = params.toString();
	window.history.replaceState(
		null,
		"",
		`${window.location.pathname}${query ? `?${query}` : ""}`,
	);
	return ERROR_KEYS.find((key) => key === code) ?? "failed";
}

export default function AccountClient() {
	const t = useTranslations("account");
	const locale = useLocale();
	const [state, setState] = useState<State>({ kind: "loading" });
	const [busy, setBusy] = useState(false);
	// Le double montage de React en dev ne doit pas perdre l'erreur déjà retirée de l'URL.
	const authError = useRef<ErrorKey | undefined>(undefined);

	useEffect(() => {
		authError.current ??= takeAuthError();
		const controller = new AbortController();
		fetchSession(controller.signal).then((next) => {
			if (controller.signal.aborted) return;
			setState(
				next.kind === "signedOut" && authError.current
					? { kind: "signedOut", error: authError.current }
					: next,
			);
		});
		return () => controller.abort();
	}, []);

	// Le serveur efface le cookie du site puis renvoie la fin de session Keycloak,
	// sans quoi la session SSO survivrait et la connexion suivante serait silencieuse.
	async function signOut() {
		setBusy(true);
		try {
			const res = await fetch(`/api/auth/logout?locale=${locale}`, {
				method: "POST",
			});
			const data = (await res.json()) as { logoutUrl?: unknown };
			if (res.ok && typeof data.logoutUrl === "string")
				return window.location.assign(data.logoutUrl);
		} catch {
			// L'état réel est relu ci-dessous.
		}
		setState(await fetchSession());
		setBusy(false);
	}

	return (
		<section className="form-signin" aria-labelledby="account-heading">
			<h1 id="account-heading" className="h3 mb-3 fw-normal">
				{t("heading")}
			</h1>
			<div aria-live="polite">
				{state.kind === "loading" && <p>{t("loading")}</p>}
				{state.kind === "disabled" && <p>{t("disabled")}</p>}
				{state.kind === "signedIn" && (
					<>
						<p>{t("signedInAs", { email: state.email })}</p>
						<button
							type="button"
							className="w-100 btn btn-lg btn-primary"
							onClick={signOut}
							disabled={busy}
						>
							{t("signOut")}
						</button>
					</>
				)}
			</div>
			{state.kind === "signedOut" && (
				<div>
					<p id="account-intro">{t("intro")}</p>
					{state.error && <p role="alert">{t(`error.${state.error}`)}</p>}
					<a
						className="w-100 btn btn-lg btn-primary"
						href={`/api/auth/login?locale=${locale}`}
						aria-describedby="account-intro"
					>
						{t("submit")}
					</a>
				</div>
			)}
		</section>
	);
}
