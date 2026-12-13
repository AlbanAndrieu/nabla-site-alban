// A scanner exit code alone is not evidence that a SARIF scan completed.
// This is an evidence gate, not a replacement for the OASIS SARIF schema.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

function validResult(result) {
	const message = result?.message;
	return (
		!!result &&
		typeof result === "object" &&
		!Array.isArray(result) &&
		!!message &&
		typeof message === "object" &&
		!Array.isArray(message) &&
		[message.text, message.markdown, message.id].some(
			(value) => typeof value === "string" && !!value.trim(),
		)
	);
}

export function validScanEvidence(report) {
	return (
		report?.version === "2.1.0" &&
		Array.isArray(report.runs) &&
		report.runs.length > 0 &&
		report.runs.every(
			(run) =>
				!!run &&
				typeof run.tool?.driver?.name === "string" &&
				!!run.tool.driver.name.trim() &&
				Array.isArray(run.results) &&
				run.results.every(validResult) &&
				(run.invocations === undefined ||
					(Array.isArray(run.invocations) &&
						run.invocations.length > 0 &&
						run.invocations.every(
							(invocation) =>
								!!invocation &&
								typeof invocation === "object" &&
								!Array.isArray(invocation) &&
								invocation.executionSuccessful === true,
						))),
		)
	);
}

if (
	process.argv[1] &&
	pathToFileURL(resolve(process.argv[1])).href === import.meta.url
) {
	let ok = false;
	try {
		if (process.argv.length === 3)
			ok = validScanEvidence(JSON.parse(readFileSync(process.argv[2], "utf8")));
	} catch {
		// Withhold raw report and JSON parse exception.
	}
	console.log(ok ? "SARIF_EVIDENCE_OK" : "SARIF_EVIDENCE_INCOMPLETE");
	process.exitCode = ok ? 0 : 1;
}
