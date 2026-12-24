#!/usr/bin/env bash
set -euo pipefail

# Retour rapide sur les fichiers modifiés, identique dans les deux sites.
# Ne remplace JAMAIS la porte de publication.
ROOT="$(git rev-parse --show-toplevel)"
cd "${ROOT}"
# shellcheck source=scripts/lib/agent-quality-support.sh
source scripts/lib/agent-quality-support.sh
BASE_REF="$(resolve_base_ref)"

# Sans base commune, la liste serait incomplète et le résultat trompeur.
if ! git merge-base "${BASE_REF}" HEAD >/dev/null 2>&1; then
    echo "❌ QG_LOOP_BASE_MISSING: cannot compare HEAD to ${BASE_REF}; fetch the base first" >&2
    exit 1
fi
command -v pre-commit >/dev/null 2>&1 || {
    echo "❌ QG_LOOP_PRECOMMIT_MISSING: install hooks with mise run hooks" >&2
    exit 1
}

scope_file="$(mktemp)"
trap 'rm -f "${scope_file}"' EXIT
collect_changed_files >"${scope_file}"
mapfile -d '' -t changed <"${scope_file}"
if ((${#changed[@]} == 0)); then
    echo "QG_LOOP_NO_CHANGES: no changed files; strict publication gate still required"
    exit 0
fi
printf 'QG_LOOP_SCOPE: %d changed files\n' "${#changed[@]}"
pre-commit run --hook-stage pre-commit --files "${changed[@]}" --show-diff-on-failure
git diff --check
git diff --cached --check
echo "QG_LOOP_L2_PASS: changed-file hooks only; lint/typecheck/unit/build/publish NOT_RUN"
