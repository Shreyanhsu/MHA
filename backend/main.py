# backend/main.py

from dotenv import load_dotenv
load_dotenv()  # MUST be first

import logging
import os
import time
from datetime import datetime, timezone

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.exception_handlers import request_validation_exception_handler
from routers.api import router as api_router
from routers.assessments import router as assessments_router
from routers.dashboard import router as dashboard_router
from routers.admin import router as admin_router
from routers.research import router as research_router
from middleware.performance import PerformanceMiddleware
from middleware.request_id import RequestIdMiddleware
from core.request_context import set_request_id
from core.signup_logging import get_render_instance_info, log_signup_event
from core.login_logging import log_login_event
from core.signup_queue import signup_queue_manager
from services import research_local_preview

# Hard local-preview gate. Raises at import time (so the process refuses to boot)
# when RESEARCH_LOCAL_PREVIEW is enabled on a production-configured service.
research_local_preview.assert_preview_allowed()
research_local_preview.log_preview_startup()

# Do NOT attach StreamHandlers at import time.
# Render injects GUNICORN_CMD_ARGS=--preload; handlers created before fork
# can deadlock worker boot with no traceback.
logging.getLogger("mha.signup").setLevel(logging.INFO)
logging.getLogger("mha.startup").setLevel(logging.INFO)

app = FastAPI(title="MHA Backend")

from fastapi.middleware.cors import CORSMiddleware

# Performance monitoring middleware
app.add_middleware(PerformanceMiddleware)

# Request correlation (X-Request-ID) — observability only
app.add_middleware(RequestIdMiddleware)

# CORS middleware - uses environment variable for production flexibility
ALLOWED_ORIGINS = os.getenv("ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-Request-ID", "X-Process-Time"],
)


@app.on_event("startup")
async def log_application_startup() -> None:
    """Emit startup diagnostic without ever blocking / failing boot."""
    try:
        started = time.perf_counter()
        version = (
            os.getenv("APP_VERSION") or os.getenv("RENDER_GIT_COMMIT") or "1.0.0"
        )
        if os.getenv("ENVIRONMENT"):
            environment = os.getenv("ENVIRONMENT")
        elif os.getenv("APP_ENV"):
            environment = os.getenv("APP_ENV")
        elif os.getenv("RENDER") or os.getenv("RENDER_SERVICE_ID"):
            environment = "production"
        else:
            environment = "development"

        worker_count = (
            os.getenv("WEB_CONCURRENCY")
            or os.getenv("UVICORN_WORKERS")
            or os.getenv("WORKERS")
            or "1"
        )

        startup_ms = round((time.perf_counter() - started) * 1000.0, 2)
        payload = {
            "event": "APPLICATION_STARTUP",
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "application_version": version,
            "environment": environment,
            "worker_count": worker_count,
            "worker_id": str(os.getpid()),
            "startup_time_ms": startup_ms,
            "service": "backend",
        }
        # Include Render instance fields only when present (never invent values)
        try:
            payload.update(get_render_instance_info())
        except Exception:
            pass

        import json

        line = json.dumps(payload, default=str)
        # Always write to stdout (Render captures this). Logging is best-effort.
        print(line, flush=True)
        try:
            logging.getLogger("mha.startup").info(line)
        except Exception:
            pass
    except Exception as exc:
        # Never prevent FastAPI / Gunicorn from becoming ready
        try:
            print(f'{{"event":"APPLICATION_STARTUP_LOG_FAILED","error":"{exc}"}}', flush=True)
        except Exception:
            pass

    # Signup queue: best-effort — never block boot if init fails
    try:
        await signup_queue_manager.start()
    except Exception as exc:
        try:
            print(
                f'{{"event":"QUEUE_DISABLED","error":"{exc}","reason":"startup_failed"}}',
                flush=True,
            )
        except Exception:
            pass


@app.on_event("shutdown")
async def stop_signup_queue() -> None:
    """Stop the signup queue worker cleanly (best-effort)."""
    try:
        await signup_queue_manager.stop()
    except Exception:
        pass


@app.exception_handler(RequestValidationError)
async def signup_aware_validation_handler(request: Request, exc: RequestValidationError):
    """Log signup/login validation failures without changing the default 422 response."""
    try:
        path = request.url.path.rstrip("/")
        rid = getattr(request.state, "request_id", None) or request.headers.get(
            "X-Request-ID"
        )
        if rid:
            set_request_id(rid)

        if path.endswith("/auth/signup"):
            log_signup_event(
                "VALIDATION_START",
                stage="VALIDATION",
                http_status=422,
                auth_success=False,
                profile_success=False,
                level="warning",
            )
            log_signup_event(
                "VALIDATION_END",
                stage="VALIDATION",
                http_status=422,
                error_class="VALIDATION_ERROR",
                exception_type="RequestValidationError",
                error_message=str(exc.errors()),
                auth_success=False,
                profile_success=False,
                level="warning",
            )
        elif path.endswith("/auth/login"):
            log_login_event(
                "LOGIN_HTTP_RECEIVED",
                stage="BACKEND_RECEIVED",
                http_status=422,
                auth_success=False,
                profile_success=False,
                level="warning",
            )
            log_login_event(
                "LOGIN_VALIDATION_START",
                stage="VALIDATION",
                http_status=422,
                auth_success=False,
                profile_success=False,
                level="warning",
            )
            log_login_event(
                "LOGIN_VALIDATION_FAIL",
                stage="VALIDATION",
                http_status=422,
                exception_type="RequestValidationError",
                error_message=str(exc.errors()),
                response_body={"detail": exc.errors()},
                failure_class="LOGIN_UNKNOWN",
                auth_success=False,
                profile_success=False,
                level="warning",
            )
            log_login_event(
                "LOGIN_HTTP_RESPONSE",
                stage="HTTP_RESPONSE",
                http_status=422,
                exception_type="RequestValidationError",
                error_message=str(exc.errors()),
                response_body={"detail": exc.errors()},
                auth_success=False,
                profile_success=False,
                level="warning",
            )
    except Exception:
        # Observability must never break request handling
        pass
    return await request_validation_exception_handler(request, exc)


@app.get("/health")
def health():
    return {"status": "ok"}


app.include_router(api_router)
app.include_router(assessments_router)
app.include_router(dashboard_router)
app.include_router(admin_router)
app.include_router(research_router)
