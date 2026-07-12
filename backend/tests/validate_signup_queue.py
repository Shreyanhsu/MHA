# backend/tests/validate_signup_queue.py
"""Validate in-process signup queue under concurrent load. Writes Signup_Queue_Report.md."""

from __future__ import annotations

import asyncio
import json
import os
import statistics
import sys
import time
import uuid
from datetime import datetime, timezone
from pathlib import Path

# Ensure backend root is on path
BACKEND_ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = BACKEND_ROOT.parent
sys.path.insert(0, str(BACKEND_ROOT))

from dotenv import load_dotenv

load_dotenv(BACKEND_ROOT / ".env")
os.environ.setdefault("ENABLE_SIGNUP_QUEUE", "true")

import httpx
from httpx import ASGITransport

from main import app
from core.signup_queue import signup_queue_manager

REPORT_DIR = REPO_ROOT / "tests" / "reports"
WAVES = (1, 5, 10, 20)
PREVIOUS_BASELINE = {"concurrency": 20, "success": 12, "total": 20}


def _avg(values: list[float]) -> float | None:
    return round(statistics.mean(values), 2) if values else None


def _reset_stats() -> None:
    signup_queue_manager.stats = {
        "enqueued": 0,
        "completed": 0,
        "failed": 0,
        "timeouts": 0,
        "wait_ms": [],
        "process_ms": [],
        "total_ms": [],
        "max_queue_length": 0,
    }
    signup_queue_manager._max_queue_length = 0  # noqa: SLF001


def _payload(i: int, wave: int, run_id: str) -> dict:
    suffix = f"{run_id}_{wave}_{i}_{uuid.uuid4().hex[:6]}"
    return {
        "email": f"queue.val.{suffix}@example.com",
        "password": "QueueTest@12345",
        "full_name": f"Queue Validator {suffix}",
        "college_name": "MHA Test College",
        "course_name": "Validation",
        "course_year": 1,
    }


async def _one_signup(client: httpx.AsyncClient, body: dict) -> dict:
    started = time.perf_counter()
    request_id = str(uuid.uuid4())
    try:
        resp = await client.post(
            "/api/v1/auth/signup",
            json=body,
            headers={"X-Request-ID": request_id},
            timeout=210.0,
        )
        elapsed_ms = (time.perf_counter() - started) * 1000.0
        detail = None
        try:
            data = resp.json()
            if isinstance(data, dict):
                detail = data.get("detail")
        except Exception:
            data = None
            detail = resp.text
        text = str(detail or data or "")
        return {
            "status": resp.status_code,
            "request_id": resp.headers.get("x-request-id") or request_id,
            "elapsed_ms": round(elapsed_ms, 2),
            "ok": resp.status_code == 201,
            "detail": text,
            "is_429": resp.status_code == 429
            or "over_request_rate" in text.lower()
            or "rate limit" in text.lower(),
            "is_remote_protocol": "remoteprotocol" in text.lower()
            or "server disconnected" in text.lower()
            or "remote protocol" in text.lower(),
            "is_503": resp.status_code == 503,
        }
    except Exception as exc:
        elapsed_ms = (time.perf_counter() - started) * 1000.0
        text = str(exc)
        return {
            "status": None,
            "request_id": request_id,
            "elapsed_ms": round(elapsed_ms, 2),
            "ok": False,
            "detail": text,
            "is_429": "429" in text or "rate limit" in text.lower(),
            "is_remote_protocol": "remoteprotocol" in text.lower()
            or "server disconnected" in text.lower(),
            "is_503": False,
        }


async def _run_wave(client: httpx.AsyncClient, n: int, run_id: str) -> dict:
    _reset_stats()
    bodies = [_payload(i, n, run_id) for i in range(n)]
    wall_start = time.perf_counter()
    results = await asyncio.gather(*[_one_signup(client, b) for b in bodies])
    wall_ms = (time.perf_counter() - wall_start) * 1000.0
    stats = dict(signup_queue_manager.stats)
    success = sum(1 for r in results if r["ok"])
    failed = n - success
    return {
        "concurrency": n,
        "total": n,
        "successful": success,
        "failed": failed,
        "success_pct": round(100.0 * success / n, 2),
        "failure_pct": round(100.0 * failed / n, 2),
        "count_429": sum(1 for r in results if r["is_429"]),
        "count_remote_protocol": sum(1 for r in results if r["is_remote_protocol"]),
        "count_503": sum(1 for r in results if r["is_503"]),
        "client_avg_ms": _avg([r["elapsed_ms"] for r in results]),
        "client_max_ms": max((r["elapsed_ms"] for r in results), default=None),
        "wall_ms": round(wall_ms, 2),
        "queue_enqueued": stats.get("enqueued", 0),
        "queue_completed": stats.get("completed", 0),
        "queue_failed": stats.get("failed", 0),
        "queue_timeouts": stats.get("timeouts", 0),
        "avg_queue_wait_ms": _avg(list(stats.get("wait_ms") or [])),
        "avg_process_ms": _avg(list(stats.get("process_ms") or [])),
        "avg_total_ms": _avg(list(stats.get("total_ms") or [])),
        "max_queue_length": stats.get("max_queue_length", 0),
        "results": results,
    }


def _write_report(waves: list[dict], run_id: str) -> Path:
    REPORT_DIR.mkdir(parents=True, exist_ok=True)
    generated = datetime.now(timezone.utc).isoformat()
    wave20 = next((w for w in waves if w["concurrency"] == 20), None)

    lines: list[str] = [
        "# Signup Queue Report",
        "",
        f"- **Generated:** {generated}",
        f"- **Run ID:** `{run_id}`",
        f"- **ENABLE_SIGNUP_QUEUE:** `{os.getenv('ENABLE_SIGNUP_QUEUE', 'true')}`",
        f"- **Queue enabled at runtime:** `{signup_queue_manager.enabled}`",
        "- **Transport:** in-process ASGI (single FastAPI process, one queue worker)",
        "",
        "## Summary",
        "",
        "| Concurrency | Success | Failed | Success % | Failure % | 429 | RemoteProtocol | 503 | Avg queue wait (ms) | Avg process (ms) | Max queue length |",
        "|---|---|---|---|---|---|---|---|---|---|---|",
    ]
    for w in waves:
        lines.append(
            f"| {w['concurrency']} | {w['successful']} | {w['failed']} | "
            f"{w['success_pct']}% | {w['failure_pct']}% | {w['count_429']} | "
            f"{w['count_remote_protocol']} | {w['count_503']} | "
            f"{w['avg_queue_wait_ms']} | {w['avg_process_ms']} | {w['max_queue_length']} |"
        )

    lines.extend(
        [
            "",
            "## Queue statistics",
            "",
        ]
    )
    for w in waves:
        lines.extend(
            [
                f"### N={w['concurrency']}",
                "",
                f"- Enqueued: **{w['queue_enqueued']}**",
                f"- Completed: **{w['queue_completed']}**",
                f"- Failed (AuthService): **{w['queue_failed']}**",
                f"- Timeouts: **{w['queue_timeouts']}**",
                f"- Average queue wait: **{w['avg_queue_wait_ms']} ms**",
                f"- Average processing time: **{w['avg_process_ms']} ms**",
                f"- Average total (queue): **{w['avg_total_ms']} ms**",
                f"- Maximum queue length: **{w['max_queue_length']}**",
                f"- Client average duration: **{w['client_avg_ms']} ms**",
                f"- Wall-clock wave duration: **{w['wall_ms']} ms**",
                "",
            ]
        )

    lines.extend(
        [
            "## Comparison against previous (12/20)",
            "",
            f"- Previous baseline at N={PREVIOUS_BASELINE['concurrency']}: "
            f"**{PREVIOUS_BASELINE['success']}/{PREVIOUS_BASELINE['total']}** "
            f"({round(100 * PREVIOUS_BASELINE['success'] / PREVIOUS_BASELINE['total'])}%)",
        ]
    )
    if wave20:
        delta = wave20["successful"] - PREVIOUS_BASELINE["success"]
        sign = "+" if delta >= 0 else ""
        lines.extend(
            [
                f"- After signup queue at N=20: **{wave20['successful']}/{wave20['total']}** "
                f"({wave20['success_pct']}%)",
                f"- Delta vs previous: **{sign}{delta}** successes",
                f"- 429 count at N=20: **{wave20['count_429']}**",
                f"- RemoteProtocol count at N=20: **{wave20['count_remote_protocol']}**",
            ]
        )
    else:
        lines.append("- N=20 wave not run.")

    lines.extend(
        [
            "",
            "## Per-request (N=20 failures only)"
            if wave20 and wave20["failed"]
            else "",
        ]
    )
    if wave20 and wave20["failed"]:
        lines.append("")
        lines.append("| # | Status | Request ID | 429 | Detail |")
        lines.append("|---|---|---|---|---|")
        for i, r in enumerate(wave20["results"], 1):
            if r["ok"]:
                continue
            detail = (r.get("detail") or "")[:120].replace("|", "/")
            lines.append(
                f"| {i} | {r['status']} | `{r['request_id']}` | "
                f"{r['is_429']} | {detail} |"
            )

    lines.append("")
    md_path = REPORT_DIR / "Signup_Queue_Report.md"
    md_path.write_text("\n".join(lines), encoding="utf-8")

    json_path = REPORT_DIR / "Signup_Queue_Report.json"
    json_path.write_text(
        json.dumps(
            {
                "generated_at": generated,
                "run_id": run_id,
                "previous_baseline": PREVIOUS_BASELINE,
                "waves": waves,
                "queue_enabled": signup_queue_manager.enabled,
            },
            indent=2,
            default=str,
        ),
        encoding="utf-8",
    )
    return md_path


async def main() -> int:
    run_id = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S")
    print(f"[signup-queue] run_id={run_id} ENABLE_SIGNUP_QUEUE={os.getenv('ENABLE_SIGNUP_QUEUE')}")

    # httpx 0.27 ASGITransport has no lifespan= — start queue explicitly (same as FastAPI startup)
    await signup_queue_manager.start()
    print(f"[signup-queue] queue_enabled={signup_queue_manager.enabled}")

    transport = ASGITransport(app=app)
    try:
        async with httpx.AsyncClient(
            transport=transport, base_url="http://testserver"
        ) as client:
            health = await client.get("/health")
            print(f"[signup-queue] health={health.status_code}")
            if health.status_code != 200:
                print("[signup-queue] FAIL: app did not boot")
                return 1

            waves: list[dict] = []
            for n in WAVES:
                print(f"[signup-queue] === wave concurrency={n} ===")
                wave = await _run_wave(client, n, run_id)
                waves.append(wave)
                print(
                    f"[signup-queue] N={n} success={wave['successful']}/{n} "
                    f"429={wave['count_429']} remote={wave['count_remote_protocol']} "
                    f"avg_wait={wave['avg_queue_wait_ms']} max_q={wave['max_queue_length']}"
                )
                # Brief pause between waves to avoid residual Supabase pressure
                await asyncio.sleep(2.0)

        path = _write_report(waves, run_id)
        print(f"[signup-queue] report={path}")
        return 0
    finally:
        await signup_queue_manager.stop()


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
