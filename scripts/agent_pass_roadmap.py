"""Sélection pure des lignes de roadmap Site, sans accès distant ni publication."""

from __future__ import annotations

import hashlib
import re
from pathlib import Path

ROADMAPS = ("docs/quality-roadmap.md", "docs/homelab-roadmap.md")
# Priorités validées ; A5 différé, UX après A6 et AUTH en dernier.
PRIORITIES = (
    "A1",
    "A3",
    "A4",
    "A7",
    "A2",
    "A8",
    "SEC",
    "A9",
    "A6",
    "UX-01",
    "UX-02",
    "AUTH",
)
CANDIDATES = (
    (ROADMAPS[0], PRIORITIES + tuple(f"SEC-0{n}" for n in range(1, 8))),
    (ROADMAPS[1], ("S1", "S2", "S3", "S4", "S5", "S6", "S9", "S7", "S8")),
)
# État explicite en tête d'une colonne de sélection ; l'historique ne pilote pas le triage.
CLOSED = re.compile(r"\b(OWNER_WAIT|RUNTIME_WAIT|DEPENDENCY_WAIT|PARKED|CLOSED)\b")
ROW_STATUS = re.compile(
    r"^\s*\*\*(CODE_READY|OWNER_WAIT|RUNTIME_WAIT|DEPENDENCY_WAIT|PARKED|CLOSED)"
    r"\*\*(?:\s|$|:)",
)
# L'état d'une issue ou PR citée (`[#388](…) **CLOSED**`) n'est pas le statut de la ligne.
LINK_STATE = re.compile(r"\]\([^)]*\)\s*\**(?:OPEN|CLOSED|MERGED)\b\**")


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
    tagged = [
        (line, status.group(1))
        for line in matches
        for field in line.split("|")[2:4]
        if (status := ROW_STATUS.match(field))
    ]
    if tagged:
        # Un seul état canonique ; des états contradictoires ne sont pas actionnables.
        if len(tagged) != 1 or tagged[0][1] != "CODE_READY":
            return {}
        matches = [tagged[0][0]]
    elif not matches or any(
        CLOSED.search(LINK_STATE.sub("]", line)) for line in matches
    ):
        return {}
    return {item: hashlib.sha256("\n".join(matches).encode()).hexdigest()}


def roadmap_item(root: Path, unchanged: frozenset[str] = frozenset()) -> str | None:
    """Premier item prioritaire ouvert, hors lignes déjà proposées et inchangées."""
    return next((i for i in roadmap_rows(root) if i not in unchanged), None)
