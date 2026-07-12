"""
Performance monitoring middleware for FastAPI
Logs request duration and adds timing headers
"""
import time
from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import Response
import logging

from core.request_context import get_request_id

logger = logging.getLogger(__name__)


class PerformanceMiddleware(BaseHTTPMiddleware):
    """
    Middleware to track API request performance.
    Adds X-Process-Time header and logs slow requests.
    """

    async def dispatch(self, request: Request, call_next):
        start_time = time.time()

        # Process request
        response: Response = await call_next(request)

        # Calculate duration
        process_time = time.time() - start_time
        process_time_ms = round(process_time * 1000, 2)

        # Add header
        response.headers["X-Process-Time"] = f"{process_time_ms}ms"

        request_id = getattr(request.state, "request_id", None) or get_request_id()
        rid = f" request_id={request_id}" if request_id else ""

        # Log slow requests (> 1 second)
        if process_time > 1.0:
            logger.warning(
                f"SLOW REQUEST: {request.method} {request.url.path} "
                f"took {process_time_ms}ms{rid}"
            )
        else:
            logger.info(
                f"{request.method} {request.url.path} - {process_time_ms}ms{rid}"
            )

        return response
