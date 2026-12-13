# shellcheck shell=bash
# shellcheck disable=SC2034
# Shared mechanics for scripts/agent-quality-gate.sh.
# This file is sourced by the agent gate; it is intentionally not executable and
# does not own formatter, linter, security or publication policy.

print_agent_quality_usage() {
    cat <<'EOF'
Usage:
    bash scripts/agent-quality-gate.sh [--fix|--publish]

Modes:
    default    strict deterministic pre-build validation
    --fix      converge deterministic pre-commit + npm lint auto-fixes locally
    --publish  strict gate plus clean-tree publication validation

Environment:
    QUALITY_BASE_REF                    override comparison base
    QUALITY_LOG_TAIL                    failure log lines to print (default: 20; QUALITY_LOG_TAIL=120 for diagnostics)
    QUALITY_LOG_DIR                     optionally retain failed-command logs (may contain secrets; keep private)
    QUALITY_FIX_PASSES                  maximum local pre-commit fix passes (default: 12)
    QUALITY_CANONICAL_GATE_VERIFIED=1   CI-only: canonical gate already passed in this job
    QUALITY_ALLOW_LARGE_DELETION=1      acknowledge an intentional large truncation
EOF
}

resolve_base_ref() {
    if [[ -n "${QUALITY_BASE_REF:-}" ]]; then
        printf '%s\n' "${QUALITY_BASE_REF}"
    elif git symbolic-ref --quiet refs/remotes/origin/HEAD >/dev/null 2>&1; then
        git symbolic-ref --quiet --short refs/remotes/origin/HEAD
    elif git rev-parse --verify origin/main >/dev/null 2>&1; then
        printf '%s\n' "origin/main"
    elif git rev-parse --verify origin/master >/dev/null 2>&1; then
        printf '%s\n' "origin/master"
    elif git rev-parse --verify HEAD~1 >/dev/null 2>&1; then
        printf '%s\n' "HEAD~1"
    else
        printf '%s\n' "HEAD"
    fi
}

report_compact_failure() {
    local log="$1"
    local failures
    if [[ "${QUALITY_VERBOSE:-0}" == "1" ]]; then
        cat "${log}" >&2
    else
        # Le reporter dot imprime le résumé des échecs avant la sortie du runner suivant :
        # le tail seul le perd. On en extrait donc les noms, emplacements et assertions.
        failures="$(grep -E '^(✖ |test at |  [A-Za-z]*Error)' "${log}" | grep -v '^✖ failing tests:' | head -n "${LOG_TAIL:-20}" || true)"
        if [[ -n "${failures}" ]]; then
            printf '   Failing tests (extracted from the full output):\n%s\n' "${failures}" >&2
        fi
        tail -n "${LOG_TAIL:-20}" "${log}" >&2 || true
        printf '   Output truncated; use QUALITY_VERBOSE=1 to print full command output.\n' >&2
    fi
}

preserve_or_remove_failure_log() {
    local log="$1"
    if [[ -z "${QUALITY_LOG_DIR:-}" ]]; then
        rm -f "${log}"
        return
    fi
    local destination
    if ! { mkdir -p -- "${QUALITY_LOG_DIR}" && chmod 700 -- "${QUALITY_LOG_DIR}"; }; then
        printf 'QG_LOG_PERSIST_FAILED: cannot create log directory; original exit code preserved\n' >&2
        rm -f "${log}"
        return
    fi
    destination="${QUALITY_LOG_DIR}/quality-$(basename "${log}")"
    if mv -- "${log}" "${destination}"; then
        chmod 600 -- "${destination}" || true
        printf 'QG_FULL_LOG=%s\n' "${destination}" >&2
    else
        printf 'QG_LOG_PERSIST_FAILED: cannot preserve log; original exit code preserved\n' >&2
        rm -f "${log}"
    fi
}

run_compact() {
    local label="$1"
    shift
    local log
    local rc
    log="$(mktemp)"
    if "$@" >"${log}" 2>&1; then
        rm -f "${log}"
        printf '✅ %s\n' "${label}"
        return 0
    else
        rc=$?
    fi
    printf '❌ %s\n' "${label}" >&2
    report_compact_failure "${log}"
    preserve_or_remove_failure_log "${log}"
    return "${rc}"
}

run_compact_report() {
    local label="$1"
    shift
    local log
    local rc
    log="$(mktemp)"
    if "$@" >"${log}" 2>&1; then
        grep -E '^(WARNING |Code-size gate:)' "${log}" || true
        rm -f "${log}"
        printf '✅ %s\n' "${label}"
        return 0
    else
        rc=$?
    fi
    printf '❌ %s\n' "${label}" >&2
    report_compact_failure "${log}"
    preserve_or_remove_failure_log "${log}"
    return "${rc}"
}

collect_changed_files() {
    {
        if [[ "${BASE_REF}" != "HEAD" ]] && git rev-parse --verify "${BASE_REF}^{commit}" >/dev/null 2>&1; then
            git diff --name-only --diff-filter=ACMR "${BASE_REF}...HEAD"
        fi
        git diff --name-only --diff-filter=ACMR
        git diff --cached --name-only --diff-filter=ACMR
        git ls-files --others --exclude-standard
    } |
        awk 'NF' |
        sort -u |
        while IFS= read -r file; do
            [[ -f "${file}" ]] && printf '%s\n' "${file}"
        done
}

collect_deleted_files() {
    {
        if [[ "${BASE_REF}" != "HEAD" ]] && git rev-parse --verify "${BASE_REF}^{commit}" >/dev/null 2>&1; then
            git diff --name-only --diff-filter=D "${BASE_REF}...HEAD"
        fi
        git diff --name-only --diff-filter=D
        git diff --cached --name-only --diff-filter=D
    } |
        awk 'NF' |
        sort -u
}

workspace_fingerprint() {
    local file
    {
        git diff --binary
        git diff --cached --binary
        git status --porcelain=v1 --untracked-files=all
        while IFS= read -r file; do
            [[ -f "${file}" ]] || continue
            printf 'file:%s\n' "${file}"
            sha256sum "${file}"
        done < <(collect_changed_files)
    } | sha256sum | awk '{print $1}'
}

# Print "<digest>\t<path>" for each file; deleted files hash as "missing".
fix_file_digests() {
    local file
    for file; do
        printf '%s\t%s\n' "$(git hash-object -- "${file}" 2>/dev/null || echo missing)" "${file}"
    done
}

# Print "<pass>\thook\t<id>" for each hook that reported modifying files in
# LOG, and "<pass>\tfile\t<path>" for each file whose digest changed.
fix_pass_evidence() {
    local pass="$1" log="$2" before_digests="$3" after_digests="$4"
    awk -v pass="${pass}" '
        /^- hook id: / { id = $4 }
        /^- files were modified by this hook/ { print pass "\thook\t" id }
    ' "${log}" | sort -u
    awk -F'\t' -v pass="${pass}" '
        NR == FNR { digest[$2] = $1; next }
        digest[$2] != $1 { print pass "\tfile\t" $2 }
    ' <(printf '%s\n' "${before_digests}") <(printf '%s\n' "${after_digests}")
}

# Group evidence lines from the oscillating passes FIRST..LAST-1 by hook and by file.
report_fix_oscillation() {
    local first="$1" last="$2" evidence="$3"
    awk -F'\t' -v first="${first}" -v last="${last}" '
        $1 >= first && $1 < last && $3 != "" {
            key = $2 "\t" $3
            passes[key] = (key in passes) ? passes[key] " " $1 : $1
            found[$2] = 1
        }
        END {
            for (key in passes) {
                split(key, part, "\t")
                printf "   QG_FIX_OSCILLATION_%sS: %s (passes %s)\n", toupper(part[1]), part[2], passes[key]
            }
            if (!found["hook"]) print "   QG_FIX_OSCILLATION_HOOKS: unknown (no hook reported modified files)"
            if (!found["file"]) print "   QG_FIX_OSCILLATION_FILES: unknown (fingerprint changed outside tracked fix files)"
        }
    ' <<<"${evidence}" | sort
}

classify_changed_files() {
    local file
    agent_gate_changed=false
    javascript_lint_all=false
    stylelint_all=false
    AGENT_GATE_SHELL_FILES=()
    JAVASCRIPT_LINT_FILES=()
    STYLELINT_FILES=()

    for file in "$@"; do
        case "${file}" in
            scripts/agent-quality-gate.sh | scripts/lib/agent-quality-support.sh | scripts/lib/agent-quality-guards.sh)
                agent_gate_changed=true
                AGENT_GATE_SHELL_FILES+=("${file}")
                ;;
        esac
        case "${file}" in
            eslint.config.js)
                javascript_lint_all=true
                ;;
            *.js | *.jsx | *.mjs | *.cjs | *.ts | *.tsx)
                JAVASCRIPT_LINT_FILES+=("${file}")
                ;;
        esac
        case "${file}" in
            stylelint.config.cjs)
                stylelint_all=true
                ;;
            *.css)
                STYLELINT_FILES+=("${file}")
                ;;
        esac
    done
}
