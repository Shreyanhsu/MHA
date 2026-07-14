# backend/tests/validate_login_observability.py
"""
Local login observability validation (diagnostics only).

Runs three login attempts against the FastAPI app via TestClient:
  1) successful login
  2) invalid password
  3) unknown email

Captures structured LOGIN_* log lines and writes Login_Observability_Report.md
"""

from __future__ import annotations

import json
import logging
import os
import sys
import uuid
from datetime import datetime, timezone
from pathlib import Path

from dotenv import load_dotenv

BACKEND_ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = BACKEND_ROOT.parent
sys.path.insert(0, str(BACKEND_ROOT))

load_dotenv(BACKEND_ROOT / ".env")

# Valid known account (prefer env overrides)
SUCCESS_EMAIL = os.getenv("LOGIN_OBS_EMAIL", "testuser+mha@gmail.com")
SUCCESS_PASSWORD = os.getenv("LOGIN_OBS_PASSWORD", "TestPassword@123")
INVALID_PASSWORD = os.getenv("LOGIN_OBS_WRONG_PASSWORD", "WrongPassword@999")
UNKNOWN_EMAIL = os.getenv(
    "LOGIN_OBS_UNKNOWN_EMAIL",
    f"unknown+login-obs-{uuid.uuid4().hex[:8]}@example.com",
)


class ListHandler(logging.Handler):
    def __init__(self) -> None:
        super().__init__(level=logging.DEBUG)
        self.records: list[dict] = []

    def emit(self, record: logging.LogRecord) -> None:
        try:
            msg = record.getMessage()
            data = json.loads(msg)
            if isinstance(data, dict) and str(data.get("event", "")).startswith(
                ("LOGIN_", "SUPABASE_LOGIN", "PROFILE_LOOKUP", "SESSION_")
            ):
                self.records.append(data)
            elif isinstance(data, dict) and data.get("route") == "/api/v1/auth/login":
                self.records.append(data)
        except Exception:
            pass


def _redact(obj):
    if isinstance(obj, dict):
        out = {}
        for k, v in obj.items():
            lk = str(k).lower()
            # Exact secret keys only — do not redact *_returned diagnostic booleans
            if lk in {
                "password",
                "passwd",
                "secret",
                "token",
                "access_token",
                "refresh_token",
                "authorization",
                "api_key",
                "apikey",
            }:
                out[k] = "[REDACTED]"
            else:
                out[k] = _redact(v)
        return out
    if isinstance(obj, list):
        return [_redact(x) for x in obj]
    if isinstance(obj, str) and obj.startswith("eyJ"):
        return "[REDACTED_JWT]"
    return obj


def _run_login(client, email: str, password: str, label: str, handler: ListHandler):
    before = len(handler.records)
    rid = str(uuid.uuid4())
    started = datetime.now(timezone.utc).isoformat()
    resp = client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": password},
        headers={"X-Request-ID": rid, "User-Agent": "login-obs-validator/1.0"},
    )
    logs = handler.records[before:]
    body = None
    try:
        body = resp.json()
    except Exception:
        body = resp.text
    return {
        "label": label,
        "request_id": rid,
        "started_at": started,
        "http_status": resp.status_code,
        "response_body": _redact(body),
        "x_request_id": resp.headers.get("x-request-id"),
        "events": [e.get("event") for e in logs],
        "logs": logs,
    }


def _pick_example(logs: list[dict], *events: str) -> dict | None:
    for ev in events:
        for row in logs:
            if row.get("event") == ev:
                return _redact(row)
    return _redact(logs[-1]) if logs else None


def _timeline(logs: list[dict]) -> list[str]:
    lines = []
    for row in logs:
        lines.append(
            f"- `{row.get('event')}` (stage={row.get('stage')}, "
            f"duration_ms={row.get('duration_ms')}, "
            f"http_status={row.get('http_status')}, "
            f"failure_class={row.get('failure_class')})"
        )
    return lines


def main() -> int:
    # Capture structured logger used by log_login_event → log_signup_event
    logger = logging.getLogger("mha.signup")
    logger.setLevel(logging.INFO)
    handler = ListHandler()
    logger.addHandler(handler)

    from fastapi.testclient import TestClient
    from main import app

    report_path = REPO_ROOT / "Login_Observability_Report.md"

    results = []
    with TestClient(app) as client:
        results.append(
            _run_login(
                client,
                SUCCESS_EMAIL,
                SUCCESS_PASSWORD,
                "successful_login",
                handler,
            )
        )
        results.append(
            _run_login(
                client,
                SUCCESS_EMAIL,
                INVALID_PASSWORD,
                "invalid_password",
                handler,
            )
        )
        results.append(
            _run_login(
                client,
                UNKNOWN_EMAIL,
                "AnyPassword@123",
                "unknown_email",
                handler,
            )
        )

    by_label = {r["label"]: r for r in results}
    success = by_label["successful_login"]
    bad_pw = by_label["invalid_password"]
    unknown = by_label["unknown_email"]

    success_example = _pick_example(
        success["logs"], "LOGIN_HTTP_RESPONSE", "SESSION_CREATED", "LOGIN_HTTP_RECEIVED"
    )
    invalid_example = _pick_example(
        bad_pw["logs"], "LOGIN_AUTH_FAIL", "LOGIN_EXCEPTION", "LOGIN_HTTP_RESPONSE"
    )
    unknown_example = _pick_example(
        unknown["logs"], "LOGIN_AUTH_FAIL", "LOGIN_EXCEPTION", "LOGIN_HTTP_RESPONSE"
    )

    md = []
    md.append("# Login Observability Report")
    md.append("")
    md.append(f"**Generated:** {datetime.now(timezone.utc).isoformat()}")
    md.append("")
    md.append("Instrumentation-only validation. Authentication behaviour and API contracts unchanged.")
    md.append("")
    md.append("## Validation matrix")
    md.append("")
    md.append("| Scenario | HTTP status | request_id | Event count |")
    md.append("|----------|-------------|------------|-------------|")
    for r in results:
        md.append(
            f"| `{r['label']}` | {r['http_status']} | `{r['request_id']}` | {len(r['logs'])} |"
        )
    md.append("")
    md.append("## Timeline of login events (success path)")
    md.append("")
    md.extend(_timeline(success["logs"]) or ["- _(no events captured)_"])
    md.append("")
    md.append("## Timeline of login events (invalid password)")
    md.append("")
    md.extend(_timeline(bad_pw["logs"]) or ["- _(no events captured)_"])
    md.append("")
    md.append("## Timeline of login events (unknown email)")
    md.append("")
    md.extend(_timeline(unknown["logs"]) or ["- _(no events captured)_"])
    md.append("")
    md.append("## Example success log")
    md.append("")
    md.append("```json")
    md.append(json.dumps(success_example, indent=2, default=str))
    md.append("```")
    md.append("")
    md.append("## Example invalid password log")
    md.append("")
    md.append("```json")
    md.append(json.dumps(invalid_example, indent=2, default=str))
    md.append("```")
    md.append("")
    md.append("## Example unknown email log")
    md.append("")
    md.append("```json")
    md.append(json.dumps(unknown_example, indent=2, default=str))
    md.append("```")
    md.append("")
    md.append("## Notes")
    md.append("")
    md.append(
        "- Failure classifications (`LOGIN_INVALID_PASSWORD`, `LOGIN_USER_NOT_FOUND`, etc.) "
        "appear only in logs and are never returned in API responses."
    )
    md.append(
        "- Supabase Auth returns the same `invalid_credentials` payload for wrong password "
        "and unknown email; both classify as `LOGIN_INVALID_PASSWORD` unless an explicit "
        "user-not-found signal is present."
    )
    md.append(
        "- Passwords, access tokens, and refresh tokens are never written to log lines "
        "(boolean presence flags like `access_token_returned` are allowed)."
    )
    md.append(
        "- Profile lookup after successful auth is diagnostic-only and does not change login success."
    )
    md.append(
        "- Frontend emits `[MHA_LOGIN]` console events: "
        "`LOGIN_UI_START` → `LOGIN_API_REQUEST` → `LOGIN_API_RESPONSE` → "
        "`LOGIN_UI_SUCCESS` / `LOGIN_UI_FAIL`."
    )
    md.append("")
    md.append("## Expected backend event flow")
    md.append("")
    md.append("```")
    md.append("LOGIN_HTTP_RECEIVED")
    md.append("→ LOGIN_VALIDATION_START")
    md.append("→ LOGIN_VALIDATION_SUCCESS | LOGIN_VALIDATION_FAIL")
    md.append("→ LOGIN_AUTH_START")
    md.append("→ SUPABASE_LOGIN_REQUEST")
    md.append("→ SUPABASE_LOGIN_RESPONSE")
    md.append("→ (success) PROFILE_LOOKUP_START → PROFILE_LOOKUP_SUCCESS | PROFILE_LOOKUP_FAIL")
    md.append("→ (success) SESSION_CREATED")
    md.append("→ LOGIN_HTTP_RESPONSE")
    md.append("")
    md.append("On auth failure: LOGIN_AUTH_FAIL → LOGIN_EXCEPTION → LOGIN_HTTP_RESPONSE")
    md.append("```")
    md.append("")
    md.append("## Response bodies (redacted)")
    md.append("")
    for r in results:
        md.append(f"### {r['label']}")
        md.append("")
        md.append("```json")
        md.append(json.dumps(r["response_body"], indent=2, default=str))
        md.append("```")
        md.append("")

    report_path.write_text("\n".join(md), encoding="utf-8")
    print(f"[login-obs] wrote {report_path}")
    for r in results:
        print(
            f"[login-obs] {r['label']}: status={r['http_status']} "
            f"events={len(r['logs'])} ids={r['events'][:8]}..."
        )

    # Soft assertions for observability shape (not auth correctness fixes)
    ok = True
    if success["http_status"] != 200:
        print(
            f"[login-obs] WARN success login returned {success['http_status']} "
            f"(check LOGIN_OBS_EMAIL / LOGIN_OBS_PASSWORD)"
        )
        ok = False
    if bad_pw["http_status"] != 401:
        print(f"[login-obs] WARN invalid password returned {bad_pw['http_status']}")
        ok = False
    if unknown["http_status"] != 401:
        print(f"[login-obs] WARN unknown email returned {unknown['http_status']}")
        ok = False
    for required in ("LOGIN_HTTP_RECEIVED", "LOGIN_HTTP_RESPONSE"):
        for r in results:
            if required not in r["events"]:
                print(f"[login-obs] WARN {r['label']} missing event {required}")
                ok = False

    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
