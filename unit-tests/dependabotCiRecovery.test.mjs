import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { runInNewContext } from "node:vm";

function workflow(name) {
	return readFileSync(
		new URL(`../.github/workflows/${name}`, import.meta.url),
		"utf8",
	);
}

function stepBlock(name, stepName, field, indent) {
	const source = workflow(name);
	const step = source
		.split(`      - name: ${stepName}\n`)[1]
		?.split("\n      - name: ")[0];
	assert.ok(step, stepName);
	const prefix = " ".repeat(indent);
	const body = step.split(`${prefix}${field}: |\n`)[1];
	assert.ok(body, field);
	return body
		.split("\n")
		.filter((line) => !line || line.startsWith(`${prefix}  `))
		.map((line) => line.slice(indent + 2))
		.join("\n");
}

function runSmoke({
	author = "dependabot[bot]",
	bypass = "",
	mode = "pass",
} = {}) {
	const root = mkdtempSync(join(tmpdir(), "premerge-smoke-"));
	try {
		const run = (command, args, env = process.env) =>
			spawnSync(command, args, {
				cwd: root,
				env,
				encoding: "utf8",
			});
		const git = (...args) => {
			const result = run("git", args);
			assert.equal(result.status, 0, result.stderr);
			return result.stdout.trim();
		};
		git("init", "-q");
		mkdirSync(join(root, "scripts/lib"), { recursive: true });
		mkdirSync(join(root, "runner"));
		writeFileSync(
			join(root, "scripts/lib/production-smoke-html.mjs"),
			'export const marker = "helper-loaded";\n',
		);
		// Deployed smoke has a filename-sensitive CLI entrypoint. This fixture
		// never calls the network, even when the real step is executed.
		writeFileSync(
			join(root, "scripts/post-deploy-smoke.mjs"),
			`
import { marker } from "./lib/production-smoke-html.mjs";
if (process.argv[1]?.endsWith("post-deploy-smoke.mjs")) {
  if (process.env.FIXTURE_MODE === "blocked") {
    console.error("Production smoke intercepted by Vercel mitigation");
    process.exitCode = 1;
  } else if (process.env.FIXTURE_MODE !== "noop") {
    console.log(marker);
    console.log("PASS /api/deployment " + process.env.DEPLOYED_SHA);
    console.log("Production post-deploy smoke passed");
  }
}
`,
		);
		git("add", "scripts");
		git(
			"-c",
			"user.name=Fixture",
			"-c",
			"user.email=fixture@example.invalid",
			"commit",
			"-qm",
			"fixture",
		);
		const sha = git("rev-parse", "HEAD");
		const result = run(
			"bash",
			[
				"-c",
				stepBlock(
					"ci.yml",
					"Revalidate canonical production smoke before PR build",
					"run",
					8,
				),
			],
			{
				...process.env,
				RUNNER_TEMP: join(root, "runner"),
				GITHUB_WORKSPACE: root,
				BASE_URL: "https://www.albanandrieu.com",
				PRODUCTION_SHA: sha,
				HEAD_SHA: sha,
				SMOKE_RECOVERY: "",
				SMOKE_PR_AUTHOR: author,
				VERCEL_AUTOMATION_BYPASS_SECRET: bypass,
				FIXTURE_MODE: mode,
			},
		);
		return { ...result, sha };
	} finally {
		rmSync(root, { recursive: true, force: true });
	}
}

test("Dependabot performs the exact deployed CLI smoke without a bypass credential", () => {
	const result = runSmoke();
	assert.equal(result.status, 0, result.stderr + result.stdout);
	assert.match(result.stdout, /running the mandatory production smoke without/);
	assert.match(result.stdout, /helper-loaded/);
	assert.ok(result.stdout.includes(`PASS /api/deployment ${result.sha}`));
	assert.match(result.stdout, /Production post-deploy smoke passed/);
});

test("normal PRs still require the bypass credential and run the same probe when present", () => {
	const missing = runSmoke({ author: "maintainer" });
	assert.equal(missing.status, 1);
	assert.match(missing.stdout, /VERCEL_AUTOMATION_BYPASS_SECRET is required/);
	const configured = runSmoke({
		author: "maintainer",
		bypass: "synthetic-credential",
	});
	assert.equal(configured.status, 0, configured.stderr + configured.stdout);
	assert.doesNotMatch(configured.stdout, /synthetic-credential/);
	assert.match(configured.stdout, /Production post-deploy smoke passed/);
});

test("an anonymous challenge and an exit-zero no-op both fail closed", () => {
	const blocked = runSmoke({ mode: "blocked" });
	assert.equal(blocked.status, 1);
	assert.match(blocked.stdout, /mitigation/);
	const noop = runSmoke({ mode: "noop" });
	assert.equal(noop.status, 1);
	assert.match(noop.stdout, /without exact deployment and completion evidence/);
});

async function evaluateEligibility({
	configured = true,
	changedFiles = [{ filename: "package-lock.json", status: "modified" }],
	commits = [
		{
			author: { login: "dependabot[bot]" },
			commit: { verification: { verified: true } },
		},
	],
	prOverrides = {},
} = {}) {
	const sha = "a".repeat(40);
	const pr = {
		state: "open",
		draft: false,
		user: { login: "dependabot[bot]" },
		head: { sha, repo: { full_name: "owner/repo" } },
		base: { ref: "master" },
		changed_files: changedFiles.length,
		commits: commits.length,
		...prOverrides,
	};
	const outputs = {};
	const notices = [];
	let apiCalls = 0;
	const listFiles = () => changedFiles;
	const listCommits = () => commits;
	const github = {
		rest: {
			pulls: {
				get: async () => {
					apiCalls++;
					return { data: pr };
				},
				listFiles,
				listCommits,
			},
		},
		paginate: async (method) => {
			apiCalls++;
			return method();
		},
	};
	await runInNewContext(
		`(async () => { ${stepBlock("dependabot-automerge.yml", "Verify native auto-merge eligibility", "script", 10)} })()`,
		{
			process: { env: { RELEASE_APP_CONFIGURED: String(configured) } },
			context: {
				repo: { owner: "owner", repo: "repo" },
				payload: { pull_request: { number: 474, head: { sha } } },
			},
			github,
			core: {
				setOutput: (key, value) => {
					outputs[key] = value;
				},
				notice: (message) => notices.push(message),
			},
		},
	);
	return { eligible: outputs.eligible, notices, apiCalls };
}

test("missing release credentials explicitly leave auto-merge unarmed", async () => {
	const result = await evaluateEligibility({ configured: false });
	assert.equal(result.eligible, "false");
	assert.equal(result.apiCalls, 0);
	assert.match(
		result.notices.join(" "),
		/NOT_ARMED: release App credentials unavailable/,
	);
});

test("only verified bot dependency updates can arm auto-merge", async () => {
	assert.equal((await evaluateEligibility()).eligible, "true");
	for (const overrides of [
		{
			changedFiles: [
				{ filename: ".github/workflows/ci.yml", status: "modified" },
			],
		},
		{
			commits: [
				{
					author: { login: "maintainer" },
					commit: { verification: { verified: true } },
				},
			],
		},
		{
			commits: [
				{
					author: { login: "dependabot[bot]" },
					commit: { verification: { verified: false } },
				},
			],
		},
		{
			prOverrides: {
				head: { sha: "b".repeat(40), repo: { full_name: "owner/repo" } },
			},
		},
		{ prOverrides: { changed_files: 2 } },
	]) {
		const result = await evaluateEligibility(overrides);
		assert.equal(result.eligible, "false");
		assert.match(result.notices.join(" "), /NOT_ARMED/);
	}
	const source = workflow("dependabot-automerge.yml");
	assert.match(source, /if: steps\.eligibility\.outputs\.eligible == 'true'/);
	assert.match(source, /gh pr merge --auto --squash --match-head-commit/);
	assert.doesNotMatch(source, /pull_request_target:/);
});
