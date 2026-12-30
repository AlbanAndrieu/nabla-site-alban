import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) =>
	readFileSync(new URL("../" + path, import.meta.url), "utf8");
const base = "app/[locale]/security/yubikey/";
const page = read(base + "page.tsx");
const graph = read(base + "YubiKeyGraph.tsx");
const canvas = read(base + "YubiKeyGraphCanvas.tsx");
const model = read(base + "model.ts");
// Guide copy is split into types plus one module per locale.
const copy = ["content.ts", "content.fr.ts", "content.en.ts"]
	.map((file) => read(base + file))
	.join("\n");
const catalog = read("lib/sitePageCatalog.ts");
const resources = read("app/[locale]/security/securityResources.ts");

test("security links to localized public YubiKey route with sitemap metadata", () => {
	assert.match(catalog, /"security\/yubikey": \{/);
	assert.match(
		page,
		/canonicalPagePath\("security\/yubikey", locale as AppLocale\)/,
	);
	assert.match(page, /canonicalPageAlternates\("security\/yubikey"\)/);
	assert.match(resources, /\{ page: "security\/yubikey", icon: "book" \}/);
	for (const locale of ["fr", "en"]) {
		const messages = JSON.parse(read(`messages/security/${locale}.json`));
		const personal = messages.securityPage.nativeSections.personal.links;
		assert.equal(personal.length, 4);
		assert.match(personal[3], /YubiKey/);
	}
});

test("architecture diagram is interactive with an accessible text alternative", () => {
	for (const label of [
		"primary",
		"backup",
		"webauthn",
		"ssh",
		"piv",
		"openpgp",
		"otp",
		"escrow",
		"recovery",
		"vault",
	]) {
		assert.match(model, new RegExp(`id: "${label}"`));
		assert.match(copy, new RegExp(`${label}: "`));
	}
	assert.match(canvas, /<ReactFlow/);
	assert.match(canvas, /onNodeClick=/);
	assert.match(
		graph,
		/dynamic\(\(\) => import\("\.\/YubiKeyGraphCanvas"\), \{\s*ssr: false,?\s*\}\)/,
	);
	assert.doesNotMatch(graph, /from "@xyflow\/react"/);
	assert.match(graph, /<details/);
	assert.match(graph, /<summary>/);
	assert.match(canvas, /zoomOnScroll=\{false\}/);
	assert.match(page, /<YubiKeyGraph copy=\{copy\} \/>/);
});

test("graph node selection is keyboard reachable with visible focus and announced state", () => {
	const css = read(base + "page.module.css");
	assert.match(graph, /role="group"/);
	assert.match(graph, /aria-label=\{copy\.graphSelectorLabel\}/);
	assert.match(canvas, /nodesFocusable=\{false\}/);
	assert.match(canvas, /edgesFocusable=\{false\}/);
	assert.match(
		copy,
		/graphSelectorLabel: "Sélectionner un composant du graphe"/,
	);
	assert.match(copy, /graphSelectorLabel: "Select a graph component"/);
	assert.match(graph, /<summary>\{copy\.accessibleGraph\}<\/summary>/);
	assert.match(graph, /<button[\s\S]*?type="button"/);
	assert.match(graph, /aria-pressed=\{selected === item\.id\}/);
	assert.match(graph, /onClick=\{\(\) => setSelected\(item\.id\)\}/);
	assert.match(
		graph,
		/<div className=\{styles\.graphDetail\} aria-live="polite">/,
	);
	assert.match(css, /\.graphSelectButton\s*\{/);
	assert.match(css, /min-height:\s*44px/);
	assert.match(css, /\.graphSelectButton:focus-visible/);
});

test("bilingual setup and glossary copy have matching technical terms", () => {
	for (const term of [
		"FIDO2",
		"WebAuthn",
		"CTAP",
		"SSH",
		"PIV",
		"PKCS#11",
		"GPG",
		"OpenPGP",
		"OTP",
		"HMAC",
		"SHA-1",
		"NFC",
		"PIN",
		"PUK",
		"CA",
		"age",
		"MFA",
		"SOPS",
		"OIDC",
		"IdP",
		"OATH",
		"TOTP",
		"TLS",
		"X.509",
		"SQL",
	]) {
		assert.equal(copy.split(`acronym: "${term}"`).length - 1, 2, term);
	}
	assert.match(copy, /state: "blocked"/);
	assert.match(copy, /state: "observed"/);
	assert.match(copy, /state: "planned"/);
	assert.match(page, /id="yubikey-glossary"/);
	assert.match(page, /id="yubikey-workflow"/);
});

test("all 25 bilingual glossary terms are comma-separated", () => {
	const transitions = [
		...copy.matchAll(/\{\s*acronym:\s*"age"[^{}]*\},\s*\{\s*acronym:\s*"MFA"/g),
	];
	assert.equal(
		transitions.length,
		2,
		"FR and EN entries must both separate age and MFA",
	);
	assert.equal(copy.split(/acronym:\s*"/).length - 1, 50);
});

test("public route never publishes device identifiers or credential material", () => {
	const all = [page, graph, canvas, model, copy].join("\n");
	assert.doesNotMatch(all, /(?:23501671|22916048|172\.17\.0\.|10\.254\.255\.)/);
	assert.doesNotMatch(all, /-----BEGIN (?:PRIVATE KEY|CERTIFICATE)-----/);
	assert.doesNotMatch(
		all,
		/\b(?:sk-proj-[A-Za-z0-9-]+|pinValue|pukValue|otpSecret|managementKeyValue)\b/,
	);
	assert.doesNotMatch(page, /localStorage|sessionStorage|fetch\(/);
	assert.match(copy, /without losing access/);
	assert.match(copy, /sans perdre l'accès/);
});

test("YubiKey use cases cover both locales and do not confuse hardware mechanisms", () => {
	const cases = read(base + "useCases.ts");
	const cards = read(base + "YubiKeyUseCases.tsx");
	const css = read(base + "page.module.css");
	const required = [
		"mfa-webauthn",
		"ssh-fido",
		"ssh-git-sign",
		"gpg-git",
		"sops-age",
		"sops-yubikey",
		"age-piv-plugin",
		"postgres-age",
		"gpg-backup-sign",
		"piv-certs",
		"vaultwarden",
		"hashicorp-vault",
		"keepassxc",
		"yubico-totp",
	];
	for (const id of required) {
		assert.equal(
			cases.match(new RegExp(`"?id"?: "${id}"`, "g"))?.length,
			2,
			id,
		);
	}
	assert.match(page, /<YubiKeyUseCases locale=\{locale as AppLocale\} \/>/);
	assert.match(page, /href="#yubikey-use-cases"/);
	assert.match(cards, /<details/);
	assert.match(cards, /<pre\s+className=\{styles\.command\}\s+tabIndex=\{0\}/);
	assert.match(cards, /rel="noopener noreferrer"/);
	assert.match(css, /\.command:focus-visible/);
	assert.match(cases, /age-plugin-yubikey/);
	assert.match(cases, /gpg --verify/);
	assert.match(cases, /pg_dump -Fc/);
	assert.match(cases, /sops exec-env/);
	assert.match(cases, /SOPS_AGE_KEY_FILE/);
	assert.match(cases, /independent recovery recipient/);
	assert.doesNotMatch(cases, /age-plugin-yubikey --generate/);
	assert.doesNotMatch(
		cases,
		/(?:23501671|22916048|172\.17\.0\.|10\.254\.255\.|-----BEGIN (?:PRIVATE) KEY-----)/,
	);
});

test("kill switch use case documents arm and disarm in both locales without internals", () => {
	const killSwitch = read(base + "useCasesKillSwitch.ts");
	const cases = read(base + "useCases.ts");
	assert.equal(killSwitch.match(/id: "homelab-killswitch"/g)?.length, 2);
	assert.match(cases, /KILL_SWITCH_USE_CASE\.fr/);
	assert.match(cases, /KILL_SWITCH_USE_CASE\.en/);
	assert.match(killSwitch, /kill-switch\.py check/);
	assert.match(killSwitch, /kill-switch\.py arm --apply --acknowledge/);
	assert.match(killSwitch, /kill-switch\.py disarm --apply/);
	assert.match(killSwitch, /kill-switch\.py unlock-test/);
	assert.match(killSwitch, /signature FIDO2/);
	assert.match(killSwitch, /FIDO2 signature/);
	assert.match(killSwitch, /slot 2/);
	assert.doesNotMatch(killSwitch, /HMAC-SHA1/);
	assert.doesNotMatch(
		killSwitch,
		/(?:172\.17\.0\.|10\.254\.255\.|unlock\.hmac|9922|-----BEGIN)/,
	);
});

test("YubiKey use-case discovery stays local, accessible and bilingual", () => {
	const explorer = read(base + "YubiKeyUseCases.tsx");
	const css = read(base + "page.module.css");
	assert.match(explorer, /^"use client";/);
	assert.match(explorer, /type="search"/);
	assert.match(
		explorer,
		/onChange=\{\(event\) => setQuery\(event\.target\.value\)\}/,
	);
	assert.match(explorer, /aria-pressed=\{filter === level\}/);
	assert.match(explorer, /role="status"/);
	assert.match(explorer, /aria-live="polite"/);
	assert.match(explorer, /normalize\("NFD"\)/);
	assert.match(explorer, /Effacer les filtres/);
	assert.match(explorer, /Clear filters/);
	assert.match(css, /\.useCaseToolbar/);
	assert.match(css, /\.useCaseFilter:focus-visible/);
	assert.doesNotMatch(
		explorer,
		/\bfetch\(|\blocalStorage\b|\bsessionStorage\b/,
	);
});

test("YubiKey inherits consistent header/footer Home and Back to Top icons", () => {
	const header = read("components/RouteHeader.tsx");
	const footer = read("app/components/Footer.tsx");
	const top = read("components/BackToTopButton.tsx");
	const layout = read("app/[locale]/layout.tsx");
	const fontAwesome = read("public/assets/fontawesome/css/subset.css");
	assert.match(fontAwesome, /\.fa-home/);
	assert.match(fontAwesome, /\.fa-arrow-up/);
	assert.match(fontAwesome, /\.fa-arrow-left/);
	assert.match(layout, /<RouteHeader \/>/);
	assert.match(layout, /<Footer/);
	assert.match(header, /className="fas fa-home"/);
	assert.match(footer, /className="fas fa-home"/);
	assert.match(footer, /Navigation de pied de page/);
	assert.match(footer, /Footer navigation/);
	assert.match(top, /className="fas fa-arrow-up"/);
	assert.match(top, /window\.scrollTo/);
	assert.match(top, /prefers-reduced-motion: reduce/);
	assert.match(top, /behavior: prefersReducedMotion \? "auto" : "smooth"/);
	assert.match(page, /<TopAnchor \/>/);
	assert.match(page, /className="fa-solid fa-arrow-left"/);
	assert.match(header, /locale === "fr" \? "\/fr" : ""/);
});

test("YubiKey E2E preflight reports Vercel challenges without masking app failures", () => {
	const e2e = read("tests/yubikey.spec.ts");
	assert.equal(e2e.split("async function openGuide").length - 1, 1);
	const playwrightImports =
		e2e.match(/import\s*\{[^}]*\}\s*from\s*"@playwright\/test"/g) ?? [];
	assert.equal(playwrightImports.length, 1);
	assert.match(playwrightImports[0], /\bexpect\b/);
	assert.match(playwrightImports[0], /\btest\b/);
	assert.equal(e2e.split("await openGuide(page, path)").length - 1, 6);
	assert.equal(e2e.split('new RegExp(path + "$")').length - 1, 1);
	assert.match(e2e, /x-vercel-mitigated/);
	assert.match(e2e, /Vercel Security Checkpoint/);
	assert.match(e2e, /response\.ok\(\)/);
	assert.match(e2e, /authorized automation bypass/);
	assert.doesNotMatch(e2e, /test\.(?:skip|fixme)\(/);
});
