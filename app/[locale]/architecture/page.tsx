import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import BillOfMaterialsSection from "@/app/components/truenas/BillOfMaterialsSection";
import HardwareSection from "@/app/components/truenas/HardwareSection";
import HomeLabSection from "@/app/components/truenas/HomeLabSection";
import NablaProjectSection from "@/app/components/truenas/NablaProjectSection";
import ToolsSection from "@/app/components/truenas/ToolsSection";
import SectionHeading from "@/components/SectionHeading";
import SiteWidgetsScript from "@/components/SiteWidgetsScript";
import TopAnchor from "@/components/TopAnchor";
import ActionLink from "@/components/ui/ActionLink";
import { routing } from "@/i18n/routing";
import { architectureMetadata } from "@/lib/architectureMetadata";
import { buildPageMetadata } from "@/lib/socialMetadata";
import ArchitecturePrivateViews from "./ArchitecturePrivateViews";

type ArchitecturePageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({
	params,
}: ArchitecturePageProps): Promise<Metadata> {
	const { locale } = await params;
	if (!hasLocale(routing.locales, locale)) return {};
	return buildPageMetadata({
		...architectureMetadata(locale),
		slug: "architecture",
		locale,
	});
}

export default async function ArchitecturePage({
	params,
}: ArchitecturePageProps) {
	const { locale } = await params;
	if (!hasLocale(routing.locales, locale)) notFound();
	setRequestLocale(locale);
	const french = locale === "fr";
	const prefix = french ? "/fr" : "";

	return (
		<div className="site-content-page page-dark page-truenas architecture-page">
			<TopAnchor />
			<main id="main-content">
				<section
					id="architecture-overview"
					className="hero-section"
					aria-labelledby="architecture-title"
				>
					<div className="hero-content">
						<h1 id="architecture-title" className="hero-title">
							{french ? "Architecture Nabla" : "Nabla architecture"}
						</h1>
						<p className="hero-subtitle">
							{french
								? "Une plateforme auto-hébergée pour la sécurité, les services et l’IA."
								: "A self-hosted platform for security, services, and AI."}
						</p>
						<div className="d-flex flex-wrap gap-2 justify-content-center">
							<ActionLink href={`${prefix}/ai`} variant="secondary">
								AI
							</ActionLink>
							<ActionLink href={`${prefix}/truenas`} variant="secondary">
								TrueNAS
							</ActionLink>
							<span id="architecture-services">
								<ActionLink href={`${prefix}/services`} variant="secondary">
									Services
								</ActionLink>
							</span>
							<ActionLink href={`${prefix}/nabla`} variant="secondary">
								Nabla
							</ActionLink>
						</div>
					</div>
				</section>
				<ArchitecturePrivateViews locale={locale} />
				<section
					id="declared-observed-architecture"
					className="content-section"
					aria-labelledby="architecture-principles"
				>
					<div className="container py-5">
						<SectionHeading
							id="architecture-principles"
							iconClass="fa-diagram-project"
						>
							{french ? "Principes d’architecture" : "Architecture principles"}
						</SectionHeading>
						<p>
							{french
								? "La plateforme distingue configuration déclarative, exécution et observation. Les relations détaillées, chemins réseau et preuves de santé sont réservés au propriétaire."
								: "The platform separates declared configuration, runtime and observation. Detailed dependencies, network paths and health evidence are owner-only."}
						</p>
					</div>
				</section>
				<details className="container py-4">
					<summary className="h5">
						{french
							? "Matériel et outils du homelab"
							: "Homelab hardware and tools"}
					</summary>
					<HomeLabSection showNetwork={false} />
					<HardwareSection />
					<BillOfMaterialsSection />
					<ToolsSection />
					<NablaProjectSection nablaHref={`${prefix}/nabla`} />
				</details>
			</main>
			<SiteWidgetsScript />
		</div>
	);
}
