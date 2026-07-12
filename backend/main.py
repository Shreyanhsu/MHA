# backend/main.py

from dotenv import load_dotenv
load_dotenv()  # MUST be first

import logging
import os
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.exception_handlers import request_validation_exception_handler
from routers.api import router as api_router
from routers.assessments import router as assessments_router
from routers.dashboard import router as dashboard_router
from routers.admin import router as admin_router
from middleware.performance import PerformanceMiddleware
from middleware.request_id import RequestIdMiddleware
from core.request_context import set_request_id
from core.signup_logging import log_signup_event

logging.getLogger("mha.signup").setLevel(logging.INFO)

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


@app.exception_handler(RequestValidationError)
async def signup_aware_validation_handler(request: Request, exc: RequestValidationError):
    """Log signup validation failures without changing the default 422 response."""
    if request.url.path.rstrip("/").endswith("/auth/signup"):
        rid = getattr(request.state, "request_id", None) or request.headers.get(
            "X-Request-ID"
        )
        if rid:
            set_request_id(rid)
        log_signup_event(
            "SIGNUP_VALIDATION_ERROR",
            stage="VALIDATION",
            http_status=422,
            error_class="VALIDATION_ERROR",
            exception_type="RequestValidationError",
            error_message=str(exc.errors()),
            auth_success=False,
            profile_success=False,
            level="warning",
        )
    return await request_validation_exception_handler(request, exc)


@app.get("/health")
def health():
    return {"status": "ok"}


app.include_router(api_router)
app.include_router(assessments_router)
app.include_router(dashboard_router)
app.include_router(admin_router)
