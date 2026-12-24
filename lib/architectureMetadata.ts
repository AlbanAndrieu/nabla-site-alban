import type { AppLocale } from "@/i18n/routing";

export function architectureMetadata(locale: AppLocale) {
	const french = locale === "fr";
	return {
		title: french
			? "Architecture de la plateforme Nabla"
			: "Nabla platform architecture",
		description: french
			? "Principes de la plateforme : infrastructure, sécurité et observabilité. Les topologies opérationnelles restent privées."
			: "Platform principles: infrastructure, security, and observability. Operational topologies are private.",
	};
}
