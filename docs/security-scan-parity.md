# A3 / H13 — Preflight parity and Nuclei evidence

Source: [Compose #583](https://github.com/AlbanAndrieu/nabla-compose/pull/583),
immutable revision `ee6ffb3414e1770bfe7f7adbaa2b2cdf07c36533`,
`tests/fixtures/security/http-preflight-v1.json`, SHA-256
`4659fb6d423f0dec2e1d400c25cf234790fbcdfc386296b54598769fb0843007`.
The local `.json.txt` fixture preserves exact upstream bytes; tests parse JSON,
verify the digest and run all 38 cases. No runtime network fetch or exemption
from quality checks. The Node parser can subsequently be reused by ZAP and
Bababou, preserving protocol-specific authentication policies.

Weekly Nuclei schedule, master-only scope, pinned scanner/templates, target,
severity and rate (2 req/s, one concurrency) remain bounded. HTTP preflight
uses one request, no redirect, 7 s connect/25 s total. Inner scanner timeout:
55 min within the existing 75 min job. Require positive template-load evidence,
scanner exit success and a regular scanner-produced report. No artificial
empty file: if the pinned binary omits its output when there are no matches,
classify the run incomplete until native evidence semantics are verified.
Raw report and logs live in a private runner temporary directory; cleanup
must succeed before the minimized JSONL and SARIF can be uploaded. Receipt
#383 remains non-authenticating; neither template count nor SARIF structure
alone attests coverage or security. No changes to WAF, targets or cadence.

Offline verification: `node --test unit-tests/httpPreflightVectors.test.mjs
unit-tests/httpScanPreflight.test.mjs unit-tests/sarifScanEvidence.test.mjs`.
Live scanner execution, GitHub artifact retrieval, DefectDojo import, L3 and
runtime acceptance require separate proof. Production ZAP now uses the same bounded HTTP preflight and SARIF structure
check on its existing deployed-policy checkout. A historical deployed SHA
without the shared helper is rejected, not scanned using mismatched policy.
HTTP 402 remains an account/quota blocker, not a finding. Preview/OIDC is
unchanged until its separate acceptance; no broadened authentication fallback.

Trivy filesystem now rejects unidentified targets and malformed severities
in vulnerability, misconfiguration and license results. Native explicit
UNKNOWN remains valid; CRITICAL findings block and HIGH/license review
remain non-blocking as before. Empty lists for identified targets are allowed;
structure validation alone does not establish full scanner coverage.

The shared SARIF gate requires each reported finding to carry a nonempty
message (text, markdown or message ID). An empty results array is still valid;
a placeholder finding is incomplete evidence, not a clean scan. This check is
not full OASIS schema validation or proof of coverage.
