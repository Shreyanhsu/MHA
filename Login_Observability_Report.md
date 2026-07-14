# Login Observability Report

**Generated:** 2026-07-14T05:20:17.833389+00:00

Instrumentation-only validation. Authentication behaviour and API contracts unchanged.

## Validation matrix

| Scenario | HTTP status | request_id | Event count |
|----------|-------------|------------|-------------|
| `successful_login` | 200 | `0e310323-95c1-451b-bd9a-adbb5d14264f` | 11 |
| `invalid_password` | 401 | `c62c5943-d14f-4533-aad8-63e1cf5597c4` | 9 |
| `unknown_email` | 401 | `63287135-facd-40ae-8374-04ea83cfb488` | 9 |

## Timeline of login events (success path)

- `LOGIN_HTTP_RECEIVED` (stage=BACKEND_RECEIVED, duration_ms=None, http_status=None, failure_class=None)
- `LOGIN_VALIDATION_START` (stage=VALIDATION, duration_ms=None, http_status=None, failure_class=None)
- `LOGIN_VALIDATION_SUCCESS` (stage=VALIDATION, duration_ms=0.06, http_status=None, failure_class=None)
- `LOGIN_AUTH_START` (stage=AUTH, duration_ms=None, http_status=None, failure_class=None)
- `SUPABASE_LOGIN_REQUEST` (stage=AUTH, duration_ms=None, http_status=None, failure_class=None)
- `SUPABASE_LOGIN_RESPONSE` (stage=AUTH, duration_ms=350.7, http_status=None, failure_class=None)
- `PROFILE_LOOKUP_START` (stage=PROFILE, duration_ms=None, http_status=None, failure_class=None)
- `PROFILE_LOOKUP_FAIL` (stage=PROFILE, duration_ms=601.57, http_status=None, failure_class=LOGIN_PROFILE_NOT_FOUND)
- `LOGIN_PROFILE_FAIL` (stage=PROFILE, duration_ms=601.57, http_status=None, failure_class=LOGIN_PROFILE_NOT_FOUND)
- `SESSION_CREATED` (stage=SESSION, duration_ms=1134.15, http_status=None, failure_class=None)
- `LOGIN_HTTP_RESPONSE` (stage=HTTP_RESPONSE, duration_ms=1134.6, http_status=200, failure_class=None)

## Timeline of login events (invalid password)

- `LOGIN_HTTP_RECEIVED` (stage=BACKEND_RECEIVED, duration_ms=None, http_status=None, failure_class=None)
- `LOGIN_VALIDATION_START` (stage=VALIDATION, duration_ms=None, http_status=None, failure_class=None)
- `LOGIN_VALIDATION_SUCCESS` (stage=VALIDATION, duration_ms=0.04, http_status=None, failure_class=None)
- `LOGIN_AUTH_START` (stage=AUTH, duration_ms=None, http_status=None, failure_class=None)
- `SUPABASE_LOGIN_REQUEST` (stage=AUTH, duration_ms=None, http_status=None, failure_class=None)
- `SUPABASE_LOGIN_RESPONSE` (stage=AUTH, duration_ms=104.83, http_status=None, failure_class=LOGIN_INVALID_PASSWORD)
- `LOGIN_AUTH_FAIL` (stage=AUTH, duration_ms=104.83, http_status=None, failure_class=LOGIN_INVALID_PASSWORD)
- `LOGIN_EXCEPTION` (stage=HTTP_RESPONSE, duration_ms=106.75, http_status=401, failure_class=LOGIN_INVALID_PASSWORD)
- `LOGIN_HTTP_RESPONSE` (stage=HTTP_RESPONSE, duration_ms=106.75, http_status=401, failure_class=LOGIN_INVALID_PASSWORD)

## Timeline of login events (unknown email)

- `LOGIN_HTTP_RECEIVED` (stage=BACKEND_RECEIVED, duration_ms=None, http_status=None, failure_class=None)
- `LOGIN_VALIDATION_START` (stage=VALIDATION, duration_ms=None, http_status=None, failure_class=None)
- `LOGIN_VALIDATION_SUCCESS` (stage=VALIDATION, duration_ms=0.04, http_status=None, failure_class=None)
- `LOGIN_AUTH_START` (stage=AUTH, duration_ms=None, http_status=None, failure_class=None)
- `SUPABASE_LOGIN_REQUEST` (stage=AUTH, duration_ms=None, http_status=None, failure_class=None)
- `SUPABASE_LOGIN_RESPONSE` (stage=AUTH, duration_ms=18.04, http_status=None, failure_class=LOGIN_INVALID_PASSWORD)
- `LOGIN_AUTH_FAIL` (stage=AUTH, duration_ms=18.04, http_status=None, failure_class=LOGIN_INVALID_PASSWORD)
- `LOGIN_EXCEPTION` (stage=HTTP_RESPONSE, duration_ms=19.51, http_status=401, failure_class=LOGIN_INVALID_PASSWORD)
- `LOGIN_HTTP_RESPONSE` (stage=HTTP_RESPONSE, duration_ms=19.51, http_status=401, failure_class=LOGIN_INVALID_PASSWORD)

## Example success log

```json
{
  "timestamp": "2026-07-14T05:20:17.697989+00:00",
  "event": "LOGIN_HTTP_RESPONSE",
  "stage": "HTTP_RESPONSE",
  "request_id": "0e310323-95c1-451b-bd9a-adbb5d14264f",
  "route": "/api/v1/auth/login",
  "worker_id": "1524",
  "service": "backend",
  "duration_ms": 1134.6,
  "http_status": 200,
  "user_agent": "login-obs-validator/1.0",
  "client_ip": "testclient",
  "auth_success": true,
  "profile_success": false,
  "email_mask": "t***@gmail.com",
  "email_hash": "1d8c753794ef869eaee5dbc690be09655eac409d4d960e644824f474af16a26e",
  "total_login_duration_ms": 1134.6,
  "validation_duration_ms": 0.06,
  "access_token_returned": true,
  "refresh_token_returned": true,
  "session_returned": true
}
```

## Example invalid password log

```json
{
  "timestamp": "2026-07-14T05:20:17.806688+00:00",
  "event": "LOGIN_AUTH_FAIL",
  "stage": "AUTH",
  "request_id": "c62c5943-d14f-4533-aad8-63e1cf5597c4",
  "route": "/api/v1/auth/login",
  "worker_id": "1524",
  "service": "backend",
  "duration_ms": 104.83,
  "http_status": null,
  "user_agent": "login-obs-validator/1.0",
  "client_ip": "testclient",
  "auth_success": false,
  "profile_success": false,
  "exception_class": "AuthApiError",
  "exception_type": "AuthApiError",
  "error_message": "Invalid login credentials",
  "supabase_error": {
    "exception_class": "AuthApiError",
    "message": "Invalid login credentials",
    "traceback": "Traceback (most recent call last):\n  File \"C:\\Users\\Shreyanshu\\MHA\\backend\\.venv_boot\\Lib\\site-packages\\gotrue\\_sync\\gotrue_base_api.py\", line 120, in _request\n    response.raise_for_status()\n  File \"C:\\Users\\Shreyanshu\\MHA\\backend\\.venv_boot\\Lib\\site-packages\\httpx\\_models.py\", line 763, in raise_for_status\n    raise HTTPStatusError(message, request=request, response=self)\nhttpx.HTTPStatusError: Client error '400 Bad Request' for url 'https://iumoxlzicojxxlbmglkh.supabase.co/auth/v1/token?grant_type=password'\nFor more information check: https://developer.mozilla.org/en-US/docs/Web/HTTP/Status/400\n\nDuring handling of the above exception, another exception occurred:\n\nTraceback (most recent call last):\n  File \"C:\\Users\\Shreyanshu\\MHA\\backend\\services\\auth_service.py\", line 429, in login\n    res = supabase.auth.sign_in_with_password({\n          ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^\n  File \"C:\\Users\\Shreyanshu\\MHA\\backend\\.venv_boot\\Lib\\site-packages\\gotrue\\_sync\\gotrue_client.py\", line 271, in sign_in_with_password\n    response = self._request(\n               ^^^^^^^^^^^^^^\n  File \"C:\\Users\\Shreyanshu\\MHA\\backend\\.venv_boot\\Lib\\site-packages\\gotrue\\_sync\\gotrue_base_api.py\", line 125, in _request\n    raise handle_exception(e)\ngotrue.errors.AuthApiError: Invalid login credentials\n",
    "code": "invalid_credentials",
    "status": 400,
    "args": [
      "Invalid login credentials"
    ]
  },
  "email_mask": "t***@gmail.com",
  "email_hash": "1d8c753794ef869eaee5dbc690be09655eac409d4d960e644824f474af16a26e",
  "auth_duration_ms": 104.83,
  "supabase_error_code": "invalid_credentials",
  "supabase_error_message": "Invalid login credentials",
  "response_body": {
    "exception_class": "AuthApiError",
    "message": "Invalid login credentials",
    "traceback": "Traceback (most recent call last):\n  File \"C:\\Users\\Shreyanshu\\MHA\\backend\\.venv_boot\\Lib\\site-packages\\gotrue\\_sync\\gotrue_base_api.py\", line 120, in _request\n    response.raise_for_status()\n  File \"C:\\Users\\Shreyanshu\\MHA\\backend\\.venv_boot\\Lib\\site-packages\\httpx\\_models.py\", line 763, in raise_for_status\n    raise HTTPStatusError(message, request=request, response=self)\nhttpx.HTTPStatusError: Client error '400 Bad Request' for url 'https://iumoxlzicojxxlbmglkh.supabase.co/auth/v1/token?grant_type=password'\nFor more information check: https://developer.mozilla.org/en-US/docs/Web/HTTP/Status/400\n\nDuring handling of the above exception, another exception occurred:\n\nTraceback (most recent call last):\n  File \"C:\\Users\\Shreyanshu\\MHA\\backend\\services\\auth_service.py\", line 429, in login\n    res = supabase.auth.sign_in_with_password({\n          ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^\n  File \"C:\\Users\\Shreyanshu\\MHA\\backend\\.venv_boot\\Lib\\site-packages\\gotrue\\_sync\\gotrue_client.py\", line 271, in sign_in_with_password\n    response = self._request(\n               ^^^^^^^^^^^^^^\n  File \"C:\\Users\\Shreyanshu\\MHA\\backend\\.venv_boot\\Lib\\site-packages\\gotrue\\_sync\\gotrue_base_api.py\", line 125, in _request\n    raise handle_exception(e)\ngotrue.errors.AuthApiError: Invalid login credentials\n",
    "code": "invalid_credentials",
    "status": 400,
    "args": [
      "Invalid login credentials"
    ]
  },
  "stacktrace": "Traceback (most recent call last):\n  File \"C:\\Users\\Shreyanshu\\MHA\\backend\\.venv_boot\\Lib\\site-packages\\gotrue\\_sync\\gotrue_base_api.py\", line 120, in _request\n    response.raise_for_status()\n  File \"C:\\Users\\Shreyanshu\\MHA\\backend\\.venv_boot\\Lib\\site-packages\\httpx\\_models.py\", line 763, in raise_for_status\n    raise HTTPStatusError(message, request=request, response=self)\nhttpx.HTTPStatusError: Client error '400 Bad Request' for url 'https://iumoxlzicojxxlbmglkh.supabase.co/auth/v1/token?grant_type=password'\nFor more information check: https://developer.mozilla.org/en-US/docs/Web/HTTP/Status/400\n\nDuring handling of the above exception, another exception occurred:\n\nTraceback (most recent call last):\n  File \"C:\\Users\\Shreyanshu\\MHA\\backend\\services\\auth_service.py\", line 429, in login\n    res = supabase.auth.sign_in_with_password({\n          ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^\n  File \"C:\\Users\\Shreyanshu\\MHA\\backend\\.venv_boot\\Lib\\site-packages\\gotrue\\_sync\\gotrue_client.py\", line 271, in sign_in_with_password\n    response = self._request(\n               ^^^^^^^^^^^^^^\n  File \"C:\\Users\\Shreyanshu\\MHA\\backend\\.venv_boot\\Lib\\site-packages\\gotrue\\_sync\\gotrue_base_api.py\", line 125, in _request\n    raise handle_exception(e)\ngotrue.errors.AuthApiError: Invalid login credentials\n",
  "auth_user_found": false,
  "session_returned": false,
  "access_token_returned": false,
  "refresh_token_returned": false,
  "user_object_returned": false,
  "profile_lookup_executed": false,
  "failure_class": "LOGIN_INVALID_PASSWORD"
}
```

## Example unknown email log

```json
{
  "timestamp": "2026-07-14T05:20:17.830353+00:00",
  "event": "LOGIN_AUTH_FAIL",
  "stage": "AUTH",
  "request_id": "63287135-facd-40ae-8374-04ea83cfb488",
  "route": "/api/v1/auth/login",
  "worker_id": "1524",
  "service": "backend",
  "duration_ms": 18.04,
  "http_status": null,
  "user_agent": "login-obs-validator/1.0",
  "client_ip": "testclient",
  "auth_success": false,
  "profile_success": false,
  "exception_class": "AuthApiError",
  "exception_type": "AuthApiError",
  "error_message": "Invalid login credentials",
  "supabase_error": {
    "exception_class": "AuthApiError",
    "message": "Invalid login credentials",
    "traceback": "Traceback (most recent call last):\n  File \"C:\\Users\\Shreyanshu\\MHA\\backend\\.venv_boot\\Lib\\site-packages\\gotrue\\_sync\\gotrue_base_api.py\", line 120, in _request\n    response.raise_for_status()\n  File \"C:\\Users\\Shreyanshu\\MHA\\backend\\.venv_boot\\Lib\\site-packages\\httpx\\_models.py\", line 763, in raise_for_status\n    raise HTTPStatusError(message, request=request, response=self)\nhttpx.HTTPStatusError: Client error '400 Bad Request' for url 'https://iumoxlzicojxxlbmglkh.supabase.co/auth/v1/token?grant_type=password'\nFor more information check: https://developer.mozilla.org/en-US/docs/Web/HTTP/Status/400\n\nDuring handling of the above exception, another exception occurred:\n\nTraceback (most recent call last):\n  File \"C:\\Users\\Shreyanshu\\MHA\\backend\\services\\auth_service.py\", line 429, in login\n    res = supabase.auth.sign_in_with_password({\n          ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^\n  File \"C:\\Users\\Shreyanshu\\MHA\\backend\\.venv_boot\\Lib\\site-packages\\gotrue\\_sync\\gotrue_client.py\", line 271, in sign_in_with_password\n    response = self._request(\n               ^^^^^^^^^^^^^^\n  File \"C:\\Users\\Shreyanshu\\MHA\\backend\\.venv_boot\\Lib\\site-packages\\gotrue\\_sync\\gotrue_base_api.py\", line 125, in _request\n    raise handle_exception(e)\ngotrue.errors.AuthApiError: Invalid login credentials\n",
    "code": "invalid_credentials",
    "status": 400,
    "args": [
      "Invalid login credentials"
    ]
  },
  "email_mask": "u***@example.com",
  "email_hash": "dd3b0159468bdf73366d6528befae051fe9cf4bd97f7d874fd89b5f464193304",
  "auth_duration_ms": 18.04,
  "supabase_error_code": "invalid_credentials",
  "supabase_error_message": "Invalid login credentials",
  "response_body": {
    "exception_class": "AuthApiError",
    "message": "Invalid login credentials",
    "traceback": "Traceback (most recent call last):\n  File \"C:\\Users\\Shreyanshu\\MHA\\backend\\.venv_boot\\Lib\\site-packages\\gotrue\\_sync\\gotrue_base_api.py\", line 120, in _request\n    response.raise_for_status()\n  File \"C:\\Users\\Shreyanshu\\MHA\\backend\\.venv_boot\\Lib\\site-packages\\httpx\\_models.py\", line 763, in raise_for_status\n    raise HTTPStatusError(message, request=request, response=self)\nhttpx.HTTPStatusError: Client error '400 Bad Request' for url 'https://iumoxlzicojxxlbmglkh.supabase.co/auth/v1/token?grant_type=password'\nFor more information check: https://developer.mozilla.org/en-US/docs/Web/HTTP/Status/400\n\nDuring handling of the above exception, another exception occurred:\n\nTraceback (most recent call last):\n  File \"C:\\Users\\Shreyanshu\\MHA\\backend\\services\\auth_service.py\", line 429, in login\n    res = supabase.auth.sign_in_with_password({\n          ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^\n  File \"C:\\Users\\Shreyanshu\\MHA\\backend\\.venv_boot\\Lib\\site-packages\\gotrue\\_sync\\gotrue_client.py\", line 271, in sign_in_with_password\n    response = self._request(\n               ^^^^^^^^^^^^^^\n  File \"C:\\Users\\Shreyanshu\\MHA\\backend\\.venv_boot\\Lib\\site-packages\\gotrue\\_sync\\gotrue_base_api.py\", line 125, in _request\n    raise handle_exception(e)\ngotrue.errors.AuthApiError: Invalid login credentials\n",
    "code": "invalid_credentials",
    "status": 400,
    "args": [
      "Invalid login credentials"
    ]
  },
  "stacktrace": "Traceback (most recent call last):\n  File \"C:\\Users\\Shreyanshu\\MHA\\backend\\.venv_boot\\Lib\\site-packages\\gotrue\\_sync\\gotrue_base_api.py\", line 120, in _request\n    response.raise_for_status()\n  File \"C:\\Users\\Shreyanshu\\MHA\\backend\\.venv_boot\\Lib\\site-packages\\httpx\\_models.py\", line 763, in raise_for_status\n    raise HTTPStatusError(message, request=request, response=self)\nhttpx.HTTPStatusError: Client error '400 Bad Request' for url 'https://iumoxlzicojxxlbmglkh.supabase.co/auth/v1/token?grant_type=password'\nFor more information check: https://developer.mozilla.org/en-US/docs/Web/HTTP/Status/400\n\nDuring handling of the above exception, another exception occurred:\n\nTraceback (most recent call last):\n  File \"C:\\Users\\Shreyanshu\\MHA\\backend\\services\\auth_service.py\", line 429, in login\n    res = supabase.auth.sign_in_with_password({\n          ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^\n  File \"C:\\Users\\Shreyanshu\\MHA\\backend\\.venv_boot\\Lib\\site-packages\\gotrue\\_sync\\gotrue_client.py\", line 271, in sign_in_with_password\n    response = self._request(\n               ^^^^^^^^^^^^^^\n  File \"C:\\Users\\Shreyanshu\\MHA\\backend\\.venv_boot\\Lib\\site-packages\\gotrue\\_sync\\gotrue_base_api.py\", line 125, in _request\n    raise handle_exception(e)\ngotrue.errors.AuthApiError: Invalid login credentials\n",
  "auth_user_found": false,
  "session_returned": false,
  "access_token_returned": false,
  "refresh_token_returned": false,
  "user_object_returned": false,
  "profile_lookup_executed": false,
  "failure_class": "LOGIN_INVALID_PASSWORD"
}
```

## Notes

- Failure classifications (`LOGIN_INVALID_PASSWORD`, `LOGIN_USER_NOT_FOUND`, etc.) appear only in logs and are never returned in API responses.
- Supabase Auth returns the same `invalid_credentials` / `Invalid login credentials` payload for both wrong password and unknown email. Log `failure_class` is therefore `LOGIN_INVALID_PASSWORD` for both; distinguish scenarios via `email_mask` / request context and auth duration timing (unknown email is typically faster).
- `LOGIN_USER_NOT_FOUND` is reserved for explicit Supabase signals (`user not found` / matching error codes) when present.
- Passwords, access tokens, and refresh tokens are never written to log lines (boolean presence flags like `access_token_returned` are allowed).
- Profile lookup after successful auth is diagnostic-only and does not change login success (HTTP 200 still returned when session tokens exist).
- Frontend emits `[MHA_LOGIN]` console events: `LOGIN_UI_START` → `LOGIN_API_REQUEST` → `LOGIN_API_RESPONSE` → `LOGIN_UI_SUCCESS` / `LOGIN_UI_FAIL`.

## Expected backend event flow

```
LOGIN_HTTP_RECEIVED
→ LOGIN_VALIDATION_START
→ LOGIN_VALIDATION_SUCCESS | LOGIN_VALIDATION_FAIL
→ LOGIN_AUTH_START
→ SUPABASE_LOGIN_REQUEST
→ SUPABASE_LOGIN_RESPONSE
→ (success) PROFILE_LOOKUP_START → PROFILE_LOOKUP_SUCCESS | PROFILE_LOOKUP_FAIL
→ (success) SESSION_CREATED
→ LOGIN_HTTP_RESPONSE

On auth failure: LOGIN_AUTH_FAIL → LOGIN_EXCEPTION → LOGIN_HTTP_RESPONSE
```

## Response bodies (redacted)

### successful_login

```json
{
  "access_token": "[REDACTED]",
  "refresh_token": "[REDACTED]",
  "token_type": "bearer"
}
```

### invalid_password

```json
{
  "detail": "Invalid email or password"
}
```

### unknown_email

```json
{
  "detail": "Invalid email or password"
}
```
