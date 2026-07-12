# backend/tests/validate_adaptive_queue.py
"""Validate adaptive queue pacing under 20 concurrent signups. Writes Adaptive_Queue_Report.md."""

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
PREVIOUS_QUEUE = {"concurrency": 20, "success": 18, "total": 20, "count_429": 2}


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
        "delay_ms": [],
        "max_delay_ms": signup_queue_manager.current_delay_ms,
        "delay_increases": 0,
        "delay_decreases": 0,
        "count_429": 0,
    }
    signup_queue_manager._max_queue_length = 0  # noqa: SLF001
    signup_queue_manager._delay_ms = 250.0  # noqa: SLF001


def _payload(i: int, run_id: str) -> dict:
    suffix = f"{run_id}_20_{i}_{uuid.uuid4().hex[:6]}"
    return {
        "email": f"adapt.queue.{suffix}@example.com",
        "password": "AdaptQueue@12345",
        "full_name": f"Adapt Queue {suffix}",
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
        try:
            data = resp.json()
            detail = data.get("detail") if isinstance(data, dict) else data
        except Exception:
            data = None
            detail = resp.text
        text = str(detail or "")
        return {
            "status": resp.status_code,
            "request_id": resp.headers.get("x-request-id") or request_id,
            "elapsed_ms": round(elapsed_ms, 2),
            "ok": resp.status_code == 201,
            "detail": text,
            "is_429": resp.status_code == 429
            or "over_request_rate" in text.lower()
            or "rate limit" in text.lower(),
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
            "is_503": False,
        }


async def main() -> int:
    run_id = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S")
    n = 20
    print(f"[adapt-queue] run_id={run_id} N={n}")

    await signup_queue_manager.start()
    _reset_stats()
    print(
        f"[adapt-queue] enabled={signup_queue_manager.enabled} "
        f"delay={signup_queue_manager.current_delay_ms}"
    )

    transport = ASGITransport(app=app)
    try:
        async with httpx.AsyncClient(
            transport=transport, base_url="http://testserver"
        ) as client:
            health = await client.get("/health")
            print(f"[adapt-queue] health={health.status_code}")
            if health.status_code != 200:
                return 1

            bodies = [_payload(i, run_id) for i in range(n)]
            wall_start = time.perf_counter()
            results = await asyncio.gather(*[_one_signup(client, b) for b in bodies])
            wall_ms = (time.perf_counter() - wall_start) * 1000.0
    finally:
        stats = dict(signup_queue_manager.stats)
        final_delay = signup_queue_manager.current_delay_ms
        await signup_queue_manager.stop()

    success = sum(1 for r in results if r["ok"])
    failed = n - success
    count_429 = sum(1 for r in results if r["is_429"])
    count_503 = sum(1 for r in results if r["is_503"])
    delays = list(stats.get("delay_ms") or [])
    waits = list(stats.get("wait_ms") or [])

    REPORT_DIR.mkdir(parents=True, exist_ok=True)
    generated = datetime.now(timezone.utc).isoformat()
    delta = success - PREVIOUS_QUEUE["success"]

    md = f"""# Adaptive Queue Report

- **Generated:** {generated}
- **Run ID:** `{run_id}`
- **ENABLE_SIGNUP_QUEUE:** `{os.getenv('ENABLE_SIGNUP_QUEUE', 'true')}`
- **Transport:** in-process ASGI (single worker + adaptive pacing)
- **Concurrency:** {n}

## Summary

| Metric | Value |
|---|---|
| Successful | **{success}/{n}** ({round(100 * success / n, 1)}%) |
| Failed | {failed} |
| 429 count | **{count_429}** |
| 503 (queue timeout) | {count_503} |
| Average delay | **{_avg(delays)} ms** |
| Maximum delay | **{stats.get('max_delay_ms')} ms** |
| Final delay | **{round(final_delay, 2)} ms** |
| Delay increases | {stats.get('delay_increases')} |
| Delay decreases | {stats.get('delay_decreases')} |
| Average queue wait | **{_avg(waits)} ms** |
| Max queue wait | {round(max(waits), 2) if waits else None} ms |
| Max queue length | {stats.get('max_queue_length')} |
| Avg process ms | {_avg(list(stats.get('process_ms') or []))} |
| Wall-clock | {round(wall_ms, 2)} ms |

## Comparison against previous queue (no adaptive pacing)

| | Previous queue | Adaptive pacing (this run) | Δ |
|---|---|---|---|
| N=20 success | {PREVIOUS_QUEUE['success']}/{PREVIOUS_QUEUE['total']} | **{success}/{n}** | {('+' if delta >= 0 else '') + str(delta)} |
| 429 count | {PREVIOUS_QUEUE['count_429']} | **{count_429}** | {count_429 - PREVIOUS_QUEUE['count_429']} |

Previous in-process queue baseline: **18/20** success, **2** × 429 (see Signup_Queue_Report).

## Pacing behaviour

- Initial delay: **250 ms**
- Floor: **250 ms** / Ceiling: **3000 ms**
- Success → exponential smoothing toward next lower level (`α=0.35`)
- 429 / network errors → increase delay (Retry-After preferred when present)

## Failures

| # | Status | Request ID | 429 | Detail |
|---|---|---|---|---|
"""
    for i, r in enumerate(results, 1):
        if r["ok"]:
            continue
        detail = (r.get("detail") or "")[:120].replace("|", "/")
        md += f"| {i} | {r['status']} | `{r['request_id']}` | {r['is_429']} | {detail} |\n"

    if success == n:
        md += "\n_No failures._\n"

    md += "\n---\n\nNo commit. No deploy. Validation only.\n"

    md_path = REPORT_DIR / "Adaptive_Queue_Report.md"
    json_path = REPORT_DIR / "Adaptive_Queue_Report.json"
    md_path.write_text(md, encoding="utf-8")
    json_path.write_text(
        json.dumps(
            {
                "generated_at": generated,
                "run_id": run_id,
                "concurrency": n,
                "successful": success,
                "failed": failed,
                "count_429": count_429,
                "count_503": count_503,
                "average_delay_ms": _avg(delays),
                "maximum_delay_ms": stats.get("max_delay_ms"),
                "final_delay_ms": final_delay,
                "average_queue_wait_ms": _avg(waits),
                "max_queue_length": stats.get("max_queue_length"),
                "previous_queue": PREVIOUS_QUEUE,
                "stats": stats,
                "results": results,
            },
            indent=2,
            default=str,
        ),
        encoding="utf-8",
    )
    print(f"[adapt-queue] success={success}/{n} 429={count_429} avg_delay={_avg(delays)} max_delay={stats.get('max_delay_ms')}")
    print(f"[adapt-queue] report={md_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
