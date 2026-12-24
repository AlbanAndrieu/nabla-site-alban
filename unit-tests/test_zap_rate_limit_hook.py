"""Hermetic ZAP scan-hook tests; no HTTP requests or appliance access."""

from __future__ import annotations

import importlib.util
import os
import unittest
from pathlib import Path
from unittest.mock import patch

SOURCE = Path(__file__).resolve().parents[1] / "scripts/security/zap-rate-limit-hook.py"
SPEC = importlib.util.spec_from_file_location("alban_zap_scan_hook", SOURCE)
assert SPEC and SPEC.loader
HOOK = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(HOOK)


class FakeApi:
    def __init__(self, response="OK"):
        self.response = response
        self.calls = []

    def add_rate_limit_rule(self, **args):
        self.calls.append(args)
        return self.response

    def add_rule(self, **args):
        self.calls.append(args)
        return self.response


class FakeZap:
    def __init__(self, replacer_response="OK"):
        self.network = FakeApi()
        self.replacer = FakeApi(replacer_response)


class ScanHookTest(unittest.TestCase):
    def setUp(self):
        repository = patch.dict(
            os.environ,
            {"GITHUB_REPOSITORY": "AlbanAndrieu/nabla-site-alban"},
        )
        repository.start()
        self.addCleanup(repository.stop)

    def test_other_site_is_refused(self):
        with (
            patch.dict(
                os.environ,
                {"GITHUB_REPOSITORY": "AlbanAndrieu/nabla-site-bababou"},
            ),
            self.assertRaisesRegex(RuntimeError, "OUT_OF_SCOPE"),
        ):
            HOOK.zap_started(FakeZap(), "https://www.albanandrieu.com/")

    def test_bounded_scan_is_attributed_to_exact_run(self):
        with patch.dict(os.environ, {"ZAP_SCAN_RUN_ID": "12345"}):
            zap = FakeZap()
            self.assertEqual(
                HOOK.zap_started(zap, "https://www.albanandrieu.com/")[0],
                zap,
            )
        self.assertEqual(zap.network.calls[0]["requestspersecond"], "1")
        self.assertEqual(zap.network.calls[0]["groupby"], "rule")
        fields = {call["matchstring"]: call for call in zap.replacer.calls}
        self.assertEqual(
            fields["X-Nabla-Scan"]["replacement"],
            "nabla-site-alban/zap/12345",
        )
        self.assertEqual(
            fields["User-Agent"]["replacement"],
            "Nabla-Security-Scan/1.0 (nabla-site-alban; zap)",
        )
        self.assertEqual(fields["X-Nabla-Scan"]["matchtype"], "REQ_HEADER")

    def test_untracked_run_replacer_error_and_out_of_scope_fail_closed(self):
        with (
            patch.dict(os.environ, {"ZAP_SCAN_RUN_ID": "evil\r\nInjected: yes"}),
            self.assertRaisesRegex(RuntimeError, "ZAP_SCAN_ID_REQUIRED"),
        ):
            HOOK.zap_started(FakeZap(), "https://www.albanandrieu.com/")
        with patch.dict(os.environ, {"ZAP_SCAN_RUN_ID": "123"}):
            with self.assertRaisesRegex(RuntimeError, "ZAP_SCAN_MARKER_NOT_ENABLED"):
                HOOK.zap_started(
                    FakeZap("UNSUPPORTED"),
                    "https://www.albanandrieu.com/",
                )
            for target in ("https://evil.example/", "http://www.albanandrieu.com/"):
                with self.assertRaisesRegex(
                    RuntimeError,
                    "OUT_OF_SCOPE|INVALID_TARGET",
                ):
                    HOOK.zap_started(FakeZap(), target)


if __name__ == "__main__":
    unittest.main()
