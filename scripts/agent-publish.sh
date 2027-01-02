#!/usr/bin/env bash
set -euo pipefail

ROOT="$(git rev-parse --show-toplevel)"
cd "${ROOT}"

MODE="publish"
case "${1:-}" in
    "")
        ;;
    --status)
        MODE="status"
        ;;
    *)
        printf '❌ QG_PUBLISH_ARGUMENT_INVALID: %s\n' "${1}" >&2
        exit 2
        ;;
esac
if (($# > 1)); then
    printf '❌ QG_PUBLISH_ARGUMENT_INVALID: unexpected extra arguments\n' >&2
    exit 2
fi

resolve_protected_branch() {
    if git symbolic-ref --quiet refs/remotes/origin/HEAD >/dev/null 2>&1; then
        git symbolic-ref --quiet --short refs/remotes/origin/HEAD | sed 's#^origin/##'
    else
        printf '%s\n' "master"
    fi
}

CURRENT_BRANCH="$(git branch --show-current)"
if [[ -z "${CURRENT_BRANCH}" ]]; then
    printf '❌ QG_PUBLISH_DETACHED_HEAD: publication requires a named non-default branch\n' >&2
    exit 1
fi
PROTECTED_BRANCH="$(resolve_protected_branch)"
if [[ "${CURRENT_BRANCH}" == "${PROTECTED_BRANCH}" ]]; then
    printf '❌ QG_PUBLISH_PROTECTED_BRANCH: refusing publication validation on %s\n' "${CURRENT_BRANCH}" >&2
    exit 1
fi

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

tool_version_or_fail() {
    local label="$1"
    shift
    local value

    if ! command -v "$1" >/dev/null 2>&1; then
        printf '❌ QG_PUBLISH_TOOL_MISSING: required tool %s is unavailable\n' "${label}" >&2
        return 1
    fi
    if ! value="$("$@" 2>&1)"; then
        printf '❌ QG_PUBLISH_TOOL_INVALID: failed to query %s version\n' "${label}" >&2
        return 1
    fi
    printf '%s\n' "${value}"
}

toolchain_snapshot() {
    local node_version
    local npm_version
    local python_version
    local precommit_version

    node_version="$(tool_version_or_fail node node --version)" || return 1
    npm_version="$(tool_version_or_fail npm npm --version)" || return 1
    python_version="$(tool_version_or_fail python3 python3 --version)" || return 1
    precommit_version="$(tool_version_or_fail pre-commit pre-commit --version)" || return 1

    printf 'node=%s\n' "${node_version}"
    printf 'npm=%s\n' "${npm_version}"
    printf 'python=%s\n' "${python_version}"
    printf 'pre-commit=%s\n' "${precommit_version}"
    if [[ -f node_modules/.package-lock.json ]]; then
        printf 'node-modules-lock='
        sha256sum node_modules/.package-lock.json | awk '{print $1}'
    else
        printf 'node-modules-lock=missing\n'
    fi
}

BASE_REF="$(resolve_base_ref)"
if ! git rev-parse --verify "${BASE_REF}^{commit}" >/dev/null 2>&1; then
    printf '❌ QG_PUBLISH_BASE_MISSING: comparison base %s is unavailable\n' "${BASE_REF}" >&2
    exit 1
fi

STATUS="$(git status --short)"
if [[ -n "${STATUS}" ]]; then
    echo "❌ QG_PUBLISH_DIRTY: commit the intended batch before publication validation." >&2
    printf '%s\n' "${STATUS}" >&2
    exit 1
fi

HEAD_SHA="$(git rev-parse HEAD)"
BASE_SHA="$(git rev-parse "${BASE_REF}^{commit}")"
if ! TOOLCHAIN_SNAPSHOT="$(toolchain_snapshot)"; then
    exit 1
fi
TOOLCHAIN_SHA="$(printf '%s\n' "${TOOLCHAIN_SNAPSHOT}" | sha256sum | awk '{print $1}')"
PROOF_VERSION="v2"
PROOF_KEY="${PROOF_VERSION}|${HEAD_SHA}|${BASE_SHA}|${TOOLCHAIN_SHA}"
PROOF_FILE="$(git rev-parse --git-path agent-publication-proof)"

if [[ "${MODE}" == "status" ]]; then
    if [[ ! -f "${PROOF_FILE}" ]]; then
        printf '❌ QG_PUBLISH_PROOF_MISSING: no strict publication proof exists for the current checkout.\n' >&2
        exit 1
    fi
    if [[ "$(cat "${PROOF_FILE}")" != "${PROOF_KEY}" ]]; then
        printf '❌ QG_PUBLISH_PROOF_STALE: HEAD/base/toolchain differs from the last strict publication proof.\n' >&2
        exit 1
    fi
    printf '✅ QG_PUBLISH_PROOF_OK\n'
    printf 'head=%s\n' "${HEAD_SHA}"
    printf 'base=%s\n' "${BASE_SHA}"
    printf 'toolchain_sha=%s\n' "${TOOLCHAIN_SHA}"
    printf '%s\n' "${TOOLCHAIN_SNAPSHOT}"
    exit 0
fi

if [[ -f "${PROOF_FILE}" ]] && [[ "$(cat "${PROOF_FILE}")" == "${PROOF_KEY}" ]]; then
    echo "✅ QG_PUBLISH_PROOF_REUSED: HEAD/base/toolchain unchanged; strict publication gate already passed."
    exit 0
fi

QUALITY_BASE_REF="${BASE_SHA}" bash scripts/agent-quality-gate.sh --publish

scope_output="$(bash scripts/ci-scope.sh "${BASE_SHA}" HEAD)"
printf '%s\n' "${scope_output}"
build="$(awk -F= '$1 == "build" { print $2; exit }' <<<"${scope_output}")"
case "${build}" in
    true)
        npm run build
        echo "✅ deploy-relevant Next build passed."
        # Reuse the production build and the same browser suites as Preview.
        # Do not let an inherited remote BASE_URL or bypass secret target another deployment.
        if ! git diff --quiet "${BASE_SHA}" "${HEAD_SHA}" -- \
            ':(glob)app/**/*.tsx' ':(glob)app/**/*.css' ':(glob)app/**/*.mdx' \
            components ':(glob)public/**/*.css' i18n messages \
            tests/accessibility-axe.spec.ts tests/priority-theme-visual.spec.ts playwright.config.ts; then
            if ! CI=1 BASE_URL='' VERCEL_AUTOMATION_BYPASS_SECRET='' \
                VERCEL_PREVIEW_PROTECTED=false PLAYWRIGHT_REUSE_SERVER=false \
                PLAYWRIGHT_PORT="${PLAYWRIGHT_PORT:-3103}" npm test -- \
                tests/accessibility-axe.spec.ts tests/priority-theme-visual.spec.ts \
                --project=chromium --reporter=line --retries=0; then
                echo "❌ QG_PUBLISH_BROWSER_FAILED: fix local Axe/contrast failures or provision Chromium before publication." >&2
                exit 1
            fi
            echo "✅ local browser Axe and contrast gates passed."
        fi
        ;;
    false)
        echo "✅ Next build intentionally skipped for non-deployable publication scope."
        ;;
    *)
        printf '❌ QG_PUBLISH_SCOPE_INVALID: ci-scope returned build=%s\n' "${build:-missing}" >&2
        exit 1
        ;;
esac

STATUS="$(git status --short)"
if [[ -n "${STATUS}" ]]; then
    echo "❌ QG_PUBLISH_DIRTY_AFTER_BUILD: tracked files changed during publication validation." >&2
    printf '%s\n' "${STATUS}" >&2
    exit 1
fi

mkdir -p "$(dirname "${PROOF_FILE}")"
PROOF_TMP="$(mktemp "${PROOF_FILE}.XXXXXX")"
trap 'rm -f "${PROOF_TMP}"' EXIT
printf '%s\n' "${PROOF_KEY}" >"${PROOF_TMP}"
mv "${PROOF_TMP}" "${PROOF_FILE}"
trap - EXIT

echo "✅ QG_PUBLISH_PROOF_WRITTEN: strict publication proof cached for this HEAD/base/toolchain."
