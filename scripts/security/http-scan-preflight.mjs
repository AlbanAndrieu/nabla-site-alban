// Shared Nuclei/ZAP preflight, derived from Bababou #307.
// Output is a constant code, never response headers or authentication material.
import { closeSync, constants, fstatSync, openSync, readSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const MAX_HEADERS = 16_384;
const STATUS = /^HTTP\/(?:1\.[01]|2|3)(?:\.\d+)?[ \t]+([0-9]{3})(?:[ \t]|$)/i;
const HEADER = /^([!#$%&'*+.^_`|~0-9A-Za-z-]+):[ \t]*(.*)$/;
// Même ensemble que [\x00-\x08\x0a-\x1f\x7f], sans regex : no-control-regex
// interdit les caractères de contrôle littéraux et on ne désactive pas la règle.
const hasControl = (text) =>
	[...text].some((char) => {
		const code = char.codePointAt(0);
		return (code <= 0x1f && code !== 0x09) || code === 0x7f;
	});

function validHeader(line) {
	const field = HEADER.exec(line);
	return field && !hasControl(field[2]);
}

export function classifyPreflight(status, raw, mode = "exact200") {
	if (
		typeof status !== "string" ||
		!/^[0-9]{3}$/.test(status) ||
		typeof raw !== "string" ||
		Buffer.byteLength(raw) > MAX_HEADERS ||
		!["exact200", "preview", "2xx"].includes(mode)
	) {
		return "INVALID_INPUT";
	}
	const normalized = raw.replace(/\r\n/g, "\n");
	if (!normalized.endsWith("\n\n")) return "INVALID_HEADERS";
	const blocks = normalized.slice(0, -2).split("\n\n");
	// Only proxy CONNECT and 1xx interim responses may precede the final block.
	for (const block of blocks.slice(0, -1)) {
		const [line, ...fields] = block.split("\n");
		const code = STATUS.exec(line)?.[1];
		if (
			!code ||
			hasControl(line) ||
			!fields.every(validHeader) ||
			(!/^1[0-9]{2}$/.test(code) &&
				!(code === "200" && /connection established/i.test(line)))
		) {
			return "INVALID_HEADERS";
		}
	}
	const lines = blocks.at(-1)?.split("\n") ?? [];
	const match = STATUS.exec(lines[0] ?? "");
	if (
		!match ||
		match[1] !== status ||
		hasControl(lines[0]) ||
		/connection established/i.test(lines[0])
	) {
		return "INVALID_HEADERS";
	}
	let auth = false;
	let login = false;
	let blocked = false;
	let locations = 0;
	let proxyAuth = false;
	const mitigationNames = new Set();
	let duplicateMitigation = false;
	for (const line of lines.slice(1)) {
		const field = HEADER.exec(line);
		if (!field || !validHeader(line)) return "INVALID_HEADERS";
		const name = field[1].toLowerCase();
		const value = field[2].trim();
		if (name === "x-vercel-mitigated" || name === "cf-mitigated") {
			if (mitigationNames.has(name)) duplicateMitigation = true;
			mitigationNames.add(name);
			if (value.toLowerCase() !== "none") blocked = true;
		}
		if (name === "x-vercel-challenge-token" || name === "cf-chl-out")
			blocked = true;
		if (name === "proxy-authenticate") proxyAuth = true;
		if (name === "retry-after") blocked = true;
		if (name === "www-authenticate") auth = true;
		if (name === "location") {
			if (++locations > 1) return "INVALID_HEADERS";
			login = /^https:\/\/vercel\.com\/(?:login|sso-api)(?:[/?#]|$)/i.test(
				value,
			);
		}
	}
	if (status === "402") return "QUOTA_BLOCKED";
	if (blocked || status === "429") return "WAF_BLOCKED";
	if (duplicateMitigation) return "INVALID_HEADERS";
	if (proxyAuth) return "HTTP_BLOCKED";
	if (
		mode === "preview" &&
		(["401", "403"].includes(status) || (login && /^3[0-9]{2}$/.test(status)))
	)
		return "AUTH_REJECTED";
	if (auth || login) return "HTTP_BLOCKED";
	if (mode === "exact200" ? status !== "200" : !/^2[0-9]{2}$/.test(status))
		return "HTTP_BLOCKED";
	return "OK";
}

export function readHeaders(path) {
	const fd = openSync(
		path,
		constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK,
	);
	try {
		const info = fstatSync(fd);
		if (!info.isFile() || info.size > MAX_HEADERS)
			throw new Error("INVALID_INPUT");
		const buffer = Buffer.alloc(MAX_HEADERS + 1);
		let size = 0;
		while (size < buffer.length) {
			const count = readSync(fd, buffer, size, buffer.length - size, null);
			if (!count) break;
			size += count;
		}
		if (size > MAX_HEADERS) throw new Error("INVALID_INPUT");
		return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
			buffer.subarray(0, size),
		);
	} finally {
		closeSync(fd);
	}
}

if (
	process.argv[1] &&
	pathToFileURL(resolve(process.argv[1])).href === import.meta.url
) {
	let verdict = "INVALID_INPUT";
	try {
		const [status, path, mode] = process.argv.slice(2);
		if (process.argv.length === 5) {
			verdict = classifyPreflight(status, readHeaders(path), mode);
		}
	} catch {
		// No raw exception or path is printed.
	}
	console.log(verdict);
	process.exitCode = verdict === "OK" ? 0 : 1;
}
