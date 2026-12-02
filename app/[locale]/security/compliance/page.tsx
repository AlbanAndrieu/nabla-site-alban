import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import ComplianceExplorer, {
	type ComplianceFilterCopy,
	type ComplianceGroup,
} from "@/components/security/ComplianceExplorer";
import SecurityNav from "@/components/security/SecurityNav";
import TopAnchor from "@/components/TopAnchor";
import Container from "@/components/ui/Container";
import { routing } from "@/i18n/routing";
import { buildPageMetadata } from "@/lib/socialMetadata";

type Props = { params: Promise<{ locale: string }> };

export const dynamic = "force-static";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
	const { locale } = await params;
	if (!hasLocale(routing.locales, locale)) return {};
	const t = await getTranslations({ locale, namespace: "compliancePage" });
	return buildPageMetadata({
		title: t("title"),
		description: t("lead"),
		slug: "security/compliance",
		locale,
	});
}

export default async function CompliancePage({ params }: Props) {
	const { locale } = await params;
	if (!hasLocale(routing.locales, locale)) notFound();
	setRequestLocale(locale);
	const t = await getTranslations({ locale, namespace: "compliancePage" });
	const groups = t.raw("groups") as ComplianceGroup[];
	const filters = t.raw("filters") as ComplianceFilterCopy;

	return (
		<div className="site-content-page page-security">
			<TopAnchor />
			<header className="hero-section">
				<Container>
					<h1>{t("title")}</h1>
					<p>{t("lead")}</p>
				</Container>
			</header>
			<main id="main-content" className="security-resources">
				<SecurityNav locale={locale} active="compliance" />
				<Container>
					<ComplianceExplorer groups={groups} copy={filters} />
				</Container>
			</main>
		</div>
	);
}
