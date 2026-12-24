/**
 * Add a non-secret GitHub Actions run receipt to the private job summary.
 * The scan marker is spoofable; this receipt is not a scanner completion
 * certificate and does not permit any WAF or rate-limit bypass.
 */
import { appendFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

// Fichier identique dans les deux sites (source commune : nabla-openclaw).
const REPOSITORIES = new Set([
	"AlbanAndrieu/nabla-site-alban",
	"AlbanAndrieu/nabla-site-bababou",
]);
const TOOLS = new Set(["nuclei", "zap"]);
const OUTCOMES = new Set(["success", "failure", "cancelled", "skipped"]);
const SHA = /^[a-f0-9]{40}$/;
const RUN = /^[0-9]{1,20}$/;
const ATTEMPT = /^[0-9]{1,4}$/;

// Éviter la coercition implicite des nombres ou tableaux dans les reçus JSON.
const matchesString = (pattern, value) =>
	typeof value === "string" && pattern.test(value);

export function makeScanReceipt(env, tool, outcome, observedAt = new Date()) {
	if (
		!TOOLS.has(tool) ||
		!OUTCOMES.has(outcome) ||
		!REPOSITORIES.has(env.GITHUB_REPOSITORY) ||
		!matchesString(RUN, env.GITHUB_RUN_ID) ||
		!matchesString(ATTEMPT, env.GITHUB_RUN_ATTEMPT) ||
		!matchesString(SHA, env.GITHUB_SHA) ||
		!(observedAt instanceof Date) ||
		!Number.isFinite(observedAt.getTime())
	) {
		throw new Error("SCAN_RECEIPT_INVALID_CONTEXT");
	}
	const deployed = tool === "zap" ? env.DEPLOYED_SHA : null;
	if (tool === "zap" && !matchesString(SHA, deployed)) {
		throw new Error("SCAN_RECEIPT_MISSING_DEPLOYED_SHA");
	}
	const site = env.GITHUB_REPOSITORY.split("/")[1];
	const marker = site + "/" + tool + "/" + env.GITHUB_RUN_ID;
	return {
		schema_version: 1,
		marker,
		github_run_id: env.GITHUB_RUN_ID,
		github_run_attempt: Number(env.GITHUB_RUN_ATTEMPT),
		workflow_sha: env.GITHUB_SHA,
		deployed_sha: deployed,
		scanner_step_outcome: outcome,
		observed_at: observedAt.toISOString(),
		provenance: "UNVERIFIED_BY_THIS_RECEIPT",
		scan_completion: "NOT_ATTESTED_BY_THIS_RECEIPT",
	};
}

export function formatScanReceipt(receipt) {
	// All fields originate in strict allowlists, SHA/run regexes or ISO UTC.
	// Never include targets, URLs, credentials, response or document content.
	return [
		"### Security scan run correlation (non-authenticating)",
		"",
		"```json",
		JSON.stringify(receipt),
		"```",
		"",
		"Join against the independently verified GitHub run, source IP, UTC time window and edge logs. A marker alone never authenticates traffic.",
		"",
	].join("\n");
}

function main(args, env = process.env) {
	if (args.length !== 2 || !env.GITHUB_STEP_SUMMARY) {
		throw new Error("SCAN_RECEIPT_USAGE");
	}
	const receipt = makeScanReceipt(env, args[0], args[1]);
	appendFileSync(env.GITHUB_STEP_SUMMARY, formatScanReceipt(receipt), {
		encoding: "utf8",
		flag: "a",
		mode: 0o600,
	});
	console.log("SCAN_RECEIPT_SUMMARY_WRITTEN");
}

if (
	process.argv[1] &&
	pathToFileURL(resolve(process.argv[1])).href === import.meta.url
) {
	try {
		main(process.argv.slice(2));
	} catch {
		// Refuse to echo attacker-controlled env, headers or private targets.
		console.error("SCAN_RECEIPT_REJECTED");
		process.exitCode = 1;
	}
}
