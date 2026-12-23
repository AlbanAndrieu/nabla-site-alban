#!/usr/bin/env python3
"""Triage déterministe d'une passe agent sur Site Alban : un seul ITEM, échec fermé.

Même interface que les moteurs de nabla-compose et fastapi-sample (start/check/report),
registre propre au Site. Ne remplace ni `agent-pr-guard.mjs` ni la porte L3 : il les
enchaîne et calcule l'unique tâche à traiter. Bibliothèque standard seulement.

Depuis la racine d'un clone propre :
  python3 scripts/agent-pass-triage.py start --repo-root "$PWD" --run-id "$RUN_ID"
Relancer exactement la même commande tant que la sortie est EN_COURS (porte en arrière-plan).
Le cache et les journaux vivent sous le git-dir, jamais dans l'arbre de travail.
"""

from __future__ import annotations

import argparse
import fcntl
import hashlib
import json
import os
import re
import shlex
import subprocess
import sys
import time
from pathlib import Path

REPO = "nabla-site-alban"
# Porte L3 de publication : sans le marqueur de preuve, aucun PASS.
GATE = (
    ("npm", "ci", "--no-fund", "--no-audit"),
    ("npm", "run", "quality:agent:publish"),
)
# WRITTEN : preuve écrite par cette exécution ; REUSED : preuve déjà écrite pour le même
# HEAD, la même base et la même chaîne d'outils (la porte du dépôt ne la refait pas).
PROOF_MARKERS = ("QG_PUBLISH_PROOF_WRITTEN", "QG_PUBLISH_PROOF_REUSED")
# Page de définitions (app/[locale]/quality-glossary) : chaque « ? » d'un rapport y mène.
GLOSSARY = "https://www.albanandrieu.com/fr/quality-glossary"
LINK_STYLES = ("markdown", "slack", "none")
ROADMAPS = ("docs/quality-roadmap.md", "docs/homelab-roadmap.md")
# Ordre validé le 13/12 ; A5 différé (PARKED) : hors liste.
# AUTH en dernier : rang par défaut du 23/12 (l'émetteur Keycloak est public, plus d'attente).
PRIORITIES = ("A1", "A3", "A4", "A7", "A2", "A8", "SEC", "A9", "A6", "AUTH")
# Ensuite les sous-lignes livrables : une passe ne s'arrête plus quand les rangs A n'attendent
# qu'une réception (23/12). Homelab par priorité P0 → P2.
CANDIDATES = (
    (ROADMAPS[0], PRIORITIES + tuple(f"SEC-0{n}" for n in range(1, 8))),
    (ROADMAPS[1], ("S1", "S2", "S3", "S4", "S5", "S6", "S9", "S7", "S8")),
)
# Une ligne de roadmap portant l'un de ces mots est sautée : le reste revient au propriétaire.
# RUNTIME_WAIT : ne reste qu'une réception Workstation/LAN (docs/recettes) ; la passe la pose
# elle-même et la ligne n'est reproposée qu'une fois modifiée.
CLOSED = re.compile(r"\b(OWNER_WAIT|RUNTIME_WAIT|PARKED|CLOSED)\b")
DEPENDABOT = "Dependabot Updates"
# L'état d'une issue ou PR citée (`[#388](…) **CLOSED**`) n'est pas le statut de la ligne.
LINK_STATE = re.compile(r"\]\([^)]*\)\s*\**(?:OPEN|CLOSED|MERGED)\b\**")
# Ligne déjà proposée et inchangée : sautée par `start` pendant ce délai (même règle que Compose).
UNCHANGED_HOURS = max(0.0, float(os.getenv("AGENT_PASS_UNCHANGED_HOURS", "24") or 24))
# Seuls éléments sans travail possible pour le modèle : la porte shell ne l'appelle pas.
IDLE_ITEMS = {"ROADMAP_UNCHANGED"}
RED = {"failure", "timed_out", "startup_failure", "cancelled", "action_required"}
# 110 s par défaut (yieldMs 120000) ; un appel en arrière-plan peut attendre toute la porte.
MAX_WAIT = 1800.0
WAIT = min(MAX_WAIT, max(0.0, float(os.getenv("AGENT_PASS_WAIT", "110"))))
TIMEOUT = max(1.0, float(os.getenv("AGENT_PASS_GATE_TIMEOUT", "1200")))
BRANCH_PREFIXES = ("codex/", "docs/", "feat/", "fix/", "chore/")


def command(argv: list[str], cwd: Path, timeout: float = 25) -> tuple[int, str]:
    try:
        p = subprocess.run(
            argv,
            cwd=cwd,
            text=True,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            timeout=timeout,
            check=False,
        )
        # Sortie complète : tronquer la tête casserait le JSON de `gh pr list`.
        return p.returncode, p.stdout
    except (OSError, subprocess.TimeoutExpired) as exc:
        return 124 if isinstance(exc, subprocess.TimeoutExpired) else 127, str(exc)


def git(root: Path, *args: str) -> str:
    rc, out = command(["git", *args], root)
    if rc:
        raise RuntimeError(f"git {' '.join(args)}: exit {rc}")
    return out.strip()


def gh(root: Path, *args: str) -> list[dict] | None:
    rc, out = command(["gh", *args], root)
    if rc:
        return None
    try:
        value = json.loads(out)
    except json.JSONDecodeError:
        return None
    return value if isinstance(value, list) else None


def atomic(path: Path, data: dict) -> None:
    tmp = path.with_name(path.name + f".{os.getpid()}.tmp")
    with tmp.open("w", encoding="utf-8") as fp:
        os.fchmod(fp.fileno(), 0o600)
        json.dump(data, fp, ensure_ascii=False)
    os.replace(tmp, path)


def read(path: Path) -> dict:
    try:
        value = json.loads(path.read_text(encoding="utf-8"))
        return value if isinstance(value, dict) else {}
    except (OSError, ValueError):
        return {}


def safe_id(x: str) -> str:
    return "".join(c for c in x if c.isalnum() or c in "-_")[:72]


def repo_name(root: Path) -> str:
    """Nom du dépôt d'après `origin` : un clone temporaire peut porter n'importe quel nom."""
    rc, url = command(["git", "remote", "get-url", "origin"], root)
    name = re.split(r"[/:]", url.strip())[-1].removesuffix(".git") if rc == 0 else ""
    return name or root.name


def metadata(root: Path) -> tuple[str, Path, str]:
    if not (root / "AGENTS.md").is_file():
        raise RuntimeError("AGENTS.md absent : dépôt non autorisé")
    if repo_name(root) != REPO:
        raise RuntimeError(f"dépôt inconnu : {repo_name(root)}")
    branch = git(root, "symbolic-ref", "--quiet", "--short", "HEAD")
    sha = git(root, "rev-parse", "HEAD")
    return (
        branch,
        Path(git(root, "rev-parse", "--absolute-git-dir")) / "agent-pass" / sha,
        sha,
    )


def dirty(root: Path) -> bool:
    return bool(git(root, "status", "--porcelain", "--untracked-files=normal"))


def gate_env() -> dict[str, str]:
    # Un shell d'agent ou de cron n'a pas activé mise : on ajoute ses shims en dernier recours,
    # sans masquer un outil déjà présent dans le PATH.
    env = dict(os.environ)
    shims = (
        Path(os.environ.get("XDG_DATA_HOME") or Path.home() / ".local/share")
        / "mise"
        / "shims"
    )
    if shims.is_dir():
        env["PATH"] = f"{env.get('PATH', '')}{os.pathsep}{shims}"
    return env


def gate_worker(root: Path, state: Path, sha: str) -> None:
    logpath = state / "gate.log"
    result = {"sha": sha, "status": "NOT_RUN", "steps": [], "summary": ""}
    try:
        rc, ahead = command(["git", "rev-list", "--count", "origin/master..HEAD"], root)
        with logpath.open("w", encoding="utf-8") as log:
            os.fchmod(log.fileno(), 0o600)
            if git(root, "rev-parse", "HEAD") != sha or dirty(root):
                result["summary"] = "HEAD ou arbre modifié pendant la porte"
            elif rc == 0 and ahead.strip() == "0":
                # Branche de passe fraîche = origin/master : rien à valider, on passe à la roadmap.
                result["status"] = "NO_CHANGES"
                result["summary"] = "branche identique à origin/master : rien à valider"
            else:
                for argv in GATE:
                    log.write("COMMAND " + " ".join(argv) + "\n")
                    log.flush()
                    try:
                        rc = subprocess.run(
                            argv,
                            cwd=root,
                            env=gate_env(),
                            stdout=log,
                            stderr=subprocess.STDOUT,
                            timeout=TIMEOUT,
                            check=False,
                        ).returncode
                    except (OSError, subprocess.TimeoutExpired) as exc:
                        rc = 124 if isinstance(exc, subprocess.TimeoutExpired) else 127
                        log.write(f"ERROR {type(exc).__name__}\n")
                    result["steps"].append({"argv": list(argv), "exit": rc})
                    if rc:
                        result["status"] = "FAIL" if rc != 124 else "NOT_RUN"
                        result["summary"] = f"{' '.join(argv)} : exit={rc}"
                        break
                else:
                    log.flush()
                    if git(root, "rev-parse", "HEAD") != sha or dirty(root):
                        result["summary"] = "HEAD ou arbre modifié pendant la porte"
                    elif not any(
                        marker in logpath.read_text(encoding="utf-8", errors="replace")
                        for marker in PROOF_MARKERS
                    ):
                        # Une porte qui n'écrit pas sa preuve n'a rien prouvé.
                        result["summary"] = "marqueur de preuve absent du journal"
                    else:
                        result["status"] = "PASS"
                        result["summary"] = (
                            "porte L3 terminée sur HEAD propre et commité"
                        )
    except (
        OSError,
        RuntimeError,
    ) as exc:  # Échec fermé : ne jamais exposer l'erreur brute d'un outil.
        result["status"] = "NOT_RUN"
        result["summary"] = type(exc).__name__
    atomic(state / "result.json", result)


def alive(pid: object) -> bool:
    if not isinstance(pid, int) or pid <= 0:
        return False
    try:
        os.kill(pid, 0)
        stat = Path(f"/proc/{pid}/stat")
        return not (stat.is_file() and stat.read_text().split()[2] == "Z")
    except OSError:
        return False  # processus disparu ou inaccessible : relance permise


def resume(root: Path, state: Path, sha: str) -> dict | None:
    state.mkdir(parents=True, mode=0o700, exist_ok=True)
    with (state / "lock").open("a+") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        result = read(state / "result.json")
        if result.get("sha") == sha:
            return result
        pid = read(state / "worker.json").get("pid", 0)
        if not alive(pid):
            proc = subprocess.Popen(
                [
                    sys.executable,
                    str(Path(__file__).resolve()),
                    "_worker",
                    "--repo-root",
                    str(root),
                    "--sha",
                    sha,
                ],
                cwd=root,
                stdin=subprocess.DEVNULL,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                start_new_session=True,
            )
            pid = proc.pid
            atomic(state / "worker.json", {"pid": pid, "sha": sha})
    until = time.monotonic() + WAIT
    while time.monotonic() < until:
        # Vivacité lue avant le résultat : une écriture juste avant la fin est vue.
        running = alive(pid)
        result = read(state / "result.json")
        if result.get("sha") == sha:
            return result
        if not running:
            return None  # worker tué sans résultat : ne pas attendre tout le délai
        time.sleep(min(0.15, max(0.0, until - time.monotonic())))
    return None


def pr_status(p: dict) -> str:
    if p.get("mergeable") in ("CONFLICTING", False):
        return "CONFLICT"
    for x in p.get("statusCheckRollup") or []:
        if str(x.get("conclusion") or x.get("state") or "").lower() in RED:
            return "RED"
    return "BEHIND" if p.get("mergeStateStatus") == "BEHIND" else "OK"


def observe(root: Path) -> tuple[list[dict] | None, list[dict] | None]:
    prs = gh(
        root,
        *("pr", "list", "--state", "open", "--limit", "50", "--json"),
        "number,title,headRefName,baseRefName,mergeable,mergeStateStatus,statusCheckRollup,isDraft,url",
    )
    runs = gh(
        root,
        "run",
        "list",
        "--branch",
        "master",
        "--limit",
        "30",
        "--json",
        "workflowName,conclusion,databaseId,headSha",
    )
    return prs, runs


def latest_runs(runs: list[dict] | None) -> dict[str, dict]:
    latest: dict[str, dict] = {}
    head = (runs or [{}])[0].get("headSha")
    for r in runs or []:  # `gh` liste du plus récent au plus ancien
        name = r.get("workflowName", "?")
        # Dependabot ne repasse pas après le correctif d'une alerte : son dernier
        # échec ne compte que sur le dernier SHA de master, sinon il est périmé.
        if name == DEPENDABOT and r.get("headSha") != head:
            continue
        latest.setdefault(name, r)
    return latest


def roadmap_rows(root: Path) -> dict[str, str]:
    """Empreinte des lignes canoniques ouvertes, par item candidat, dans l'ordre de priorité."""
    rows = {}
    for source, items in CANDIDATES:
        path = root / source
        lines = (
            path.read_text(encoding="utf-8", errors="replace").splitlines()
            if path.is_file()
            else []
        )
        for item in items:
            rows.update(_row(item, lines))
    return rows


def _row(item: str, lines: list[str]) -> dict[str, str]:
    row = re.compile(
        rf"^\|\s*\*{{0,2}}{re.escape(item)}\*{{0,2}}\s*\|",
    )  # `| **A1** |` ou `| A1 |` ; `SEC` ne prend jamais `| SEC-01 |`
    matches = [line for line in lines if row.match(line)]
    if not matches or any(CLOSED.search(LINK_STATE.sub("]", line)) for line in matches):
        return {}
    return {item: hashlib.sha256("\n".join(matches).encode()).hexdigest()}


def roadmap_item(root: Path, unchanged: frozenset[str] = frozenset()) -> str | None:
    """Premier item prioritaire ouvert, hors lignes déjà proposées et inchangées."""
    return next((i for i in roadmap_rows(root) if i not in unchanged), None)


def select(
    root: Path,
    state: Path,
    branch: str,
    gate: dict,
    prs: list[dict] | None,
    runs: list[dict] | None,
    unchanged: frozenset[str] = frozenset(),
) -> tuple[str, str]:
    """Exactement une action : porte, PR en défaut, master rouge, PR à reprendre, roadmap."""
    if gate["status"] not in ("PASS", "NO_CHANGES"):
        return "GATE_" + gate[
            "status"
        ], f"tail -n 80 {shlex.quote(str(state / 'gate.log'))}"
    if prs is None or runs is None:
        return "OBSERVATION_INCOMPLETE", "gh auth status"
    ours = [p for p in prs if p.get("headRefName") == branch]
    ordered = ours + [p for p in prs if p not in ours]
    for s in ("CONFLICT", "RED", "BEHIND"):
        for p in ordered:
            if pr_status(p) == s:
                n = int(p.get("number"))
                return (
                    f"PR_{s}_#{n}",
                    f"gh pr view {n} --json mergeable,headRefName,baseRefName,statusCheckRollup",
                )
    for r in latest_runs(runs).values():
        if r.get("conclusion") in RED:
            return (
                "MASTER_CI_RED",
                f"gh run view {int(r.get('databaseId'))} --log-failed",
            )
    # Une PR roadmap/agent déjà ouverte est la cible de reprise, jamais une micro-PR de plus.
    for p in prs:
        name = p.get("headRefName", "")
        if (
            name != branch
            and name.startswith(BRANCH_PREFIXES)
            and any(
                t in str(p.get("title", "")).lower()
                for t in ("roadmap", "agent pass", "agent instruction")
            )
        ):
            return (
                f"REUSE_PR_#{p.get('number')}",
                f"git fetch origin {shlex.quote(name)} && git switch {shlex.quote(name)}",
            )
    if not (root / ROADMAPS[0]).is_file():
        return "SOURCE_MISSING", "git status --short"
    item = roadmap_item(root, unchanged)
    if item is None and unchanged:
        return "ROADMAP_UNCHANGED", "echo " + shlex.quote(
            "déjà proposées, inchangées (< 24 h) : " + ", ".join(sorted(unchanged)),
        )
    if item:
        return (
            f"ROADMAP_{item}",
            f"grep -nE {shlex.quote(f'^[|] *[*]*{item}[*]* [|]')} {shlex.quote(str(root / ROADMAPS[0]))}",
        )
    return "ROADMAP_REVIEW", f"sed -n '1,60p' {shlex.quote(str(root / ROADMAPS[0]))}"


def help_link(anchor: str = "", style: str = "markdown") -> str:
    """Lien « ? » vers une définition : Markdown (PR, agents), mrkdwn (Slack) ou rien."""
    url = f"{GLOSSARY}#{anchor}" if anchor else GLOSSARY
    return {"markdown": f" [?]({url})", "slack": f" <{url}|?>", "none": ""}[style]


def report(
    root: Path,
    state: Path,
    branch: str,
    sha: str,
    run_id: str,
    links: str = "markdown",
) -> str:
    result = read(state / "result.json")
    started = read(state / ("run-" + safe_id(run_id) + ".json")) if run_id else {}
    prs, runs = observe(root)
    incomplete = prs is None or runs is None
    latest = latest_runs(runs)
    red_ci = any(x.get("conclusion") in RED for x in latest.values())
    ci_verified = bool(latest) and all(
        x.get("conclusion") == "success" for x in latest.values()
    )
    bad_pr = bool(prs and any(pr_status(x) != "OK" for x in prs))
    ours = [p for p in (prs or []) if p.get("headRefName") == branch]
    pr_verified = any(
        any(
            x.get("conclusion") == "SUCCESS" for x in (p.get("statusCheckRollup") or [])
        )
        for p in ours
    )
    clean = not dirty(root)
    same_sha = result.get("sha") == sha
    rc, changed = command(["git", "diff", "--name-only", "origin/master...HEAD"], root)
    files = [f for f in changed.splitlines() if f] if rc == 0 else []
    # Une passe documentaire (roadmap, preuves) est un livrable : CODED ne mesure que le code.
    code_changed = any(
        not f.startswith(("docs/", ".github/")) and not f.endswith(".md") for f in files
    )
    base = (
        branch not in {"master", "main"}
        and clean
        and same_sha
        and result.get("status") == "PASS"
        and not incomplete
    )
    success = (
        base
        and ci_verified
        and pr_verified
        and not red_ci
        and not bad_pr
        and bool(files)
    )
    silence = (
        base
        and bool(run_id)
        and started.get("sha") == sha
        and ci_verified
        and not red_ci
        and not bad_pr
        and not files
        and not prs
    )
    icon = "✅" if success else "⚠️" if same_sha else "AUTOMATION_FAILED"
    gate_status = result.get("status", "NOT_RUN") if same_sha else "NOT_RUN"
    ci = (
        "INCONNU"
        if not ci_verified and not red_ci
        else "ROUGE"
        if red_ci
        else "VERT (derniers workflows)"
    )
    pr = (
        "INCONNU"
        if prs is None
        else "rouge/conflit"
        if bad_pr
        else f"{len(prs)} ouvertes"
    )
    return (
        f"ICONE : {icon}\nNO_REPLY : {'permis' if silence else 'interdit'}\n"
        f"SHA : {sha}\nBranche : {branch}\nPorte : {gate_status} ({result.get('summary', 'non exécutée')})"
        f"{help_link('porte-qualite', links)}\n"
        f"CI master : {ci}\nPR : {pr}\n"
        f"CODED : {'oui' if code_changed else 'non'} ; TESTED : {'oui' if gate_status == 'PASS' else 'NOT_RUN'}"
        f"{help_link('statuts', links)}\n"
        "DEPLOYED : NOT_RUN ; ACCEPTED : NOT_RUN\n"
        "Compte rendu : <modifications effectives>, <test et SHA>, <blocage ou prochaine action>."
        f"\nVocabulaire (passe, porte, preuve L3){help_link('', links)}"
    )


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=("start", "check", "report", "_worker"))
    parser.add_argument("--repo-root", type=Path, required=True)
    parser.add_argument("--sha", default="")
    parser.add_argument("--run-id", default="")
    parser.add_argument("--links", choices=LINK_STYLES, default="markdown")
    a = parser.parse_args(argv)
    root = a.repo_root.resolve()
    try:
        branch, state, sha = metadata(root)
        if a.action == "_worker":
            if a.sha != sha:
                return 3
            state.mkdir(parents=True, mode=0o700, exist_ok=True)
            gate_worker(root, state, sha)
            return 0
        if branch in {"master", "main"}:
            print(
                "ITEM : PROTECTED_BRANCH\nCOMMAND : git switch -c docs/roadmap-pass-$(date +%Y%m%d)\nNO_REPLY : interdit",
            )
            return 2
        if dirty(root):
            print(
                "ITEM : ARBRE_NON_COMMITÉ\nCOMMAND : git status --short ; relire et commiter ; relancer la même action\nNO_REPLY : interdit",
            )
            return 2
        if a.action == "report":
            print(report(root, state, branch, sha, a.run_id, a.links))
            return 0
        if a.run_id and a.action == "start":
            state.mkdir(parents=True, mode=0o700, exist_ok=True)
            atomic(state / ("run-" + safe_id(a.run_id) + ".json"), {"sha": sha})
        gate = resume(root, state, sha)
        if gate is None:
            print("EN_COURS : relance exactement la même commande (yieldMs: 120000)")
            return 0
        prs, runs = observe(root)
        # Hors du dossier par SHA : l'historique des propositions survit aux commits.
        seen_path = state.parent / "roadmap-seen.json"
        seen, now, rows = read(seen_path), time.time(), roadmap_rows(root)
        # `check` relit l'élément de la passe en cours : seul `start` saute les lignes vues.
        unchanged = frozenset(
            k
            for k, h in rows.items()
            if a.action == "start"
            and isinstance(seen.get(k), dict)
            and seen[k].get("row") == h
            and now - float(seen[k].get("at", 0)) < UNCHANGED_HOURS * 3600
        )
        item, action = select(root, state, branch, gate, prs, runs, unchanged)
        if a.action == "start" and item.removeprefix("ROADMAP_") in rows:
            state.parent.mkdir(parents=True, mode=0o700, exist_ok=True)
            key = item.removeprefix("ROADMAP_")
            atomic(
                seen_path,
                {
                    **{k: v for k, v in seen.items() if k in rows},
                    key: {"row": rows[key], "at": now},
                },
            )
        follow = f"python3 {shlex.quote(str(root / 'scripts/agent-pass-triage.py'))} check --repo-root {shlex.quote(str(root))}"
        print(
            f"SHA : {sha}\nBranche : {branch}\nPorte : {gate['status']}"
            f"{help_link('porte-qualite', a.links)}\n"
            f"ITEM : {item}\nCOMMAND : cd {shlex.quote(str(root))} && {action}\n"
            # File au format Compose : `agent-pass-gate.sh` y lit le type de travail (choix du modèle).
            f"ITEMS (1/1) :\n1. {item} : cd {shlex.quote(str(root))} && {action}\n"
            f"ACTIONABLE : {'non' if item in IDLE_ITEMS else 'oui'}\nFOLLOW_UP : {follow}\n"
            f"SOURCES : {', '.join(ROADMAPS)}",
        )
        return 0
    except RuntimeError as exc:
        print(f"AUTOMATION_FAILED : {exc}\nNO_REPLY : interdit", file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
