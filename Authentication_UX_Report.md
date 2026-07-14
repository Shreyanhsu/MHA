# Authentication UX Report

**Generated:** 2026-07-14T05:27:47.039515+00:00

Validates user-friendly auth error handling. HTTP status codes preserved; structured `detail.code` added for UX. Stack traces are not exposed in API responses. Structured logs unchanged.

## Scenario results

| Scenario | HTTP | Public code | Frontend toast |
|----------|------|-------------|----------------|
| `existing_user_login` | 200 | `—` | Welcome back! |
| `new_user_signup` | 201 | `—` | Account created successfully. (2s then redirect) |
| `duplicate_signup` | 422 | `USER_ALREADY_EXISTS` | This email is already registered. Please log in instead. [Go to Login] |
| `wrong_password` | 401 | `INVALID_CREDENTIALS` | Incorrect email or password. |
| `unknown_email` | 401 | `INVALID_CREDENTIALS` | Incorrect email or password. |

## Response details (redacted)

### existing_user_login

```json
{
  "http_status": 200,
  "detail": {
    "access_token": "[REDACTED]",
    "refresh_token": "[REDACTED]",
    "token_type": "bearer"
  },
  "body": {
    "access_token": "[REDACTED]",
    "refresh_token": "[REDACTED]",
    "token_type": "bearer"
  },
  "frontend_toast": "Welcome back!"
}
```

### new_user_signup

```json
{
  "http_status": 201,
  "detail": null,
  "body": {
    "user_id": "dd7ca6c1-ed9c-4dd6-b697-24a32bf76658",
    "email": "ux.new+18f531e167@example.com",
    "message": "Signup successful. Please verify your email."
  },
  "frontend_toast": "Account created successfully. (2s then redirect)"
}
```

### duplicate_signup

```json
{
  "http_status": 422,
  "detail": {
    "code": "USER_ALREADY_EXISTS",
    "message": "User already registered"
  },
  "body": null,
  "frontend_toast": "This email is already registered. Please log in instead. [Go to Login]"
}
```

### wrong_password

```json
{
  "http_status": 401,
  "detail": {
    "code": "INVALID_CREDENTIALS",
    "message": "Invalid email or password"
  },
  "body": null,
  "frontend_toast": "Incorrect email or password."
}
```

### unknown_email

```json
{
  "http_status": 401,
  "detail": {
    "code": "INVALID_CREDENTIALS",
    "message": "Invalid email or password"
  },
  "body": null,
  "frontend_toast": "Incorrect email or password."
}
```

## Frontend toast mapping

| Code | Toast |
|------|-------|
| `USER_ALREADY_EXISTS` | This email is already registered. Please log in instead. [Go to Login] |
| `RATE_LIMIT` | High traffic detected. Your account request is being processed. Please keep this page open. |
| `QUEUE_TIMEOUT` | Your request is taking longer than expected. Please wait a little longer before trying again. |
| `VALIDATION_ERROR` | Please complete all required fields correctly. |
| `NETWORK_ERROR` | Unable to reach the server. Check your internet connection. |
| `INVALID_CREDENTIALS` | Incorrect email or password. |
| `USER_NOT_FOUND` | No account was found with this email. Please sign up first. [Go to Signup] |
| `UNKNOWN_ERROR` | Something went wrong / Unable to create account. |
| `SIGNUP_SUCCESS` | Account created successfully. (2s then redirect) |
| `LOGIN_SUCCESS` | Welcome back! |

## Notes

- Login failures from Supabase typically map to `INVALID_CREDENTIALS` for both wrong password and unknown email (same provider response).
- `USER_NOT_FOUND` toast is implemented and shown when the backend returns that code; otherwise unknown email uses `INVALID_CREDENTIALS`.
- Signup success waits 2 seconds after “Account created successfully.” then redirects to Login.
- Duplicate signup returns existing status with `USER_ALREADY_EXISTS` (not stack traces).
