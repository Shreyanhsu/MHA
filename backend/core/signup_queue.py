# backend/core/signup_queue.py
"""In-process signup queue — serializes AuthService.signup under one async worker.

v2: adaptive timeout, wait estimator (moving avg of last 50), smarter pacing.
Failsafe: if start() fails, the manager stays disabled and callers use the
direct signup path. Never raises on start/stop in a way that blocks boot.
"""

from __future__ import annotations

import asyncio
import os
import time
from collections import deque
from dataclasses import dataclass
from typing import Any, Deque, Optional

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

# Adaptive timeout clamps (seconds)
MIN_QUEUE_TIMEOUT_SEC = 60.0
MAX_QUEUE_TIMEOUT_SEC = 180.0
TIMEOUT_SAFETY_BUFFER_SEC = 30.0
# Fallback process time before enough samples exist
DEFAULT_PROCESS_MS = 2000.0
PROCESS_SAMPLE_WINDOW = 50
# Significant processing-time rise vs previous moving average
PROCESS_RISE_RATIO = 1.25
# How long a 429 "recently" suppresses delay decreases
RECENT_429_COOLDOWN_SEC = 60.0

# Adaptive inter-signup pacing (ms)
MIN_QUEUE_DELAY_MS = 250.0
MAX_QUEUE_DELAY_MS = 3000.0
_DELAY_LEVELS_MS = (250.0, 500.0, 750.0, 1000.0, 1500.0, 2000.0, 2500.0, 3000.0)
_SMOOTH_ALPHA = 0.35
_SMOOTH_ALPHA_SLOW = 0.22  # slower ease-down when calming after load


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
    """Raised when a signup exceeded its adaptive queue wait timeout."""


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
    estimated_wait_sec: float = 0.0
    timeout_sec: float = MIN_QUEUE_TIMEOUT_SEC
    queue_length_at_enqueue: int = 0


class SignupQueueManager:
    """Owns one asyncio.Queue and one async worker coroutine."""

    def __init__(self) -> None:
        self._queue: Optional[asyncio.Queue] = None
        self._worker_task: Optional[asyncio.Task] = None
        self._enabled: bool = False
        self._stopping: bool = False
        self._max_queue_length: int = 0
        self._delay_ms: float = MIN_QUEUE_DELAY_MS
        self._process_samples: Deque[float] = deque(maxlen=PROCESS_SAMPLE_WINDOW)
        self._prev_moving_avg_ms: float = DEFAULT_PROCESS_MS
        self._last_429_at: float = 0.0
        self._last_timeout_sec: float = MIN_QUEUE_TIMEOUT_SEC
        # Last estimate for optional callers / validation (no API redesign)
        self.last_estimated_wait_sec: Optional[float] = None
        self.stats: dict[str, Any] = self._empty_stats()

    @staticmethod
    def _empty_stats() -> dict[str, Any]:
        return {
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
            "estimated_wait_sec": [],
            "timeout_sec": [],
            "actual_vs_estimated": [],
            "moving_avg_ms": [],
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

    def moving_average_processing_ms(self) -> float:
        if not self._process_samples:
            return DEFAULT_PROCESS_MS
        return sum(self._process_samples) / len(self._process_samples)

    def estimate_wait_seconds(self, queue_length: int) -> float:
        """estimated_wait = (qlen × avg_process) + (delay × qlen), in seconds."""
        qlen = max(0, int(queue_length))
        avg_ms = self.moving_average_processing_ms()
        return (qlen * avg_ms + self._delay_ms * qlen) / 1000.0

    def compute_timeout_seconds(self, estimated_wait_sec: float) -> float:
        raw = float(estimated_wait_sec) + TIMEOUT_SAFETY_BUFFER_SEC
        return max(MIN_QUEUE_TIMEOUT_SEC, min(MAX_QUEUE_TIMEOUT_SEC, raw))

    def _record_process_sample(self, process_ms: float, queue_size: int) -> None:
        prev = self.moving_average_processing_ms()
        self._prev_moving_avg_ms = prev
        self._process_samples.append(float(process_ms))
        avg = self.moving_average_processing_ms()
        self.stats["moving_avg_ms"].append(avg)
        log_signup_event(
            "QUEUE_MOVING_AVERAGE",
            stage="QUEUE",
            auth_success=False,
            profile_success=False,
            queue_length=queue_size,
            moving_average_processing=round(avg, 2),
            sample_count=len(self._process_samples),
            process_ms=round(process_ms, 2),
            previous_moving_average=round(prev, 2),
        )

    def _record_delay(self) -> None:
        self.stats["delay_ms"].append(self._delay_ms)
        if self._delay_ms > float(self.stats.get("max_delay_ms") or 0):
            self.stats["max_delay_ms"] = self._delay_ms

    def _recent_429(self) -> bool:
        if self._last_429_at <= 0:
            return False
        return (time.perf_counter() - self._last_429_at) < RECENT_429_COOLDOWN_SEC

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
            QUEUE_DELAY_REASON=reason,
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
                QUEUE_DELAY_REASON=reason,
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
                QUEUE_DELAY_REASON=reason,
                CURRENT_QUEUE_DELAY=round(self._delay_ms, 2),
            )
        self._log_current_delay(reason=reason, queue_size=queue_size)

    def _adapt_after_success(self, process_ms: float, queue_size: int) -> None:
        """Update moving average; ease delay only if load is improving and no recent 429."""
        self._record_process_sample(process_ms, queue_size)
        avg = self.moving_average_processing_ms()
        prev = self._prev_moving_avg_ms

        # Processing time rose significantly → increase delay (smooth)
        if prev > 0 and avg >= prev * PROCESS_RISE_RATIO and len(self._process_samples) >= 3:
            target = _next_higher_level(self._delay_ms)
            smoothed = (1.0 - _SMOOTH_ALPHA) * self._delay_ms + _SMOOTH_ALPHA * target
            self._set_delay(
                smoothed,
                reason="processing_time_rise",
                queue_size=queue_size,
                increased=True,
            )
            return

        # Decrease slowly only when avg is falling AND no recent 429
        if self._recent_429():
            self._record_delay()
            self._log_current_delay(
                reason="hold_after_recent_429",
                queue_size=queue_size,
            )
            return

        if avg < prev and self._delay_ms > MIN_QUEUE_DELAY_MS + 0.5:
            target = _next_lower_level(self._delay_ms)
            smoothed = (1.0 - _SMOOTH_ALPHA_SLOW) * self._delay_ms + _SMOOTH_ALPHA_SLOW * target
            self._set_delay(
                max(MIN_QUEUE_DELAY_MS, smoothed),
                reason="processing_time_fall",
                queue_size=queue_size,
                increased=False,
            )
            return

        if self._delay_ms > MIN_QUEUE_DELAY_MS + 0.5:
            target = _next_lower_level(self._delay_ms)
            smoothed = (1.0 - _SMOOTH_ALPHA_SLOW) * self._delay_ms + _SMOOTH_ALPHA_SLOW * target
            self._set_delay(
                max(MIN_QUEUE_DELAY_MS, smoothed),
                reason="signup_success_smooth",
                queue_size=queue_size,
                increased=False,
            )
            return

        self._record_delay()
        self._log_current_delay(reason="success_at_floor", queue_size=queue_size)

    def _adapt_after_failure(
        self,
        exc: BaseException,
        process_ms: float,
        queue_size: int,
        *,
        is_timeout: bool = False,
    ) -> None:
        if process_ms > 0:
            self._record_process_sample(process_ms, queue_size)

        if is_timeout:
            self._set_delay(
                _next_higher_level(self._delay_ms),
                reason="queue_timeout",
                queue_size=queue_size,
                increased=True,
            )
            return

        cause = _unwrap_exc(exc)

        retry_after = extract_retry_after_seconds(cause)
        if retry_after is not None and retry_after > 0:
            retry_ms = min(MAX_QUEUE_DELAY_MS, max(MIN_QUEUE_DELAY_MS, retry_after * 1000.0))
            if is_rate_limit_error(cause):
                self.stats["count_429"] = int(self.stats.get("count_429") or 0) + 1
                self._last_429_at = time.perf_counter()
            self._set_delay(
                retry_ms,
                reason="retry_after_header",
                queue_size=queue_size,
                increased=retry_ms >= self._delay_ms,
            )
            return

        if is_rate_limit_error(cause):
            self.stats["count_429"] = int(self.stats.get("count_429") or 0) + 1
            self._last_429_at = time.perf_counter()
            higher = _next_higher_level(self._delay_ms)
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

        self._record_delay()
        self._log_current_delay(reason="non_pacing_failure", queue_size=queue_size)

    def _maybe_log_timeout_updated(self, timeout_sec: float, estimated_wait: float) -> None:
        if abs(timeout_sec - self._last_timeout_sec) < 0.5:
            return
        prev = self._last_timeout_sec
        self._last_timeout_sec = timeout_sec
        log_signup_event(
            "QUEUE_TIMEOUT_UPDATED",
            stage="QUEUE",
            auth_success=False,
            profile_success=False,
            previous_timeout_sec=round(prev, 2),
            timeout_sec=round(timeout_sec, 2),
            estimated_wait=round(estimated_wait, 2),
            moving_average_processing=round(self.moving_average_processing_ms(), 2),
            current_delay=round(self._delay_ms, 2),
        )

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
            self._process_samples.clear()
            self._prev_moving_avg_ms = DEFAULT_PROCESS_MS
            self._last_429_at = 0.0
            self._last_timeout_sec = MIN_QUEUE_TIMEOUT_SEC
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
                QUEUE_DELAY_REASON="worker_start",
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
                await self._queue.put(None)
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
        """Enqueue signup and await the worker Future (adaptive timeout)."""
        if not self._enabled or self._queue is None:
            return await asyncio.to_thread(
                run_signup_with_context, payload, request_id
            )

        queue_length = self._queue.qsize() + 1
        estimated_wait = self.estimate_wait_seconds(queue_length)
        timeout_sec = self.compute_timeout_seconds(estimated_wait)
        self.last_estimated_wait_sec = estimated_wait
        self._maybe_log_timeout_updated(timeout_sec, estimated_wait)

        if request_id:
            set_request_id(request_id)

        avg_ms = self.moving_average_processing_ms()
        log_signup_event(
            "QUEUE_ESTIMATED_WAIT",
            stage="QUEUE",
            auth_success=False,
            profile_success=False,
            queue_length=queue_length,
            estimated_wait=round(estimated_wait, 3),
            moving_average_processing=round(avg_ms, 2),
            current_delay=round(self._delay_ms, 2),
            timeout_sec=round(timeout_sec, 2),
        )

        loop = asyncio.get_running_loop()
        future: asyncio.Future = loop.create_future()
        item = SignupQueueItem(
            request_id=request_id,
            payload=payload,
            enqueued_at=time.perf_counter(),
            future=future,
            estimated_wait_sec=estimated_wait,
            timeout_sec=timeout_sec,
            queue_length_at_enqueue=queue_length,
        )

        if queue_length > self._max_queue_length:
            self._max_queue_length = queue_length
            self.stats["max_queue_length"] = queue_length

        self.stats["enqueued"] += 1
        self.stats["estimated_wait_sec"].append(estimated_wait)
        self.stats["timeout_sec"].append(timeout_sec)

        log_signup_event(
            "QUEUE_ENQUEUED",
            stage="QUEUE",
            auth_success=False,
            profile_success=False,
            queue_length=queue_length,
            estimated_wait=round(estimated_wait, 3),
            timeout_sec=round(timeout_sec, 2),
        )
        log_signup_event(
            "QUEUE_SIZE",
            stage="QUEUE",
            auth_success=False,
            profile_success=False,
            queue_length=queue_length,
        )

        await self._queue.put(item)

        # Client await: adaptive queue wait + one processing slot headroom
        client_timeout = timeout_sec + (avg_ms / 1000.0) + 15.0
        try:
            return await asyncio.wait_for(future, timeout=client_timeout)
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
                elapsed=timeout_sec * 1000.0,
                timeout_sec=round(timeout_sec, 2),
                estimated_wait=round(estimated_wait, 3),
                level="error",
            )
            self._adapt_after_failure(
                SignupQueueTimeout("Server temporarily busy. Please try again."),
                0.0,
                self.qsize(),
                is_timeout=True,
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
                    break

                wait_ms = (time.perf_counter() - item.enqueued_at) * 1000.0
                qlen = self._queue.qsize()

                if item.request_id:
                    set_request_id(item.request_id)

                # Accuracy sample when we start (or timeout)
                if item.estimated_wait_sec > 0:
                    self.stats["actual_vs_estimated"].append(
                        {
                            "estimated_sec": item.estimated_wait_sec,
                            "actual_wait_ms": wait_ms,
                            "error_sec": (wait_ms / 1000.0) - item.estimated_wait_sec,
                        }
                    )

                timeout_ms = item.timeout_sec * 1000.0
                if wait_ms > timeout_ms:
                    self.stats["timeouts"] += 1
                    log_signup_event(
                        "QUEUE_TIMEOUT",
                        stage="QUEUE",
                        auth_success=False,
                        profile_success=False,
                        queue_length=qlen,
                        elapsed=round(wait_ms, 2),
                        QUEUE_WAIT_MS=round(wait_ms, 2),
                        timeout_sec=round(item.timeout_sec, 2),
                        estimated_wait=round(item.estimated_wait_sec, 3),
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
                    self._adapt_after_failure(
                        SignupQueueTimeout("timeout"),
                        0.0,
                        qlen,
                        is_timeout=True,
                    )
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
                    estimated_wait=round(item.estimated_wait_sec, 3),
                    timeout_sec=round(item.timeout_sec, 2),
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
                        estimated_wait=round(item.estimated_wait_sec, 3),
                        delay_ms=round(self._delay_ms, 2),
                        CURRENT_QUEUE_DELAY=round(self._delay_ms, 2),
                    )
                    if not item.future.done():
                        item.future.set_result(result)
                    self._adapt_after_success(process_ms, self.qsize())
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
                        estimated_wait=round(item.estimated_wait_sec, 3),
                        delay_ms=round(self._delay_ms, 2),
                        CURRENT_QUEUE_DELAY=round(self._delay_ms, 2),
                        level="error",
                    )
                    if not item.future.done():
                        item.future.set_exception(exc)
                    self._adapt_after_failure(exc, process_ms, self.qsize())

                await self._pace_before_next(self.qsize())
            finally:
                self._queue.task_done()

    async def _pace_before_next(self, queue_size: int) -> None:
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
