# Final Reliability Report

**Generated:** 2026-07-12  
**Change:** Shared backend Supabase/httpx retry helper + profile-only retries after auth success  
**Push / deploy:** **Not performed** (awaiting review)

---

## What was implemented (local)

| Item | Detail |
|---|---|
| New module | `backend/core/supabase_retry.py` — **one** reusable `with_supabase_retry()` |
| Auth path | `anon.auth.sign_up` wrapped once; no duplicate retry loops |
| Profile path | lookup / insert / update wrapped; **auth is never re-run** after `auth_success` |
| Idempotency | If insert hits duplicate/unique → re-lookup → update → success |
| Transient only | 429 / `over_request_rate_limit`, `RemoteProtocolError`, `ConnectionTerminated`, Read/Connect timeouts, disconnects |
| Never retried | duplicate email, invalid password, validation, permission, bad request |
| Policy | Max **4** attempts; delays **1 / 2 / 4 / 8** s with **±20% jitter**; honors **Retry-After** when present |
| Logs | `RETRY_STARTED`, `RETRY_DELAY`, `RETRY_SUCCESS`, `RETRY_FAILED` (+ request_id, attempt, retry_after, error_class, elapsed) |
| Frontend | **Unchanged** (per requirements) |

---

## Baseline (before this change)

From prior production concurrency evidence:

| Scenario | Success | Fail | Notes |
|---|---:|---:|---|
| Original N=20 (no retry) | **5 / 20** | 15 | Mostly Auth 429 `over_request_rate_limit` |
| After frontend/backend Auth 429 retry (deployed earlier) | **8 / 20** (true UI) | 12 | Mix of exhausted 429 + `Server disconnected` + `ConnectionTerminated` |

Confirmed failure classes already identified:

1. Supabase Auth **HTTP 429** / `over_request_rate_limit`  
2. Post-auth profile path **`Server disconnected` / ConnectionTerminated / timeouts**

---

## After implementation — live validation

> Playwright hit **currently deployed** production.  
> This report’s **new profile/network retry helper is local-only until Render deploy**.  
> Live results therefore measure the **already-deployed** Auth 429 retry stack, not the new unified helper.

### Test results

| Suite | Success | Fail | Avg duration | Notes |
|---|---:|---:|---:|---|
| Single signup | **1 / 1** | 0 | ~46.5 s | PASS |
| Concurrent 5 | **5 / 5** | 0 | 41180 ms | PASS |
| Concurrent 20 | **18 / 20** | 2 | 4765 ms | True UI success = Playwright success |

### Concurrent 20 remaining failures

| Request ID | HTTP | Detail | Frontend retry? |
|---|---:|---|---|
| `b25c3353-a86e-47a3-be1f-99e9023d876f` | 400 | `Server disconnected` | No (not 429) |
| `bd5de240-6d79-47dc-a661-84a3d9bb6bff` | 400 | `Server disconnected` | No (not 429) |

These are exactly **Failure #2** (post-auth / transport disconnect). The new backend helper is designed to retry them on **profile** (and auth) operations without re-signing-up.

### Recovery counters (this live run)

| Metric | Value |
|---|---|
| 429 recovered (frontend `SIGNUP_RETRY_SUCCESS` in this run) | **0** (no 429 observed in this wave) |
| RemoteProtocol / disconnect recovered (live) | **0** (new helper not deployed yet) |
| Remaining failures | **2 / 20** (`Server disconnected`) |
| Success percentage (N=20) | **90%** (18/20) |

---

## Before vs After (N=20)

| | Success | Fail | Success % |
|---|---:|---:|---:|
| **Before** (original, no retry) | 5 | 15 | 25% |
| **Before** (Auth 429 retry deployed) | 8 | 12 | 40% |
| **This live run** (deployed Auth retry; new helper not live) | **18** | **2** | **90%** |
| **Expected after Render deploy of this change** | Higher recovery of remaining disconnects | Fewer `Server disconnected` hard fails | Target: absorb Failure #2 |

Delta vs original baseline: **+13 successful signups**, **−13 failures** at N=20 in this run (environment + existing Auth retry; variance applies).

---

## Recommendation

1. **Review & deploy backend only** (`supabase_retry.py` + `auth_service.py` + `signup_logging.py` rate-limit delegate).  
2. Re-run concurrent 20 and confirm Render logs show `RETRY_*` on `PROFILE_*` / `AUTH_SIGN_UP` for disconnects and 429s.  
3. Keep classroom bursts staggered; this is reliability hardening, not a queue.

---

## Files touched

- `backend/core/supabase_retry.py` (**new**)
- `backend/services/auth_service.py`
- `backend/core/signup_logging.py` (rate-limit check delegates to shared helper; removed unused old delay constants)

No frontend changes. No schema / auth-flow / assessment / queue changes. No push. No deploy.
