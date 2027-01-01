import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import HomelabServicesSection from "@/app/components/homelab/HomelabServicesSection";
import TopAnchor from "@/components/TopAnchor";
import { routing } from "@/i18n/routing";

type Props = { params: Promise<{ locale: string }> };
export const dynamic = "force-static";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
	const { locale } = await params;
	if (!hasLocale(routing.locales, locale)) return {};
	const t = await getTranslations({ locale, namespace: "homelab.section" });
	return { title: t("servicesLink"), robots: { index: false, follow: false } };
}

export default async function ServicesPage({ params }: Props) {
	const { locale } = await params;
	if (!hasLocale(routing.locales, locale)) notFound();
	setRequestLocale(locale);
	const t = await getTranslations("homelab.section");
	return (
		<div className="site-content-page page-dark page-truenas">
			<TopAnchor />
			<main id="main-content">
				<section className="hero-section">
					<div className="hero-content">
						<h1 className="hero-title">{t("servicesLink")}</h1>
					</div>
				</section>
				<HomelabServicesSection headingId="architecture-services" />
			</main>
		</div>
	);
}
