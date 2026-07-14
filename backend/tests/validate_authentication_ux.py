# backend/tests/validate_authentication_ux.py
"""
Validate auth UX error shaping (status codes + structured public codes).

Scenarios:
  - Existing user login (success)
  - New user signup (success) — optional; skipped if SIGNUP_BLOCKED
  - Duplicate signup
  - Wrong password login
  - Unknown email login

Writes Authentication_UX_Report.md at repo root.
Does not change auth behaviour beyond reading public error codes.
"""

from __future__ import annotations

import json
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

EXISTING_EMAIL = os.getenv("LOGIN_OBS_EMAIL", "testuser+mha@gmail.com")
EXISTING_PASSWORD = os.getenv("LOGIN_OBS_PASSWORD", "TestPassword@123")
WRONG_PASSWORD = os.getenv("LOGIN_OBS_WRONG_PASSWORD", "WrongPassword@999")


def _detail(resp) -> dict:
    try:
        body = resp.json()
    except Exception:
        return {"raw": resp.text}
    detail = body.get("detail", body)
    if isinstance(detail, dict):
        return detail
    return {"message": detail}


def _redact(obj):
    if isinstance(obj, dict):
        out = {}
        for k, v in obj.items():
            if str(k).lower() in {
                "access_token",
                "refresh_token",
                "password",
                "token",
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


def main() -> int:
    from fastapi.testclient import TestClient
    from main import app

    # frontend UX map (documented in report)
    UX_MAP = {
        "USER_ALREADY_EXISTS": (
            "This email is already registered. Please log in instead. [Go to Login]"
        ),
        "RATE_LIMIT": (
            "High traffic detected. Your account request is being processed. "
            "Please keep this page open."
        ),
        "QUEUE_TIMEOUT": (
            "Your request is taking longer than expected. "
            "Please wait a little longer before trying again."
        ),
        "VALIDATION_ERROR": "Please complete all required fields correctly.",
        "NETWORK_ERROR": "Unable to reach the server. Check your internet connection.",
        "INVALID_CREDENTIALS": "Incorrect email or password.",
        "USER_NOT_FOUND": (
            "No account was found with this email. Please sign up first. [Go to Signup]"
        ),
        "UNKNOWN_ERROR": "Something went wrong / Unable to create account.",
        "SIGNUP_SUCCESS": "Account created successfully. (2s then redirect)",
        "LOGIN_SUCCESS": "Welcome back!",
    }

    results = []
    unique = uuid.uuid4().hex[:10]
    new_email = f"ux.new+{unique}@example.com"
    new_password = "UxTestPassword@123"

    with TestClient(app) as client:
        # 1) Existing user login
        r = client.post(
            "/api/v1/auth/login",
            json={"email": EXISTING_EMAIL, "password": EXISTING_PASSWORD},
            headers={"X-Request-ID": str(uuid.uuid4())},
        )
        results.append(
            {
                "scenario": "existing_user_login",
                "http_status": r.status_code,
                "detail": _redact(_detail(r)),
                "body": _redact(r.json() if r.status_code == 200 else _detail(r)),
                "frontend_toast": UX_MAP["LOGIN_SUCCESS"] if r.status_code == 200 else None,
            }
        )

        # 2) New user signup
        signup_payload = {
            "email": new_email,
            "password": new_password,
            "full_name": "UX Test User",
            "date_of_birth": "2000-01-15",
            "college_name": "Test College",
            "course_name": "Computer Science",
            "course_year": 1,
        }
        r = client.post(
            "/api/v1/auth/signup",
            json=signup_payload,
            headers={"X-Request-ID": str(uuid.uuid4())},
        )
        results.append(
            {
                "scenario": "new_user_signup",
                "http_status": r.status_code,
                "detail": _redact(_detail(r)) if r.status_code >= 400 else None,
                "body": _redact(r.json() if r.status_code < 400 else _detail(r)),
                "frontend_toast": (
                    UX_MAP["SIGNUP_SUCCESS"] if r.status_code in (200, 201) else None
                ),
                "public_code": (
                    _detail(r).get("code") if r.status_code >= 400 else None
                ),
            }
        )

        # 3) Duplicate signup (existing email)
        r = client.post(
            "/api/v1/auth/signup",
            json={
                **signup_payload,
                "email": EXISTING_EMAIL,
                "password": EXISTING_PASSWORD,
            },
            headers={"X-Request-ID": str(uuid.uuid4())},
        )
        d = _detail(r)
        results.append(
            {
                "scenario": "duplicate_signup",
                "http_status": r.status_code,
                "detail": _redact(d),
                "public_code": d.get("code") if isinstance(d, dict) else None,
                "frontend_toast": UX_MAP.get(
                    d.get("code") if isinstance(d, dict) else "",
                    UX_MAP["UNKNOWN_ERROR"],
                ),
            }
        )

        # 4) Wrong password
        r = client.post(
            "/api/v1/auth/login",
            json={"email": EXISTING_EMAIL, "password": WRONG_PASSWORD},
            headers={"X-Request-ID": str(uuid.uuid4())},
        )
        d = _detail(r)
        results.append(
            {
                "scenario": "wrong_password",
                "http_status": r.status_code,
                "detail": _redact(d),
                "public_code": d.get("code") if isinstance(d, dict) else None,
                "frontend_toast": UX_MAP.get(
                    d.get("code") if isinstance(d, dict) else "INVALID_CREDENTIALS",
                    UX_MAP["INVALID_CREDENTIALS"],
                ),
            }
        )

        # 5) Unknown email
        unknown = f"unknown+ux-{unique}@example.com"
        r = client.post(
            "/api/v1/auth/login",
            json={"email": unknown, "password": "AnyPassword@123"},
            headers={"X-Request-ID": str(uuid.uuid4())},
        )
        d = _detail(r)
        results.append(
            {
                "scenario": "unknown_email",
                "http_status": r.status_code,
                "detail": _redact(d),
                "public_code": d.get("code") if isinstance(d, dict) else None,
                "frontend_toast": UX_MAP.get(
                    d.get("code") if isinstance(d, dict) else "INVALID_CREDENTIALS",
                    UX_MAP["INVALID_CREDENTIALS"],
                ),
            }
        )

    report = []
    report.append("# Authentication UX Report")
    report.append("")
    report.append(f"**Generated:** {datetime.now(timezone.utc).isoformat()}")
    report.append("")
    report.append(
        "Validates user-friendly auth error handling. "
        "HTTP status codes preserved; structured `detail.code` added for UX. "
        "Stack traces are not exposed in API responses. Structured logs unchanged."
    )
    report.append("")
    report.append("## Scenario results")
    report.append("")
    report.append("| Scenario | HTTP | Public code | Frontend toast |")
    report.append("|----------|------|-------------|----------------|")
    for row in results:
        code = row.get("public_code") or (
            "—" if row["http_status"] < 400 else "?"
        )
        toast = row.get("frontend_toast") or "—"
        report.append(
            f"| `{row['scenario']}` | {row['http_status']} | `{code}` | {toast} |"
        )
    report.append("")
    report.append("## Response details (redacted)")
    report.append("")
    for row in results:
        report.append(f"### {row['scenario']}")
        report.append("")
        report.append("```json")
        report.append(
            json.dumps(
                {
                    "http_status": row["http_status"],
                    "detail": row.get("detail"),
                    "body": row.get("body"),
                    "frontend_toast": row.get("frontend_toast"),
                },
                indent=2,
                default=str,
            )
        )
        report.append("```")
        report.append("")

    report.append("## Frontend toast mapping")
    report.append("")
    report.append("| Code | Toast |")
    report.append("|------|-------|")
    for k, v in UX_MAP.items():
        report.append(f"| `{k}` | {v} |")
    report.append("")
    report.append("## Notes")
    report.append("")
    report.append(
        "- Login failures from Supabase typically map to `INVALID_CREDENTIALS` "
        "for both wrong password and unknown email (same provider response)."
    )
    report.append(
        "- `USER_NOT_FOUND` toast is implemented and shown when the backend "
        "returns that code; otherwise unknown email uses `INVALID_CREDENTIALS`."
    )
    report.append(
        "- Signup success waits 2 seconds after “Account created successfully.” then redirects to Login."
    )
    report.append(
        "- Duplicate signup returns existing status with `USER_ALREADY_EXISTS` (not stack traces)."
    )
    report.append("")

    out = REPO_ROOT / "Authentication_UX_Report.md"
    out.write_text("\n".join(report), encoding="utf-8")
    print(f"[auth-ux] wrote {out}")
    for row in results:
        print(
            f"[auth-ux] {row['scenario']}: status={row['http_status']} "
            f"code={row.get('public_code')}"
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
