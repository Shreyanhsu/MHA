# Production Hardening Report

**Date:** 2026-07-12  
**Scope:** Signup reliability + diagnostics only  
**Constraint:** No business-logic redesign; auth/assessment/admin/DB/API contracts unchanged  
**Status:** Ready for review — **not pushed, not deployed**

---

## 1. Files modified

| File | Change |
|---|---|
| `frontend/src/pages/auth/Signup.tsx` | Duplicate-submit guard, disable inputs, loading UI, extended UI log events, full error capture in logs |
| `frontend/src/services/auth.service.ts` | Complete backend exception capture in structured logs (UI message unchanged) |
| `frontend/src/lib/signupLogger.ts` | Extended payload types for exception / Supabase fields |
| `backend/routers/auth.py` | Stage events (`SIGNUP_RECEIVED` … `SIGNUP_EXCEPTION` / `SIGNUP_RESPONSE`); client meta re-bind |
| `backend/services/auth_service.py` | Renamed stage events to required diagnostics names; full Supabase error objects |
| `backend/core/signup_logging.py` | Always emit required diagnostic fields; **no truncation** of exceptions |
| `backend/core/request_context.py` | `client_ip` / `user_agent` context vars |
| `backend/middleware/request_id.py` | Capture client IP + User-Agent into request context |
| `backend/database/supabase_client.py` | Module-level client cache (behaviour-preserving latency fix) |
| `backend/main.py` | `APPLICATION_STARTUP` log; validation stage logs aligned |
| `tests/pages/SignupPage.ts` | Submit button matcher accepts loading label |

---

## 2. Duplicate request protection

Implemented on the signup form:

| Control | Implementation |
|---|---|
| Disable button immediately | `disabled={isSubmitting}` + button text **Creating Account...** + spinner |
| Disable all inputs | Every `GlassInput` / `GlassSelect` receives `disabled={isSubmitting}` |
| Prevent Enter multi-submit | Form `onSubmit` + synchronous `signupInFlightRef` blocks re-entry before React re-render |
| Ignore submits while active | Early return + `SIGNUP_DUPLICATE_CLICK_PREVENTED` log |
| Prevent duplicate API calls | In-flight ref set **before** `await signup(...)` |
| Re-enable after success/failure | `finally` clears ref + `isSubmitting` (validation failure also clears) |

Loading message shown while request runs:

> Creating your account...  
> Please wait.  
> Do not refresh or click again.

User-facing error text remains:

> Unable to create account. Please try again.

---

## 3. Logging improvements

### Frontend (kept + extended)

Existing request-id flow retained (`X-Request-ID`, `[MHA_SIGNUP]`).

**New / required events:**

- `SIGNUP_BUTTON_CLICKED`
- `SIGNUP_DUPLICATE_CLICK_PREVENTED`
- `SIGNUP_LOADING_STARTED`
- `SIGNUP_LOADING_FINISHED`
- `SIGNUP_UI_SUCCESS`
- `SIGNUP_UI_FAILED`

On failure, logs store (complete, not shortened):

- Exception class
- Supabase error code (when present in payload)
- Supabase / backend message
- HTTP status
- Request ID
- Full `response_detail` / `backend_exception`

### Backend stage events

- `SIGNUP_RECEIVED`
- `VALIDATION_START` / `VALIDATION_END`
- `SUPABASE_AUTH_START` / `SUPABASE_AUTH_SUCCESS` / `SUPABASE_AUTH_FAIL`
- `PROFILE_LOOKUP_START` / `PROFILE_LOOKUP_END`
- `PROFILE_INSERT_START` / `PROFILE_INSERT_SUCCESS` / `PROFILE_INSERT_FAIL`
- (`PROFILE_UPDATE_*` retained for existing update path — behaviour unchanged)
- `SIGNUP_RESPONSE`
- `SIGNUP_EXCEPTION`

**Every signup log line includes:** `request_id`, `timestamp`, `worker_id`, `duration_ms`, `http_status`, `user_agent`, `client_ip`, `auth_success`, `profile_success`.

API error `detail` remains a **string** (contract unchanged). Full exception + traceback + Supabase attributes are logged server-side only.

### Startup log

On backend start, emits JSON:

- `application_version` (`APP_VERSION` / `RENDER_GIT_COMMIT` / `1.0.0`)
- `environment`
- `worker_count` (`WEB_CONCURRENCY` / `UVICORN_WORKERS` / `WORKERS` / `1`)
- `startup_time_ms`
- `worker_id` (PID)

---

## 4. Latency improvements

### Applied (safe, behaviour-preserving)

| Item | Current | Improved | Expected impact |
|---|---|---|---|
| Supabase client creation | `create_client(...)` on **every** signup/login/me call | Module-level singleton cache for anon + admin clients | Saves repeated HTTP client / SDK init per request (typically tens–hundreds of ms cold; smaller warm). **No API or data-path change.** |

### Reviewed — no further safe change without behaviour risk

| Finding | Why not changed |
|---|---|
| Auth `sign_up` then profile lookup then insert/update | Sequential by design; collapsing to upsert would alter conflict / update semantics |
| Separate anon + admin clients | Required by current privilege model |
| Profile existence lookup before write | Preserves existing insert-vs-update branch; removing it changes write path |
| Blocking sync FastAPI handler | Async rewrite would be architectural, out of scope |

**Conclusion:** One safe optimization applied (client cache). No other signup latency change was safe without altering behaviour.

---

## 5. Remaining risks

1. **Supabase Auth rate limits / burst failures** still exist under classroom concurrency (~20 concurrent signups previously failed with AUTH_FAILED / HTTP 400). Hardening reduces *duplicate* load from double-clicks; it does not raise Supabase limits.
2. **Non-atomic auth → profile** path unchanged (auth user can exist if profile write fails).
3. **Opaque user-facing error** unchanged by design — operators must use Request ID + backend logs / browser `[MHA_SIGNUP]` for root cause.
4. **Frontend hardening is not live until Vercel deploy**; Playwright below validated **current production** signup behaviour + local TypeScript build of new UI.
5. Backend diagnostics / client cache / startup log require **Render redeploy** to take effect.

---

## 6. Build / validation result

| Check | Result |
|---|---|
| Frontend TypeScript + Vite build (`frontend` `npm run build`) | **PASS** |
| Python syntax (`py_compile` on all modified backend modules) | **PASS** |
| Full backend import in local Python 3.14 venv | **SKIPPED** — pinned `pydantic-core` cannot build on Python 3.14 in this environment (not a code defect; Render uses supported runtime) |
| Playwright `signup.single` (production) | **PASS** (1/1, ~42s) |
| Playwright `signup.concurrent5` (production) | **PASS** (5/5 success, avg ~5.5s) |
| Login after signup | **PASS** (single + concurrent suites wait for `/login` redirect after HTTP 201) |
| Duplicate-click / loading UI E2E on production | **Not exercised on live UI yet** — code present locally; verify after frontend deploy |

---

## 7. Deployment checklist

Wait for review approval, then:

- [ ] Review this report and diffs (no push performed in this phase)
- [ ] Commit hardening changes on an approved branch
- [ ] Deploy **backend** (Render) — enables stage logs, full exception capture, client cache, startup log
- [ ] Deploy **frontend** (Vercel) — enables duplicate-click protection + loading UI + extended client logs
- [ ] Confirm Render logs show `APPLICATION_STARTUP` on boot
- [ ] Smoke: one manual signup → see `Creating Account...` / disabled fields
- [ ] Smoke: rapid double-click → only one `POST /auth/signup`; console shows `SIGNUP_DUPLICATE_CLICK_PREVENTED` if second click attempted
- [ ] Smoke: failed signup still shows generic UI message; browser console / Render logs contain Request ID + full exception
- [ ] Correlate one Request ID across Vercel client logs and Render `mha.signup` lines
- [ ] Optional: re-run Playwright single + concurrent5 against production after both deploys
- [ ] Do **not** raise classroom concurrency above previously measured safe max (**15**) until Supabase capacity is addressed separately

---

## Summary

Signup behaviour and contracts are unchanged. Production hardening adds **submit locking**, **richer diagnostics**, **full exception capture in logs**, a **startup banner**, and a **safe Supabase client cache**. Ready for human review before push/deploy.
