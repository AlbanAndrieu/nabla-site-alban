"use client";

import { useTranslations } from "next-intl";
import { type FormEvent, useEffect, useState } from "react";

type State =
	| { kind: "loading" }
	| { kind: "disabled" }
	| { kind: "signedOut"; error?: "invalid" | "unavailable" }
	| { kind: "signedIn"; email: string };

const JSON_HEADERS = { "content-type": "application/json" };

// Le jeton reste dans un cookie HttpOnly : seul l'état de session est lu ici.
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

export default function AccountClient() {
	const t = useTranslations("account");
	const [state, setState] = useState<State>({ kind: "loading" });
	const [busy, setBusy] = useState(false);

	useEffect(() => {
		const controller = new AbortController();
		fetchSession(controller.signal).then((next) => {
			if (!controller.signal.aborted) setState(next);
		});
		return () => controller.abort();
	}, []);

	async function signIn(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const form = event.currentTarget;
		const data = new FormData(form);
		setBusy(true);
		try {
			const res = await fetch("/api/auth/login", {
				method: "POST",
				headers: JSON_HEADERS,
				body: JSON.stringify({
					email: data.get("email"),
					password: data.get("password"),
				}),
			});
			form.reset();
			if (res.ok) return setState(await fetchSession());
			setState({
				kind: "signedOut",
				error: res.status === 401 ? "invalid" : "unavailable",
			});
		} catch {
			setState({ kind: "signedOut", error: "unavailable" });
		} finally {
			setBusy(false);
		}
	}

	async function signOut() {
		setBusy(true);
		await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
		setBusy(false);
		setState({ kind: "signedOut" });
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
				<form onSubmit={signIn} aria-describedby="account-intro">
					<p id="account-intro">{t("intro")}</p>
					{state.error && <p role="alert">{t(`error.${state.error}`)}</p>}
					<div className="form-floating">
						<input
							type="email"
							id="account-email"
							name="email"
							className="form-control"
							autoComplete="username"
							maxLength={254}
							required
						/>
						<label htmlFor="account-email">{t("emailLabel")}</label>
					</div>
					<div className="form-floating">
						<input
							type="password"
							id="account-password"
							name="password"
							className="form-control"
							autoComplete="current-password"
							maxLength={256}
							required
						/>
						<label htmlFor="account-password">{t("passwordLabel")}</label>
					</div>
					<button
						type="submit"
						className="w-100 btn btn-lg btn-primary"
						disabled={busy}
					>
						{busy ? t("submitting") : t("submit")}
					</button>
				</form>
			)}
		</section>
	);
}
