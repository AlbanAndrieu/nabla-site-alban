/** FastAPI's service-detail drawer resolves the canonical service slug. No credentials in URLs. */
export function fastApiServiceUrl(serviceId: string): string {
	const url = new URL("https://fastapi-sample.albandrieu.com/api");
	url.searchParams.set("ui_full", "1");
	if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(serviceId))
		url.searchParams.set("service", serviceId);
	return url.href;
}
