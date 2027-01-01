import { defineConfig } from "@playwright/test";
import { uxAuditOrigin } from "./scripts/lib/uxSmokePlan";

// Isolated opt-in test suite; intentionally not part of the default CI projects.
export default defineConfig({
	testDir: "./tests-ux",
	workers: 1,
	retries: 0,
	forbidOnly: true,
	reporter: "list",
	timeout: 60_000,
	use: {
		baseURL: uxAuditOrigin(process.env.UX_AUDIT_PORT),
		browserName: "chromium",
		serviceWorkers: "block",
		storageState: { cookies: [], origins: [] },
		trace: "off",
		screenshot: "off",
		video: "off",
	},
});
