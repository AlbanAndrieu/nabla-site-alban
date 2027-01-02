import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";

import SiteWidgetsScript from "@/components/SiteWidgetsScript";
import TopAnchor from "@/components/TopAnchor";
import { routing } from "@/i18n/routing";
import { buildPageMetadata } from "@/lib/socialMetadata";

import HomelabServicesSection from "../../components/homelab/HomelabServicesSection";
import HeroSection from "../../components/truenas/HeroSection";

type Props = { params: Promise<{ locale: string }> };

// Public shell only: interactive data remains client-side and OWNER APIs stay gated.
export const dynamic = "force-static";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
	const { locale } = await params;
	if (!hasLocale(routing.locales, locale)) return {};
	const t = await getTranslations({ locale, namespace: "truenas.page.meta" });

	return buildPageMetadata({
		title: t("title"),
		description: t("description"),
		slug: "truenas",
		locale,
	});
}

export default async function TruenasPage({ params }: Props) {
	const { locale } = await params;
	if (!hasLocale(routing.locales, locale)) notFound();
	setRequestLocale(locale);

	return (
		<div className="site-content-page page-dark page-truenas">
			<TopAnchor />
			<main id="main-content">
				<HeroSection />
				<HomelabServicesSection headingId="truenas-services" summary />
			</main>
			<SiteWidgetsScript />
		</div>
	);
}
