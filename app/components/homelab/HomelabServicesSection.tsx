import { getLocale, getTranslations } from "next-intl/server";
import SectionHeading from "@/components/SectionHeading";
import ActionLink from "@/components/ui/ActionLink";
import HomelabPrivateServices from "./HomelabPrivateServices";
import styles from "./HomelabServicesSection.module.css";

type Props = { headingId?: string; summary?: boolean };

/**
 * Anonymous visitors see only the editorial platform overview; the owner
 * network or Cloudflare Access additionally loads the private service views.
 */
export default async function HomelabServicesSection({
	headingId = "homelab-services",
	summary = false,
}: Props) {
	const [t, locale] = await Promise.all([
		getTranslations("homelab.section"),
		getLocale(),
	]);
	const prefix = locale === "fr" ? "/fr" : "";
	return (
		<section
			className="stack-page-hero py-5 homelab-services-section page-truenas-apps"
			aria-labelledby={headingId}
		>
			<div className="container">
				<div className={styles.sectionHeader}>
					<SectionHeading id={headingId} iconClass="fa-server">
						{t("title")}
					</SectionHeading>
				</div>
				{summary && (
					<div className="d-flex flex-wrap gap-2 mb-3">
						<ActionLink href={`${prefix}/architecture`}>
							{t("architectureLink")}
						</ActionLink>
						<ActionLink href={`${prefix}/services`} variant="secondary">
							{t("servicesLink")}
						</ActionLink>
					</div>
				)}
				<HomelabPrivateServices summary={summary} />
			</div>
		</section>
	);
}
