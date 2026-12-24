import { buildSiteSearchIndex } from "@/lib/siteSearch";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
	return [{ locale: "en" }, { locale: "fr" }];
}

export async function GET(
	_request: Request,
	{ params }: { params: Promise<{ locale: string }> },
) {
	const { locale } = await params;
	if (locale !== "en" && locale !== "fr") {
		return new Response(null, { status: 404 });
	}
	return Response.json(buildSiteSearchIndex(locale));
}
