#!/usr/bin/env node
/** Read-only task router. No network, installs, CI, secrets, or publication proof. */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export const TASKS = Object.freeze({
	roadmap: Object.freeze({
		guide: ".agents/skills/nabla-roadmap-loop/SKILL.md",
		first: "bash scripts/agent-offline-context.sh context",
		next: "pin PR HEAD/base and check planned paths with scripts/agent-pr-guard.mjs",
	}),
	agent: Object.freeze({
		guide: ".agents/skills/local-first-quality/SKILL.md",
		first: "node --test unit-tests/agentTaskContext.test.mjs",
		next: "node --experimental-strip-types --test unit-tests/agentOfflineLoop.test.ts; just loop",
	}),
	ui: Object.freeze({
		guide: "docs/agent-frontend-standards.md",
		first: "just node22-fast",
		next: "npm run typecheck; then selected Playwright FR/EN + Axe",
	}),
	homelab: Object.freeze({
		guide: "docs/homelab-roadmap.md",
		first: "just node22-fast",
		next: "use authorized evidence only; park missing OWNER/LAN receipts; unknown is not healthy",
	}),
	ci: Object.freeze({
		guide: ".agents/skills/nabla-ci-debug/SKILL.md",
		first:
			"node --experimental-strip-types --test unit-tests/agentOfflineLoop.test.ts",
		next: "just loop; inspect first failing step only",
	}),
	security: Object.freeze({
		guide: "docs/agent-frontend-standards.md",
		first: "node --test unit-tests/securityYubiKeyGuide.test.mjs",
		next: "validate scope-specific security contracts and browser access",
	}),
});

export function parseTask(argv) {
	const task =
		argv.length === 1
			? argv[0]
			: argv.length === 2 && argv[0] === "--task"
				? argv[1]
				: null;
	if (!task || !Object.hasOwn(TASKS, task)) {
		throw new Error(
			"AGENT_TASK_INVALID: use --task roadmap|agent|ui|homelab|ci|security",
		);
	}
	return task;
}

function git(args, cwd = ROOT) {
	const result = spawnSync("git", args, {
		cwd,
		encoding: "utf8",
		timeout: 2500,
		maxBuffer: 65536,
	});
	return result.status === 0 ? result.stdout.trim() : null;
}

/** Profiles describe available evidence, never inferred LAN authorization. */
export function resolveExecutionProfile(
	head,
	dependencies,
	requested = "auto",
) {
	if (!["auto", "workstation", "offline", "remote"].includes(requested)) {
		throw new Error(
			"AGENT_EXECUTION_MODE_INVALID: use auto|workstation|offline|remote",
		);
	}
	if (
		requested === "offline" ||
		requested === "remote" ||
		head === "UNAVAILABLE"
	)
		return "REMOTE_SOURCE";
	return dependencies ? "LOCAL_READY" : "LOCAL_LIMITED";
}

export function inspectGit(cwd = ROOT) {
	const head = git(["rev-parse", "--verify", "HEAD"], cwd);
	const branch = git(["symbolic-ref", "--quiet", "--short", "HEAD"], cwd);
	const status = git(
		["status", "--porcelain=v1", "--untracked-files=normal"],
		cwd,
	);
	const base = git(["rev-parse", "--verify", "origin/master^{commit}"], cwd);
	const resolvedHead =
		head && /^[a-f0-9]{40}$/.test(head) ? head : "UNAVAILABLE";
	const dependencies = existsSync(
		join(cwd, "node_modules", ".package-lock.json"),
	);
	return {
		profile: resolveExecutionProfile(
			resolvedHead,
			dependencies,
			process.env.AGENT_EXECUTION_MODE ?? "auto",
		),
		head: resolvedHead,
		branch: branch || "DETACHED_OR_NO_GIT",
		worktree: status === null ? "UNKNOWN" : status === "" ? "CLEAN" : "DIRTY",
		base: base ? "CACHED_ONLY" : "BASE_MISSING",
	};
}

export function formatContext(task, snapshot) {
	const plan = TASKS[task];
	if (!plan) throw new Error("AGENT_TASK_INVALID");
	const remote = snapshot.profile === "REMOTE_SOURCE";
	const limited = snapshot.profile === "LOCAL_LIMITED";
	return [
		`Task ${task} | branch ${snapshot.branch} | HEAD ${snapshot.head.slice(0, 12)}`,
		`Worktree ${snapshot.worktree} | base ${snapshot.base} | profile ${snapshot.profile ?? "UNVERIFIED"} | LAN UNVERIFIED`,
		`Read only: ${plan.guide}`,
		`First check: ${remote ? "inspect exact-SHA code and PR metadata (L0)" : plan.first}`,
		`Then: ${remote ? "inspect contracts; run available hermetic L1; park inaccessible receipts" : limited ? "dependency-free L1; park unavailable gates without requesting operator action" : plan.next}`,
		"Evidence: NOT_RUN | L3: NOT_RUN (npm run quality:agent:publish)",
		"No operator action requests or inferred LAN; no Ready/merge or gate bypass from source-only proof.",
	].join("\n");
}

if (
	process.argv[1] &&
	resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
	try {
		const task = parseTask(process.argv.slice(2));
		const snapshot = inspectGit();
		process.stdout.write(formatContext(task, snapshot) + "\n");
		if (snapshot.head === "UNAVAILABLE") process.exitCode = 3;
	} catch (error) {
		console.error(error.message);
		process.exitCode = 2;
	}
}
