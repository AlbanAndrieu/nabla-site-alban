"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import styles from "./HomelabServicesSection.module.css";
import useAuthorizedLayoutHold from "./useAuthorizedLayoutHold";
import useHomelabAccess from "./useHomelabAccess";

// Loaded only after the server confirmed owner access, so anonymous visitors
// never download nor render the operational views.
const HomelabServicesBlock = dynamic(() => import("./HomelabServicesBlock"), {
	ssr: false,
});
const HomelabServiceSummary = dynamic(() => import("./HomelabServiceSummary"), {
	ssr: false,
});
const HomelabOperationsDisclosure = dynamic(
	() => import("./HomelabOperationsDisclosure"),
	{ ssr: false },
);

/**
 * Barre d'accès : rend visible le parcours de connexion existant (Keycloak via
 * /api/auth/login) avec une autorisation OWNER explicite, décidée par
 * /api/homelab-access (réseau de confiance, Cloudflare Access ou sujet Keycloak autorisé).
 */
function OwnerAccessBar({
	trusted,
	showDiagnostic,
	summary = false,
}: Readonly<{ trusted: boolean; showDiagnostic: boolean; summary?: boolean }>) {
	const t = useTranslations("homelab.access");
	const locale = useLocale();
	return (
		<nav
			className={styles.ownerAccessBar}
			aria-label={t("label")}
			data-homelab-owner-access={trusted ? "trusted" : "public"}
		>
			<p className="mb-0">{trusted ? t("trusted") : t("public")}</p>
			{trusted ? null : (
				<>
					<a
						className="btn btn-outline-primary btn-sm"
						href={`/api/auth/login?locale=${locale}&returnPage=${summary ? "truenas" : "services"}`}
						aria-describedby="homelab-owner-access-hint"
						data-homelab-owner-login
					>
						<i
							className="fa-solid fa-right-to-bracket me-1"
							aria-hidden="true"
						/>
						{t("login")}
					</a>
					{showDiagnostic ? (
						<Link
							className={styles.ownerDiagnosticLink}
							href="/api/homelab-access?diagnose=1"
							prefetch={false}
							rel="nofollow"
						>
							{t("diagnostic")}
						</Link>
					) : null}
					<p id="homelab-owner-access-hint" className="small mb-0 w-100">
						{t("hint")}
					</p>
				</>
			)}
		</nav>
	);
}

/** Owner-only evidence; visitors receive only the permitted SERVICE directory. */
export default function HomelabPrivateServices({
	summary = false,
}: Readonly<{ summary?: boolean }>) {
	const french = useLocale() === "fr";
	const access = useHomelabAccess();
	const { regionRef, reservedHeight } = useAuthorizedLayoutHold(
		access === "trusted" || access === "readonly",
	);
	if (access === "pending") {
		return (
			<div
				data-homelab-access-rechecking
				aria-hidden="true"
				style={{ minHeight: reservedHeight }}
			/>
		);
	}
	if (access === "denied")
		return (
			<>
				<OwnerAccessBar
					trusted={false}
					showDiagnostic={false}
					summary={summary}
				/>
				<p data-homelab-private-denied>
					<Link
						href="/api/homelab-access?diagnose=1"
						prefetch={false}
						rel="nofollow"
						data-homelab-access-diagnostic
					>
						{french ? "Diagnostic d’accès" : "Access diagnostics"}
					</Link>
				</p>
			</>
		);
	if (access === "readonly")
		return (
			<div ref={regionRef} data-homelab-access-region>
				<OwnerAccessBar trusted={false} showDiagnostic summary={summary} />
				<div data-homelab-public-readonly-view>
					{summary ? (
						<HomelabServiceSummary readOnly />
					) : (
						<HomelabServicesBlock readOnly />
					)}
				</div>
			</div>
		);
	return (
		<div ref={regionRef} data-homelab-access-region>
			<div data-homelab-private-view>
				<OwnerAccessBar trusted showDiagnostic={false} />
				<div className={styles.serviceFirst} data-service-first-homelab-view>
					{summary ? (
						<HomelabServiceSummary readOnly={false} />
					) : (
						<HomelabServicesBlock />
					)}
				</div>
				{!summary && <HomelabOperationsDisclosure />}
			</div>
		</div>
	);
}
