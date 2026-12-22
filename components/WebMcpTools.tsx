"use client";

import { useLocale } from "next-intl";
import { useEffect } from "react";
import type { PublicWebMcpTool } from "@/lib/webmcp/publicTools";

type ToolManager = {
	registerTool: (
		tool: PublicWebMcpTool,
		options?: { signal?: AbortSignal },
	) => Promise<void>;
};

/**
 * Registers the public, read-only WebMCP tools when the browser exposes
 * `window.toolManager` (origin trial). Elsewhere it does nothing and the tool
 * module is never downloaded.
 */
export default function WebMcpTools() {
	const locale = useLocale() === "fr" ? "fr" : "en";

	useEffect(() => {
		const manager = (window as Window & { toolManager?: ToolManager })
			.toolManager;
		if (typeof manager?.registerTool !== "function") return;
		const controller = new AbortController();
		void import("@/lib/webmcp/publicTools").then(({ buildPublicTools }) => {
			if (controller.signal.aborted) return;
			for (const tool of buildPublicTools(locale)) {
				// Aborting the signal unregisters the tool (locale change, unmount).
				manager
					.registerTool(tool, { signal: controller.signal })
					.catch(() => undefined);
			}
		});
		return () => controller.abort();
	}, [locale]);

	return null;
}
