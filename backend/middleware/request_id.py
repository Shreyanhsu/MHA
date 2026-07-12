# backend/middleware/request_id.py
"""Request ID middleware — correlation only; does not alter business responses."""

from __future__ import annotations

import uuid
from typing import Optional

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response

from core.request_context import clear_request_id, set_client_meta, set_request_id

REQUEST_ID_HEADER = "X-Request-ID"


def _client_ip(request: Request) -> Optional[str]:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip() or None
    real_ip = request.headers.get("x-real-ip")
    if real_ip:
        return real_ip.strip() or None
    if request.client:
        return request.client.host
    return None


class RequestIdMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next) -> Response:
        incoming = request.headers.get(REQUEST_ID_HEADER) or request.headers.get(
            "X-Correlation-ID"
        )
        request_id = (incoming or "").strip() or str(uuid.uuid4())

        set_request_id(request_id)
        set_client_meta(
            client_ip=_client_ip(request),
            user_agent=request.headers.get("user-agent"),
        )
        request.state.request_id = request_id
        request.state.client_ip = _client_ip(request)
        request.state.user_agent = request.headers.get("user-agent")

        try:
            response = await call_next(request)
        finally:
            clear_request_id()

        response.headers[REQUEST_ID_HEADER] = request_id
        return response
