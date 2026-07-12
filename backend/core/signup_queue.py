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

QUEUE_WAIT_TIMEOUT_SEC = 90.0


def _flag_enabled() -> bool:
    raw = os.getenv("ENABLE_SIGNUP_QUEUE", "true")
    return raw.strip().lower() in ("1", "true", "yes", "on")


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
        }

    @property
    def enabled(self) -> bool:
        return self._enabled

    def qsize(self) -> int:
        if self._queue is None:
            return 0
        return self._queue.qsize()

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
                        level="error",
                    )
                    if not item.future.done():
                        item.future.set_exception(
                            SignupQueueTimeout(
                                "Server temporarily busy. Please try again."
                            )
                        )
                    continue

                log_signup_event(
                    "QUEUE_STARTED",
                    stage="QUEUE",
                    auth_success=False,
                    profile_success=False,
                    queue_length=qlen,
                    elapsed=round(wait_ms, 2),
                    QUEUE_WAIT_MS=round(wait_ms, 2),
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
                    )
                    if not item.future.done():
                        item.future.set_result(result)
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
                        level="error",
                    )
                    if not item.future.done():
                        item.future.set_exception(exc)
            finally:
                self._queue.task_done()


# Process-wide singleton (one FastAPI / Uvicorn worker process)
signup_queue_manager = SignupQueueManager()
