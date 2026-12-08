"""Non-invasive DAST: limit ZAP requests before the packaged spider starts.

The ZAP Network add-on is required. Fail closed when rate limiting cannot be
enabled, rather than accidentally flooding Vercel or masking WAF challenges.
Never log URLs, cookies, request bodies, tokens or full scan evidence.
"""

import os
import re
from urllib.parse import urlsplit

MAX_RPS = "1"


def zap_started(zap, target):
    parsed = urlsplit(target)
    host = parsed.hostname
    if parsed.scheme != "https" or not host:
        raise RuntimeError("ZAP_THROTTLE_INVALID_TARGET")
    if host != "www.albanandrieu.com" and not (
        host.endswith(".vercel.app") and host != "vercel.app"
    ):
        raise RuntimeError("ZAP_THROTTLE_OUT_OF_SCOPE")
    # Production may 308/301 from www to the apex. One shared rule prevents
    # redirected requests from escaping the rate budget.
    is_production = host == "www.albanandrieu.com"
    matchstring = r"^(?:www\.)?albanandrieu\.com$" if is_production else host
    response = zap.network.add_rate_limit_rule(
        description="alban-ci-1rps",
        enabled="true",
        matchregex="true" if is_production else "false",
        matchstring=matchstring,
        requestspersecond=MAX_RPS,
        groupby="rule",
    )
    if str(response).strip().lower() != "ok":
        raise RuntimeError("ZAP_THROTTLE_NOT_ENABLED")
    run_id = os.environ.get("ZAP_SCAN_RUN_ID", "")
    if not re.fullmatch(r"[0-9]{1,20}", run_id):
        raise RuntimeError("ZAP_SCAN_ID_REQUIRED")
    # Replacer headers identify HTTP scan traffic, not authorization.
    for header, value in (
        ("X-Nabla-Scan", "nabla-site-alban/zap/" + run_id),
        ("User-Agent", "Nabla-Security-Scan/1.0 (nabla-site-alban; zap)"),
    ):
        marker = zap.replacer.add_rule(
            description="alban-ci-attribution-" + header.lower(),
            enabled="true", matchtype="REQ_HEADER", matchregex="false",
            matchstring=header, replacement=value,
        )
        if str(marker).strip().lower() != "ok":
            raise RuntimeError("ZAP_SCAN_MARKER_NOT_ENABLED")
    return zap, target
