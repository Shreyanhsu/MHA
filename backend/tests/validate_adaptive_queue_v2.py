# backend/tests/validate_adaptive_queue_v2.py
"""Validate adaptive queue v2 (timeout + estimator + smarter delay). Writes Adaptive_Queue_v2_Report.md."""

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
# Prior adaptive queue (production validation) + in-process v1
PREV_V1 = {
    "n20_success": 12,
    "n20_429": 4,
    "n20_503": 4,
    "n30_success": 11,
    "n30_429": 1,
    "n30_503": 18,
    "source": "Adaptive_Queue_Validation_Report (production)",
}
PREV_LOCAL = {
    "n20_success": 20,
    "n20_429": 0,
    "source": "Adaptive_Queue_Report (in-process v1)",
}


def _avg(values: list[float]) -> float | None:
    return round(statistics.mean(values), 2) if values else None


def _reset() -> None:
    signup_queue_manager.stats = signup_queue_manager._empty_stats()  # noqa: SLF001
    signup_queue_manager._max_queue_length = 0  # noqa: SLF001
    signup_queue_manager._delay_ms = 250.0  # noqa: SLF001
    signup_queue_manager._process_samples.clear()  # noqa: SLF001
    signup_queue_manager._prev_moving_avg_ms = 2000.0  # noqa: SLF001
    signup_queue_manager._last_429_at = 0.0  # noqa: SLF001
    signup_queue_manager._last_timeout_sec = 60.0  # noqa: SLF001


def _payload(i: int, n: int, run_id: str) -> dict:
    suffix = f"{run_id}_v2_{n}_{i}_{uuid.uuid4().hex[:6]}"
    return {
        "email": f"adapt.v2.{suffix}@example.com",
        "password": "AdaptV2@12345",
        "full_name": f"Adapt V2 {suffix}",
        "college_name": "MHA Test College",
        "course_name": "Validation",
        "course_year": 1,
    }


async def _one(client: httpx.AsyncClient, body: dict) -> dict:
    started = time.perf_counter()
    rid = str(uuid.uuid4())
    try:
        resp = await client.post(
            "/api/v1/auth/signup",
            json=body,
            headers={"X-Request-ID": rid},
            timeout=240.0,
        )
        elapsed = (time.perf_counter() - started) * 1000.0
        try:
            data = resp.json()
            detail = data.get("detail") if isinstance(data, dict) else data
        except Exception:
            detail = resp.text
        text = str(detail or "")
        return {
            "status": resp.status_code,
            "request_id": resp.headers.get("x-request-id") or rid,
            "elapsed_ms": round(elapsed, 2),
            "ok": resp.status_code == 201,
            "detail": text,
            "is_429": resp.status_code == 429 or "rate limit" in text.lower(),
            "is_503": resp.status_code == 503 or "temporarily busy" in text.lower(),
        }
    except Exception as exc:
        return {
            "status": None,
            "request_id": rid,
            "elapsed_ms": round((time.perf_counter() - started) * 1000.0, 2),
            "ok": False,
            "detail": str(exc),
            "is_429": "rate limit" in str(exc).lower(),
            "is_503": False,
        }


async def _wave(client: httpx.AsyncClient, n: int, run_id: str) -> dict:
    _reset()
    bodies = [_payload(i, n, run_id) for i in range(n)]
    wall0 = time.perf_counter()
    results = await asyncio.gather(*[_one(client, b) for b in bodies])
    wall_ms = (time.perf_counter() - wall0) * 1000.0
    stats = dict(signup_queue_manager.stats)
    success = sum(1 for r in results if r["ok"])
    est = list(stats.get("estimated_wait_sec") or [])
    actual_pairs = list(stats.get("actual_vs_estimated") or [])
    abs_errors = [abs(p["error_sec"]) for p in actual_pairs if isinstance(p, dict)]
    return {
        "concurrency": n,
        "successful": success,
        "failed": n - success,
        "success_pct": round(100.0 * success / n, 1),
        "count_429": sum(1 for r in results if r["is_429"]),
        "count_503": sum(1 for r in results if r["is_503"]),
        "avg_client_ms": _avg([r["elapsed_ms"] for r in results]),
        "avg_queue_wait_ms": _avg(list(stats.get("wait_ms") or [])),
        "avg_process_ms": _avg(list(stats.get("process_ms") or [])),
        "max_queue_length": stats.get("max_queue_length"),
        "avg_delay_ms": _avg(list(stats.get("delay_ms") or [])),
        "max_delay_ms": stats.get("max_delay_ms"),
        "final_delay_ms": signup_queue_manager.current_delay_ms,
        "delay_increases": stats.get("delay_increases"),
        "delay_decreases": stats.get("delay_decreases"),
        "avg_estimated_wait_sec": _avg(est),
        "avg_abs_estimate_error_sec": _avg(abs_errors),
        "timeouts": stats.get("timeouts"),
        "wall_ms": round(wall_ms, 2),
        "moving_avg_final_ms": signup_queue_manager.moving_average_processing_ms(),
        "results": results,
        "stats": stats,
    }


def _write(waves: list[dict], run_id: str) -> Path:
    REPORT_DIR.mkdir(parents=True, exist_ok=True)
    generated = datetime.now(timezone.utc).isoformat()
    w20 = next((w for w in waves if w["concurrency"] == 20), None)
    w30 = next((w for w in waves if w["concurrency"] == 30), None)

    lines = [
        "# Adaptive Queue v2 Report",
        "",
        f"- **Generated:** {generated}",
        f"- **Run ID:** `{run_id}`",
        "- **Features:** adaptive timeout (60–180s), wait estimator (last 50), smarter delay",
        "- **Transport:** in-process ASGI",
        "",
        "## Summary",
        "",
        "| N | Success | Success % | 429 | 503 | Avg wait (ms) | Avg process (ms) | Avg delay (ms) | Max delay | Avg estimated wait (s) | Avg |est−actual| (s) |",
        "|---|---|---|---|---|---|---|---|---|---|---|",
    ]
    for w in waves:
        lines.append(
            f"| {w['concurrency']} | {w['successful']}/{w['concurrency']} | {w['success_pct']}% | "
            f"{w['count_429']} | {w['count_503']} | {w['avg_queue_wait_ms']} | {w['avg_process_ms']} | "
            f"{w['avg_delay_ms']} | {w['max_delay_ms']} | {w['avg_estimated_wait_sec']} | "
            f"{w['avg_abs_estimate_error_sec']} |"
        )

    lines.extend(
        [
            "",
            "## Comparison vs Adaptive Queue v1",
            "",
            f"Source (production v1): {PREV_V1['source']}",
            "",
            "| Metric | v1 (prod) | v2 (this run) | Δ |",
            "|---|---|---|---|",
        ]
    )
    if w20:
        lines.append(
            f"| N=20 success | {PREV_V1['n20_success']}/20 | **{w20['successful']}/20** | "
            f"{w20['successful'] - PREV_V1['n20_success']:+d} |"
        )
        lines.append(
            f"| N=20 429 | {PREV_V1['n20_429']} | **{w20['count_429']}** | "
            f"{w20['count_429'] - PREV_V1['n20_429']:+d} |"
        )
        lines.append(
            f"| N=20 503 | {PREV_V1['n20_503']} | **{w20['count_503']}** | "
            f"{w20['count_503'] - PREV_V1['n20_503']:+d} |"
        )
    if w30:
        lines.append(
            f"| N=30 success | {PREV_V1['n30_success']}/30 | **{w30['successful']}/30** | "
            f"{w30['successful'] - PREV_V1['n30_success']:+d} |"
        )
        lines.append(
            f"| N=30 429 | {PREV_V1['n30_429']} | **{w30['count_429']}** | "
            f"{w30['count_429'] - PREV_V1['n30_429']:+d} |"
        )
        lines.append(
            f"| N=30 503 | {PREV_V1['n30_503']} | **{w30['count_503']}** | "
            f"{w30['count_503'] - PREV_V1['n30_503']:+d} |"
        )

    lines.extend(
        [
            "",
            f"Local in-process v1 reference: {PREV_LOCAL['n20_success']}/20, 429={PREV_LOCAL['n20_429']} ({PREV_LOCAL['source']}).",
            "",
            "## Queue / pacing detail",
            "",
        ]
    )
    for w in waves:
        lines.extend(
            [
                f"### N={w['concurrency']}",
                "",
                f"- Avg queue wait: **{w['avg_queue_wait_ms']} ms**",
                f"- Avg processing: **{w['avg_process_ms']} ms**",
                f"- Moving avg (final): **{round(w['moving_avg_final_ms'], 2)} ms**",
                f"- Avg / max / final delay: **{w['avg_delay_ms']}** / **{w['max_delay_ms']}** / **{round(w['final_delay_ms'], 2)} ms**",
                f"- Delay ↑ / ↓: **{w['delay_increases']}** / **{w['delay_decreases']}**",
                f"- Estimate accuracy (|error| avg): **{w['avg_abs_estimate_error_sec']} s**",
                f"- Timeouts recorded: **{w['timeouts']}**",
                f"- Wall: **{w['wall_ms']} ms**",
                "",
            ]
        )

    lines.extend(
        [
            "## Failures",
            "",
            "| N | # | Status | RID | 429 | 503 | Detail |",
            "|---|---|---|---|---|---|---|",
        ]
    )
    for w in waves:
        for i, r in enumerate(w["results"], 1):
            if r["ok"]:
                continue
            det = (r.get("detail") or "")[:100].replace("|", "/")
            lines.append(
                f"| {w['concurrency']} | {i} | {r['status']} | `{r['request_id']}` | "
                f"{r['is_429']} | {r['is_503']} | {det} |"
            )

    lines.append("\n---\n\nNo commit. No deploy. Validation only.\n")
    md_path = REPORT_DIR / "Adaptive_Queue_v2_Report.md"
    md_path.write_text("\n".join(lines), encoding="utf-8")
    (REPORT_DIR / "Adaptive_Queue_v2_Report.json").write_text(
        json.dumps(
            {
                "generated_at": generated,
                "run_id": run_id,
                "previous_v1_prod": PREV_V1,
                "previous_local_v1": PREV_LOCAL,
                "waves": waves,
            },
            indent=2,
            default=str,
        ),
        encoding="utf-8",
    )
    return md_path


async def main() -> int:
    run_id = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S")
    print(f"[adapt-v2] run_id={run_id}")
    await signup_queue_manager.start()
    print(f"[adapt-v2] enabled={signup_queue_manager.enabled}")

    transport = ASGITransport(app=app)
    waves: list[dict] = []
    try:
        async with httpx.AsyncClient(
            transport=transport, base_url="http://testserver"
        ) as client:
            health = await client.get("/health")
            print(f"[adapt-v2] health={health.status_code}")
            if health.status_code != 200:
                return 1
            for n in (20, 30):
                print(f"[adapt-v2] === N={n} ===")
                wave = await _wave(client, n, run_id)
                waves.append(wave)
                print(
                    f"[adapt-v2] N={n} success={wave['successful']}/{n} "
                    f"429={wave['count_429']} 503={wave['count_503']} "
                    f"avg_wait={wave['avg_queue_wait_ms']} est_err={wave['avg_abs_estimate_error_sec']}"
                )
                await asyncio.sleep(3.0)
    finally:
        await signup_queue_manager.stop()

    path = _write(waves, run_id)
    print(f"[adapt-v2] report={path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
