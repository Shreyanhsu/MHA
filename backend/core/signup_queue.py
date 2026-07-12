# backend/core/signup_queue.py
"""In-process signup queue — serializes AuthService.signup under one async worker.

Failsafe: if start() fails, the manager stays disabled and callers use the
direct signup path. Never raises on start/stop in a way that blocks boot.
"""

from __future__ import annotations

import asyncio
import os
import time
from dataclasses import dataclass
from typing import Any, Optional

from schemas.auth import SignupRequest
from services.auth_service import AuthService
from core.request_context import (
    clear_request_id,
    get_signup_auth_success,
    get_signup_profile_success,
    get_signup_user_id,
    set_request_id,
)
from core.signup_logging import log_signup_event
from core.supabase_retry import (
    extract_retry_after_seconds,
    is_rate_limit_error,
    is_transient_network_error,
)

QUEUE_WAIT_TIMEOUT_SEC = 90.0

# Adaptive inter-signup pacing (ms) — single worker only
MIN_QUEUE_DELAY_MS = 250.0
MAX_QUEUE_DELAY_MS = 3000.0
# Discrete steps for one-level increases / gradual decreases
_DELAY_LEVELS_MS = (250.0, 500.0, 750.0, 1000.0, 1500.0, 2000.0, 2500.0, 3000.0)
# Exponential smoothing toward a lower target after success (do not snap to floor)
_SMOOTH_ALPHA = 0.35


def _flag_enabled() -> bool:
    raw = os.getenv("ENABLE_SIGNUP_QUEUE", "true")
    return raw.strip().lower() in ("1", "true", "yes", "on")


def _nearest_level(delay_ms: float) -> float:
    best = _DELAY_LEVELS_MS[0]
    best_dist = abs(delay_ms - best)
    for level in _DELAY_LEVELS_MS:
        dist = abs(delay_ms - level)
        if dist < best_dist:
            best = level
            best_dist = dist
    return best


def _next_higher_level(delay_ms: float) -> float:
    for level in _DELAY_LEVELS_MS:
        if level > delay_ms + 1.0:
            return level
    return MAX_QUEUE_DELAY_MS


def _next_lower_level(delay_ms: float) -> float:
    lower = MIN_QUEUE_DELAY_MS
    for level in _DELAY_LEVELS_MS:
        if level < delay_ms - 1.0:
            lower = level
        else:
            break
    return max(MIN_QUEUE_DELAY_MS, lower)


class SignupQueueTimeout(Exception):
    """Raised when a signup waited in queue longer than QUEUE_WAIT_TIMEOUT_SEC."""


class QueuedSignupError(Exception):
    """Wraps AuthService failures so request-scoped flags survive the queue boundary."""

    def __init__(
        self,
        cause: BaseException,
        *,
        auth_success: bool,
        profile_success: bool,
        user_id: Optional[str],
    ) -> None:
        self.cause = cause
        self.auth_success = auth_success
        self.profile_success = profile_success
        self.user_id = user_id
        super().__init__(str(cause))


def _unwrap_exc(exc: BaseException) -> BaseException:
    if isinstance(exc, QueuedSignupError):
        return exc.cause
    return exc


def run_signup_with_context(
    payload: SignupRequest,
    request_id: Optional[str],
) -> dict:
    """Call existing AuthService.signup with fresh request context (thread-safe)."""
    clear_request_id()
    if request_id:
        set_request_id(request_id)
    try:
        return AuthService.signup(payload)
    except Exception as exc:
        raise QueuedSignupError(
            exc,
            auth_success=get_signup_auth_success(),
            profile_success=get_signup_profile_success(),
            user_id=get_signup_user_id(),
        ) from exc


@dataclass
class SignupQueueItem:
    request_id: Optional[str]
    payload: SignupRequest
    enqueued_at: float
    future: asyncio.Future


class SignupQueueManager:
    """Owns one asyncio.Queue and one async worker coroutine."""

    def __init__(self) -> None:
        self._queue: Optional[asyncio.Queue] = None
        self._worker_task: Optional[asyncio.Task] = None
        self._enabled: bool = False
        self._stopping: bool = False
        self._max_queue_length: int = 0
        # Adaptive pacing state (ms between signups)
        self._delay_ms: float = MIN_QUEUE_DELAY_MS
        # Lightweight in-memory stats for validation reports
        self.stats: dict[str, Any] = {
            "enqueued": 0,
            "completed": 0,
            "failed": 0,
            "timeouts": 0,
            "wait_ms": [],
            "process_ms": [],
            "total_ms": [],
            "max_queue_length": 0,
            "delay_ms": [],
            "max_delay_ms": MIN_QUEUE_DELAY_MS,
            "delay_increases": 0,
            "delay_decreases": 0,
            "count_429": 0,
        }

    @property
    def enabled(self) -> bool:
        return self._enabled

    @property
    def current_delay_ms(self) -> float:
        return self._delay_ms

    def qsize(self) -> int:
        if self._queue is None:
            return 0
        return self._queue.qsize()

    def _record_delay(self) -> None:
        self.stats["delay_ms"].append(self._delay_ms)
        if self._delay_ms > float(self.stats.get("max_delay_ms") or 0):
            self.stats["max_delay_ms"] = self._delay_ms

    def _log_current_delay(
        self,
        *,
        reason: str,
        queue_size: int,
        event: str = "CURRENT_QUEUE_DELAY",
    ) -> None:
        log_signup_event(
            event,
            stage="QUEUE",
            auth_success=False,
            profile_success=False,
            queue_length=queue_size,
            delay_ms=round(self._delay_ms, 2),
            QUEUE_PACING_REASON=reason,
            CURRENT_QUEUE_DELAY=round(self._delay_ms, 2),
        )

    def _set_delay(
        self,
        new_delay_ms: float,
        *,
        reason: str,
        queue_size: int,
        increased: bool,
    ) -> None:
        new_delay_ms = max(MIN_QUEUE_DELAY_MS, min(MAX_QUEUE_DELAY_MS, float(new_delay_ms)))
        prev = self._delay_ms
        if abs(new_delay_ms - prev) < 0.5:
            self._delay_ms = new_delay_ms
            self._record_delay()
            self._log_current_delay(reason=reason, queue_size=queue_size)
            return

        self._delay_ms = new_delay_ms
        self._record_delay()
        if increased:
            self.stats["delay_increases"] = int(self.stats.get("delay_increases") or 0) + 1
            log_signup_event(
                "QUEUE_DELAY_INCREASE",
                stage="QUEUE",
                auth_success=False,
                profile_success=False,
                queue_length=queue_size,
                delay_ms=round(self._delay_ms, 2),
                previous_delay_ms=round(prev, 2),
                QUEUE_PACING_REASON=reason,
                CURRENT_QUEUE_DELAY=round(self._delay_ms, 2),
                level="warning",
            )
        else:
            self.stats["delay_decreases"] = int(self.stats.get("delay_decreases") or 0) + 1
            log_signup_event(
                "QUEUE_DELAY_DECREASE",
                stage="QUEUE",
                auth_success=False,
                profile_success=False,
                queue_length=queue_size,
                delay_ms=round(self._delay_ms, 2),
                previous_delay_ms=round(prev, 2),
                QUEUE_PACING_REASON=reason,
                CURRENT_QUEUE_DELAY=round(self._delay_ms, 2),
            )
        self._log_current_delay(reason=reason, queue_size=queue_size)

    def _adapt_after_success(self, queue_size: int) -> None:
        """Gradually ease delay toward the next lower level (exponential smoothing)."""
        target = _next_lower_level(self._delay_ms)
        if self._delay_ms <= MIN_QUEUE_DELAY_MS + 0.5:
            self._record_delay()
            self._log_current_delay(reason="success_at_floor", queue_size=queue_size)
            return
        # Smooth toward lower target — several successes needed to reach floor
        smoothed = (1.0 - _SMOOTH_ALPHA) * self._delay_ms + _SMOOTH_ALPHA * target
        smoothed = max(MIN_QUEUE_DELAY_MS, smoothed)
        self._set_delay(
            smoothed,
            reason="signup_success",
            queue_size=queue_size,
            increased=False,
        )

    def _adapt_after_failure(self, exc: BaseException, queue_size: int) -> None:
        cause = _unwrap_exc(exc)

        retry_after = extract_retry_after_seconds(cause)
        if retry_after is not None and retry_after > 0:
            retry_ms = min(MAX_QUEUE_DELAY_MS, max(MIN_QUEUE_DELAY_MS, retry_after * 1000.0))
            self._set_delay(
                retry_ms,
                reason="retry_after_header",
                queue_size=queue_size,
                increased=retry_ms >= self._delay_ms,
            )
            if is_rate_limit_error(cause):
                self.stats["count_429"] = int(self.stats.get("count_429") or 0) + 1
            return

        if is_rate_limit_error(cause):
            self.stats["count_429"] = int(self.stats.get("count_429") or 0) + 1
            # Step up toward higher levels (250→500→1000→1500→2000→3000)
            higher = _next_higher_level(self._delay_ms)
            # Prefer at least doubling when already mid-range, capped by levels
            doubled = min(MAX_QUEUE_DELAY_MS, max(higher, self._delay_ms * 2.0))
            self._set_delay(
                _nearest_level(doubled) if doubled < MAX_QUEUE_DELAY_MS else MAX_QUEUE_DELAY_MS,
                reason="rate_limit_429",
                queue_size=queue_size,
                increased=True,
            )
            return

        if is_transient_network_error(cause):
            self._set_delay(
                _next_higher_level(self._delay_ms),
                reason="transient_network",
                queue_size=queue_size,
                increased=True,
            )
            return

        # Non-pacing failures (validation, duplicate, etc.) — keep current delay
        self._record_delay()
        self._log_current_delay(reason="non_pacing_failure", queue_size=queue_size)

    async def start(self) -> None:
        """Start the worker. Never raises — logs QUEUE_DISABLED on any failure."""
        try:
            if not _flag_enabled():
                log_signup_event(
                    "QUEUE_DISABLED",
                    stage="QUEUE",
                    auth_success=False,
                    profile_success=False,
                    reason="ENABLE_SIGNUP_QUEUE=false",
                )
                self._enabled = False
                return

            self._queue = asyncio.Queue()
            self._stopping = False
            self._delay_ms = MIN_QUEUE_DELAY_MS
            self._worker_task = asyncio.create_task(
                self._worker_loop(), name="signup-queue-worker"
            )
            self._enabled = True
            log_signup_event(
                "QUEUE_STARTED",
                stage="QUEUE",
                auth_success=False,
                profile_success=False,
                queue_length=0,
                delay_ms=round(self._delay_ms, 2),
                CURRENT_QUEUE_DELAY=round(self._delay_ms, 2),
                QUEUE_PACING_REASON="worker_start",
            )
        except Exception as exc:
            self._enabled = False
            self._queue = None
            self._worker_task = None
            try:
                log_signup_event(
                    "QUEUE_DISABLED",
                    stage="QUEUE",
                    auth_success=False,
                    profile_success=False,
                    exception_type=type(exc).__name__,
                    error_message=str(exc),
                    reason="init_failed",
                    level="error",
                )
            except Exception:
                pass

    async def stop(self) -> None:
        """Stop the worker cleanly. Never prevents shutdown."""
        if not self._enabled and self._worker_task is None:
            return
        try:
            self._stopping = True
            if self._queue is not None:
                await self._queue.put(None)  # sentinel
            if self._worker_task is not None:
                try:
                    await asyncio.wait_for(self._worker_task, timeout=5.0)
                except (asyncio.TimeoutError, Exception):
                    self._worker_task.cancel()
                    try:
                        await self._worker_task
                    except (asyncio.CancelledError, Exception):
                        pass
        except Exception:
            pass
        finally:
            self._enabled = False
            self._worker_task = None
            self._queue = None

    async def submit(
        self,
        payload: SignupRequest,
        request_id: Optional[str],
    ) -> dict:
        """Enqueue signup and await the worker Future (max queue wait 90s)."""
        if not self._enabled or self._queue is None:
            # Failsafe direct path — same AuthService, no duplication of business logic
            return await asyncio.to_thread(
                run_signup_with_context, payload, request_id
            )

        loop = asyncio.get_running_loop()
        future: asyncio.Future = loop.create_future()
        item = SignupQueueItem(
            request_id=request_id,
            payload=payload,
            enqueued_at=time.perf_counter(),
            future=future,
        )

        queue_length = self._queue.qsize() + 1
        if queue_length > self._max_queue_length:
            self._max_queue_length = queue_length
            self.stats["max_queue_length"] = queue_length

        self.stats["enqueued"] += 1
        if request_id:
            set_request_id(request_id)
        log_signup_event(
            "QUEUE_ENQUEUED",
            stage="QUEUE",
            auth_success=False,
            profile_success=False,
            queue_length=queue_length,
        )
        log_signup_event(
            "QUEUE_SIZE",
            stage="QUEUE",
            auth_success=False,
            profile_success=False,
            queue_length=queue_length,
        )

        await self._queue.put(item)

        try:
            # Bound total client wait: queue wait timeout + headroom for one signup
            return await asyncio.wait_for(
                future, timeout=QUEUE_WAIT_TIMEOUT_SEC + 120.0
            )
        except asyncio.TimeoutError:
            self.stats["timeouts"] += 1
            if not future.done():
                future.cancel()
            log_signup_event(
                "QUEUE_TIMEOUT",
                stage="QUEUE",
                auth_success=False,
                profile_success=False,
                queue_length=self.qsize(),
                elapsed=QUEUE_WAIT_TIMEOUT_SEC * 1000.0,
                level="error",
            )
            raise SignupQueueTimeout(
                "Server temporarily busy. Please try again."
            ) from None

    async def _worker_loop(self) -> None:
        assert self._queue is not None
        while True:
            item = await self._queue.get()
            try:
                if item is None:
                    # Drain: reject any stragglers then exit
                    break

                wait_ms = (time.perf_counter() - item.enqueued_at) * 1000.0
                qlen = self._queue.qsize()

                if item.request_id:
                    set_request_id(item.request_id)

                if wait_ms > QUEUE_WAIT_TIMEOUT_SEC * 1000.0:
                    self.stats["timeouts"] += 1
                    log_signup_event(
                        "QUEUE_TIMEOUT",
                        stage="QUEUE",
                        auth_success=False,
                        profile_success=False,
                        queue_length=qlen,
                        elapsed=round(wait_ms, 2),
                        QUEUE_WAIT_MS=round(wait_ms, 2),
                        delay_ms=round(self._delay_ms, 2),
                        CURRENT_QUEUE_DELAY=round(self._delay_ms, 2),
                        level="error",
                    )
                    if not item.future.done():
                        item.future.set_exception(
                            SignupQueueTimeout(
                                "Server temporarily busy. Please try again."
                            )
                        )
                    # Still pace before next item
                    await self._pace_before_next(qlen)
                    continue

                log_signup_event(
                    "QUEUE_STARTED",
                    stage="QUEUE",
                    auth_success=False,
                    profile_success=False,
                    queue_length=qlen,
                    elapsed=round(wait_ms, 2),
                    QUEUE_WAIT_MS=round(wait_ms, 2),
                    delay_ms=round(self._delay_ms, 2),
                    CURRENT_QUEUE_DELAY=round(self._delay_ms, 2),
                )

                process_started = time.perf_counter()
                try:
                    result = await asyncio.to_thread(
                        run_signup_with_context,
                        item.payload,
                        item.request_id,
                    )
                    process_ms = (time.perf_counter() - process_started) * 1000.0
                    total_ms = (time.perf_counter() - item.enqueued_at) * 1000.0
                    self.stats["completed"] += 1
                    self.stats["wait_ms"].append(wait_ms)
                    self.stats["process_ms"].append(process_ms)
                    self.stats["total_ms"].append(total_ms)
                    log_signup_event(
                        "QUEUE_COMPLETED",
                        stage="QUEUE",
                        auth_success=True,
                        profile_success=True,
                        user_id=result.get("user_id"),
                        queue_length=self.qsize(),
                        elapsed=round(total_ms, 2),
                        QUEUE_WAIT_MS=round(wait_ms, 2),
                        QUEUE_PROCESS_MS=round(process_ms, 2),
                        QUEUE_TOTAL_MS=round(total_ms, 2),
                        delay_ms=round(self._delay_ms, 2),
                        CURRENT_QUEUE_DELAY=round(self._delay_ms, 2),
                    )
                    if not item.future.done():
                        item.future.set_result(result)
                    self._adapt_after_success(self.qsize())
                except Exception as exc:
                    process_ms = (time.perf_counter() - process_started) * 1000.0
                    total_ms = (time.perf_counter() - item.enqueued_at) * 1000.0
                    self.stats["failed"] += 1
                    self.stats["wait_ms"].append(wait_ms)
                    self.stats["process_ms"].append(process_ms)
                    self.stats["total_ms"].append(total_ms)
                    log_signup_event(
                        "QUEUE_FAILED",
                        stage="QUEUE",
                        auth_success=False,
                        profile_success=False,
                        queue_length=self.qsize(),
                        elapsed=round(total_ms, 2),
                        QUEUE_WAIT_MS=round(wait_ms, 2),
                        QUEUE_PROCESS_MS=round(process_ms, 2),
                        QUEUE_TOTAL_MS=round(total_ms, 2),
                        exception_type=type(exc).__name__,
                        error_message=str(exc),
                        delay_ms=round(self._delay_ms, 2),
                        CURRENT_QUEUE_DELAY=round(self._delay_ms, 2),
                        level="error",
                    )
                    if not item.future.done():
                        item.future.set_exception(exc)
                    self._adapt_after_failure(exc, self.qsize())

                await self._pace_before_next(self.qsize())
            finally:
                self._queue.task_done()

    async def _pace_before_next(self, queue_size: int) -> None:
        """Sleep adaptive delay before processing the next queued signup."""
        if self._stopping:
            return
        delay_s = max(0.0, self._delay_ms / 1000.0)
        if delay_s <= 0:
            return
        self._log_current_delay(
            reason="pace_before_next",
            queue_size=queue_size,
            event="CURRENT_QUEUE_DELAY",
        )
        try:
            await asyncio.sleep(delay_s)
        except asyncio.CancelledError:
            raise
        except Exception:
            pass


# Process-wide singleton (one FastAPI / Uvicorn worker process)
signup_queue_manager = SignupQueueManager()
