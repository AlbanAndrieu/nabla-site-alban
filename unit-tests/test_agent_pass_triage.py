"""Tests hermétiques du triage de passe : dépôts Git temporaires, ni `gh`, ni réseau, ni npm."""

from __future__ import annotations

import contextlib
import importlib.util
import io
import json
import os
import subprocess
import sys
import tempfile
import time
import unittest
from pathlib import Path
from unittest.mock import patch

SOURCE = Path(__file__).resolve().parents[1] / "scripts/agent-pass-triage.py"
SPEC = importlib.util.spec_from_file_location("alban_agent_pass_triage", SOURCE)
assert SPEC and SPEC.loader
T = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(T)
R = sys.modules["agent_pass_roadmap"]

ROADMAP = "| **A1** | P0 | corrigé ; reste : OWNER_WAIT |\n| **A3** | P0 | à faire |\n| **A2** | P1 | à faire |\n"


def sh(root: Path, *args: str) -> str:
    return subprocess.run(
        args,
        cwd=root,
        check=True,
        text=True,
        capture_output=True,
    ).stdout.strip()


def make_repo(
    tmp: str,
    roadmap: str = ROADMAP,
    origin: str = "git@github.com:AlbanAndrieu/nabla-site-alban.git",
) -> Path:
    root = Path(tmp) / "clone-temporaire"  # nom volontairement différent du dépôt
    (root / "docs").mkdir(parents=True)
    (root / "AGENTS.md").write_text("x\n")
    (root / T.ROADMAPS[0]).write_text(roadmap)
    (root / T.ROADMAPS[1]).write_text("")
    sh(root, "git", "init", "-q", "-b", "feat/x")
    sh(root, "git", "config", "user.email", "t@example.invalid")
    sh(root, "git", "config", "user.name", "t")
    sh(root, "git", "remote", "add", "origin", origin)
    sh(root, "git", "add", "-A")
    sh(root, "git", "commit", "-q", "-m", "init")
    return root


def gate(status: str = "PASS") -> dict:
    return {"status": status, "summary": ""}


class Waiting(unittest.TestCase):
    def test_wait_is_configurable_and_bounded(self):
        for value, expected in (("1500", 1500.0), ("99999", 1800.0), ("-1", 0.0)):
            with self.subTest(value=value):
                printed = subprocess.run(
                    [
                        sys.executable,
                        "-c",
                        "import runpy,sys;print(runpy.run_path(sys.argv[1])['WAIT'])",
                        str(SOURCE),
                    ],
                    env={**os.environ, "AGENT_PASS_WAIT": value},
                    check=True,
                    text=True,
                    capture_output=True,
                ).stdout
                self.assertEqual(float(printed), expected)

    def test_dead_worker_does_not_consume_the_whole_wait(self):
        popen = subprocess.Popen
        with (
            tempfile.TemporaryDirectory() as tmp,
            patch.object(T, "WAIT", 20.0),
            patch.object(
                T.subprocess,
                "Popen",
                lambda *_a, **_k: popen([sys.executable, "-c", ""]),
            ),
        ):
            started = time.monotonic()
            self.assertIsNone(T.resume(Path(tmp), Path(tmp) / "state", "a" * 40))
            self.assertLess(time.monotonic() - started, 10)


class Selection(unittest.TestCase):
    def pick(self, roadmap: str, gate_=None, prs=(), runs=()) -> str:
        with tempfile.TemporaryDirectory() as tmp:
            root = make_repo(tmp, roadmap)
            return T.select(
                root,
                root / "state",
                "feat/x",
                gate_ or gate(),
                list(prs),
                list(runs),
            )[0]

    def test_owner_wait_row_is_skipped(self):
        self.assertEqual(self.pick(ROADMAP), "ROADMAP_A3")

    def test_priority_order_beats_file_order(self):
        self.assertEqual(self.pick("| A2 | P1 | x |\n| A3 | P0 | x |\n"), "ROADMAP_A3")

    def test_sub_rows_never_match_an_item(self):
        self.assertEqual(R._row("SEC", ["| SEC-01 | x |"]), {})
        self.assertEqual(self.pick("| **A1** | CLOSED |\n"), "ROADMAP_IDLE")

    def test_cited_issue_state_is_not_the_row_status(self):
        self.assertEqual(
            self.pick(
                "| **A1** | P0 | [#388](https://x/388) **CLOSED** ; reste à faire |\n",
            ),
            "ROADMAP_A1",
        )

    def test_unchanged_rows_are_skipped_then_idle(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = make_repo(tmp)
            pick = lambda u: T.select(
                root,
                root / "s",
                "feat/x",
                gate(),
                [],
                [],
                frozenset(u),
            )[0]
            self.assertEqual(pick({"A3"}), "ROADMAP_A2")
            self.assertEqual(pick({"A3", "A2"}), "ROADMAP_UNCHANGED")

    def test_start_remembers_proposals_and_check_does_not(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = make_repo(tmp)

            def run(action: str) -> str:
                out = io.StringIO()
                with (
                    patch.object(T, "resume", return_value=gate("NO_CHANGES")),
                    patch.object(T, "observe", return_value=([], [])),
                    contextlib.redirect_stdout(out),
                ):
                    self.assertEqual(T.main([action, "--repo-root", str(root)]), 0)
                return out.getvalue()

            self.assertIn("ITEM : ROADMAP_A3\n", run("check"))
            first = run("start")
            self.assertIn("ITEM : ROADMAP_A3\n", first)
            self.assertIn("ACTIONABLE : oui", first)
            self.assertIn("\n1. ROADMAP_A3 : cd ", first)
            self.assertIn("ITEM : ROADMAP_A2\n", run("start"))
            idle = run("start")
            self.assertIn("ITEM : ROADMAP_UNCHANGED\n", idle)
            self.assertIn("ACTIONABLE : non", idle)
            self.assertIn("ITEM : ROADMAP_A3\n", run("check"))

    def test_explicit_code_status_beats_historical_receipts(self):
        rows = (
            "| A8 | historique RUNTIME_WAIT et CLOSED | ancienne preuve |\n"
            "| **A8** | P1 | **CODE_READY** tests ; RUNTIME_WAIT pour le reçu | x |\n"
        )
        self.assertEqual(self.pick(rows), "ROADMAP_A8")
        self.assertEqual(
            R._row("A8", rows.splitlines()),
            R._row("A8", rows.splitlines()[1:]),
        )

    def test_waiting_rows_and_conflicting_tags_do_not_trigger_model(self):
        for status in (
            "RUNTIME_WAIT",
            "OWNER_WAIT",
            "DEPENDENCY_WAIT",
            "CLOSED",
            "PARKED",
        ):
            with self.subTest(status=status):
                self.assertEqual(
                    self.pick(f"| **A1** | P0 | **{status}** reçu |\n"),
                    "ROADMAP_IDLE",
                )
        self.assertFalse(
            R._row(
                "A1",
                [
                    "| **A1** | P0 | **CODE_READY** code |",
                    "| **A1** | P0 | **RUNTIME_WAIT** receipt |",
                ],
            ),
        )
        self.assertIn("ROADMAP_IDLE", T.IDLE_ITEMS)
        self.assertIn("OBSERVATION_INCOMPLETE", T.IDLE_ITEMS)

    def test_ux_search_precedes_profile_and_auth(self):
        rows = (
            "| **UX-02** | P2 | **DEPENDENCY_WAIT** UX-01 |\n"
            "| **UX-01** | P2 | **CODE_READY** recherche |\n"
            "| **AUTH** | P1 | **RUNTIME_WAIT** client |\n"
        )
        self.assertEqual(self.pick(rows), "ROADMAP_UX-01")
        waiting = rows.replace("CODE_READY", "RUNTIME_WAIT")
        self.assertEqual(self.pick(waiting), "ROADMAP_IDLE")
        self.assertEqual(
            self.pick(waiting.replace("DEPENDENCY_WAIT", "CODE_READY")),
            "ROADMAP_UX-02",
        )

    def test_homelab_action_uses_homelab_source(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = make_repo(tmp, "| **A2** | P1 | **RUNTIME_WAIT** déployé |\n")
            (root / T.ROADMAPS[1]).write_text(
                "| **S7** | P2 | **CODE_READY** inventaire |\n",
            )
            item, action = T.select(root, root / "s", "feat/x", gate(), [], [])
            self.assertEqual(item, "ROADMAP_S7")
            self.assertIn(T.ROADMAPS[1], action)
            self.assertNotIn(T.ROADMAPS[0], action)
            (root / T.ROADMAPS[1]).unlink()
            self.assertEqual(
                T.select(root, root / "s", "feat/x", gate(), [], [])[0],
                "SOURCE_MISSING",
            )

    def test_idle_without_operator_or_runtime_does_not_invoke_model(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = make_repo(tmp, "| **A1** | P0 | **RUNTIME_WAIT** reçu |\n")
            out = io.StringIO()
            with (
                patch.object(T, "resume", return_value=gate("NO_CHANGES")),
                patch.object(T, "observe", return_value=([], [])),
                contextlib.redirect_stdout(out),
            ):
                self.assertEqual(T.main(["start", "--repo-root", str(root)]), 0)
            self.assertIn("ITEM : ROADMAP_IDLE", out.getvalue())
            self.assertIn("ACTIONABLE : non", out.getvalue())

    def test_auth_comes_after_the_validated_ranks(self):
        self.assertEqual(R.PRIORITIES[-1], "AUTH")
        both = self.pick("| **AUTH** | P1 | client |\n| **A6** | P2 | x |\n")
        self.assertEqual(both, "ROADMAP_A6")
        alone = self.pick("| **AUTH** | P1 | client |\n")
        self.assertEqual(alone, "ROADMAP_AUTH")

    def test_runtime_wait_row_is_skipped(self):
        self.assertEqual(
            self.pick(
                "| **A3** | P0 | reste (`RUNTIME_WAIT`) : recette |\n| **A2** | P1 | x |\n",
            ),
            "ROADMAP_A2",
        )

    def test_sub_rows_then_homelab_rows_keep_the_pass_busy(self):
        # 23/12 : tous les rangs A n'attendaient qu'une réception, la passe restait vide.
        waiting = "| **A3** | P0 | RUNTIME_WAIT |\n| SEC-02 | x | redirections |\n"
        self.assertEqual(self.pick(waiting), "ROADMAP_SEC-02")
        with tempfile.TemporaryDirectory() as tmp:
            root = make_repo(tmp, "| **A3** | P0 | RUNTIME_WAIT |\n")
            (root / T.ROADMAPS[1]).write_text(
                "| **S2** | P0 | OWNER_WAIT |\n| **S5** | P1 | a11y |\n",
            )
            picked = T.select(root, root / "s", "feat/x", gate(), [], [])[0]
            self.assertEqual(picked, "ROADMAP_S5")

    def test_failed_gate_wins_over_everything(self):
        red = {
            "number": 7,
            "headRefName": "feat/x",
            "statusCheckRollup": [{"conclusion": "FAILURE"}],
        }
        self.assertEqual(self.pick(ROADMAP, gate("FAIL"), prs=[red]), "GATE_FAIL")

    def test_red_pr_comes_before_the_roadmap(self):
        red = {
            "number": 7,
            "headRefName": "feat/x",
            "statusCheckRollup": [{"conclusion": "FAILURE"}],
        }
        self.assertEqual(self.pick(ROADMAP, prs=[red]), "PR_RED_#7")

    def test_only_the_latest_run_of_a_workflow_counts(self):
        recent_ok = {"workflowName": "CI", "conclusion": "success", "databaseId": 2}
        old_red = {"workflowName": "CI", "conclusion": "failure", "databaseId": 1}
        self.assertEqual(self.pick(ROADMAP, runs=[recent_ok, old_red]), "ROADMAP_A3")
        self.assertEqual(self.pick(ROADMAP, runs=[old_red]), "MASTER_CI_RED")

    def test_dependabot_failure_counts_only_on_the_master_head(self):
        bot = {
            "workflowName": "Dependabot Updates",
            "conclusion": "failure",
            "databaseId": 1,
            "headSha": "old",
        }
        push = {"workflowName": "Push", "conclusion": "success", "databaseId": 2}
        self.assertEqual(
            self.pick(ROADMAP, runs=[{**push, "headSha": "new"}, bot]),
            "ROADMAP_A3",
        )
        self.assertEqual(
            self.pick(ROADMAP, runs=[{**push, "headSha": "old"}, bot]),
            "MASTER_CI_RED",
        )

    def test_open_roadmap_pr_is_reused(self):
        pr = {
            "number": 400,
            "title": "docs(roadmap): x",
            "isDraft": True,
            "headRefName": "docs/roadmap-x",
            "mergeable": "MERGEABLE",
        }
        self.assertEqual(self.pick(ROADMAP, prs=[pr]), "REUSE_PR_#400")

    def test_ready_or_unknown_pr_is_not_reused(self):
        for draft in (False, None):
            with self.subTest(isDraft=draft):
                pr = {
                    "number": 400,
                    "title": "docs(roadmap): lot indépendant",
                    "headRefName": "docs/roadmap-autre",
                    "mergeable": "MERGEABLE",
                }
                if draft is not None:
                    pr["isDraft"] = draft
                self.assertEqual(self.pick(ROADMAP, prs=[pr]), "ROADMAP_A3")

    def test_a5_stays_deferred_even_with_code_ready(self):
        self.assertEqual(
            self.pick("| **A5** | P0 | **CODE_READY** paiement |\n"),
            "ROADMAP_IDLE",
        )

    def test_missing_gate_blocks_code_ready(self):
        self.assertEqual(
            self.pick("| **A8** | P1 | **CODE_READY** fixtures |\n", gate("NOT_RUN")),
            "GATE_NOT_RUN",
        )

    def test_incomplete_observation_is_not_an_empty_one(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = make_repo(tmp)
            self.assertEqual(
                T.select(root, root, "feat/x", gate(), None, [])[0],
                "OBSERVATION_INCOMPLETE",
            )


class Metadata(unittest.TestCase):
    def test_repo_is_identified_by_origin_not_by_directory(self):
        with tempfile.TemporaryDirectory() as tmp:
            self.assertEqual(T.metadata(make_repo(tmp))[0], "feat/x")

    def test_foreign_repository_is_refused(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = make_repo(
                tmp,
                origin="https://github.com/AlbanAndrieu/autre-depot.git",
            )
            with self.assertRaisesRegex(RuntimeError, "dépôt inconnu"):
                T.metadata(root)

    def test_start_refuses_protected_branch_and_dirty_tree(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = make_repo(tmp)
            (root / "new.txt").write_text("x")
            out = io.StringIO()
            with contextlib.redirect_stdout(out):
                self.assertEqual(T.main(["start", "--repo-root", str(root)]), 2)
            self.assertIn("ARBRE_NON_COMMITÉ", out.getvalue())
            sh(root, "git", "add", "-A")
            sh(root, "git", "commit", "-q", "-m", "x")
            sh(root, "git", "branch", "-m", "master")
            out = io.StringIO()
            with contextlib.redirect_stdout(out):
                self.assertEqual(T.main(["start", "--repo-root", str(root)]), 2)
            self.assertIn("PROTECTED_BRANCH", out.getvalue())


class Gate(unittest.TestCase):
    def run_gate(self, steps) -> dict:
        with tempfile.TemporaryDirectory() as tmp:
            root = make_repo(tmp)
            sha = sh(root, "git", "rev-parse", "HEAD")
            state = (
                Path(sh(root, "git", "rev-parse", "--absolute-git-dir"))
                / "agent-pass"
                / sha
            )
            state.mkdir(parents=True)
            with patch.object(T, "GATE", steps):
                T.gate_worker(root, state, sha)
            return json.loads((state / "result.json").read_text())

    def test_pass_requires_the_proof_marker(self):
        self.assertEqual(self.run_gate((("true",),))["status"], "NOT_RUN")
        for marker in T.PROOF_MARKERS:  # écrite ou réutilisée : même preuve
            self.assertEqual(
                self.run_gate((("sh", "-c", f"echo {marker}"),))["status"],
                "PASS",
                marker,
            )
        # Un marqueur voisin ou périmé ne prouve rien.
        self.assertEqual(
            self.run_gate((("sh", "-c", "echo QG_PUBLISH_PROOF_STALE"),))["status"],
            "NOT_RUN",
        )

    def test_failing_step_is_a_fail_and_stops_the_gate(self):
        result = self.run_gate(
            (("false",), ("sh", "-c", f"echo {T.PROOF_MARKERS[0]}")),
        )
        self.assertEqual(result["status"], "FAIL")
        self.assertEqual(len(result["steps"]), 1)

    def test_branch_identical_to_master_has_nothing_to_validate(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = make_repo(tmp)
            sh(root, "git", "update-ref", "refs/remotes/origin/master", "HEAD")
            sha = sh(root, "git", "rev-parse", "HEAD")
            state = Path(tmp) / "state"
            state.mkdir()
            with patch.object(T, "GATE", (("false",),)):
                T.gate_worker(root, state, sha)
            self.assertEqual(
                json.loads((state / "result.json").read_text())["status"],
                "NO_CHANGES",
            )


class Report(unittest.TestCase):
    def test_documentation_only_pass_with_green_proof_is_a_success(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = make_repo(tmp)
            sh(root, "git", "update-ref", "refs/remotes/origin/master", "HEAD")
            (root / "docs/x.md").write_text("x\n")
            sh(root, "git", "add", "-A")
            sh(root, "git", "commit", "-q", "-m", "docs")
            sha = sh(root, "git", "rev-parse", "HEAD")
            state = Path(tmp) / "state"
            state.mkdir()
            (state / "result.json").write_text(
                json.dumps({"sha": sha, "status": "PASS", "summary": "ok"}),
            )
            pr = {
                "headRefName": "feat/x",
                "mergeable": "MERGEABLE",
                "statusCheckRollup": [{"conclusion": "SUCCESS"}],
            }
            runs = [{"workflowName": "CI", "conclusion": "success"}]
            with patch.object(T, "observe", return_value=([pr], runs)):
                text = T.report(root, state, "feat/x", sha, "")
            self.assertIn("ICONE : ✅", text)
            self.assertIn("CODED : non ; TESTED : oui", text)
            self.assertIn("DEPLOYED : NOT_RUN ; ACCEPTED : NOT_RUN", text)
            self.assertIn("NO_REPLY : interdit", text)

    def test_result_of_another_sha_is_not_a_proof(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = make_repo(tmp)
            sha = sh(root, "git", "rev-parse", "HEAD")
            state = Path(tmp) / "state"
            state.mkdir()
            (state / "result.json").write_text(
                json.dumps({"sha": "0" * 40, "status": "PASS"}),
            )
            with patch.object(T, "observe", return_value=([], [])):
                text = T.report(root, state, "feat/x", sha, "")
            self.assertIn("Porte : NOT_RUN", text)
            self.assertNotIn("✅", text)

    def test_missing_sha_cannot_validate_a_passing_gate(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = make_repo(tmp)
            sha = sh(root, "git", "rev-parse", "HEAD")
            state = Path(tmp) / "state"
            state.mkdir()
            (state / "result.json").write_text(json.dumps({"status": "PASS"}))
            with patch.object(T, "observe", return_value=([], [])):
                text = T.report(root, state, "feat/x", sha, "")
            self.assertIn("Porte : NOT_RUN", text)
            self.assertIn("TESTED : NOT_RUN", text)
            self.assertNotIn("✅", text)

    def test_help_links_follow_the_requested_style(self):
        url = f"{T.GLOSSARY}#porte-qualite"
        self.assertEqual(T.help_link("porte-qualite", "markdown"), f" [?]({url})")
        self.assertEqual(T.help_link("porte-qualite", "slack"), f" <{url}|?>")
        self.assertEqual(T.help_link("porte-qualite", "none"), "")
        self.assertEqual(T.help_link("", "markdown"), f" [?]({T.GLOSSARY})")
        with tempfile.TemporaryDirectory() as tmp:
            root = make_repo(tmp)
            sha = sh(root, "git", "rev-parse", "HEAD")
            state = Path(tmp) / "state"
            state.mkdir()
            with patch.object(T, "observe", return_value=([], [])):
                for style, expected in (("slack", "|?>"), ("none", "")):
                    text = T.report(root, state, "feat/x", sha, "", style)
                    self.assertEqual("|?>" in text, bool(expected), style)
                    self.assertNotIn("[?](", text)
                text = T.report(root, state, "feat/x", sha, "")
            for anchor in ("porte-qualite", "statuts"):
                self.assertIn(f"[?]({T.GLOSSARY}#{anchor})", text)


if __name__ == "__main__":
    unittest.main()
