# Retry Validation Report

**Generated:** 2026-07-12  
**Scope:** Supabase Auth rate-limit resilience (retry + HTTP 429)  
**Deploy / commit:** **Not performed** (awaiting review)

---

## Implementation summary (local, not yet live)

| Layer | Change |
|---|---|
| `backend/services/auth_service.py` | Retry `anon.auth.sign_up` only on rate-limit (429 / `over_request_rate_limit` / “Request rate limit reached”); delays **1s → 2s → 4s**; max **3** attempts; logs `SIGNUP_RETRY` / `SIGNUP_RETRY_SUCCESS` / `SIGNUP_RETRY_FAILED` |
| `backend/routers/auth.py` | Map rate-limit exceptions to **HTTP 429**; other errors keep best-effort status (default 400) |
| `backend/core/signup_logging.py` | Rate-limit detectors + status helper |
| `frontend/src/services/auth.service.ts` | Client retry on HTTP 429 with same 1/2/4s backoff; retry logs |
| `frontend/src/pages/auth/Signup.tsx` | Rate-limit loading copy + final busy message; duplicate-click + spinner preserved |

**Not retried:** invalid email, duplicate email, validation, password errors.

---

## Important: production still running previous build

Playwright hit **live** `mha-sigma.vercel.app` / `mha-4.onrender.com`.  
Retry + 429 mapping are **local only** until you deploy backend + frontend.

Therefore:

- **Retries attempted (live):** not observable / **0 from new code path**
- **Retries succeeded (live):** **n/a** (feature not deployed)
- Remaining failures below reflect **current production** behaviour

Local validation that *did* pass: TypeScript build + Python `py_compile`.

---

## Test results (against live production)

### 1. Single signup

| Metric | Value |
|---|---|
| Result | **PASS** |
| Duration | ~10.6s |

### 2. Concurrent 5

| Metric | Value |
|---|---|
| Success | **5 / 5** |
| Failed | **0** |
| Average duration | **5464 ms** |

### 3. Concurrent 20

| Metric | Value |
|---|---|
| Success | **18 / 20** |
| Failed | **2** |
| Failure rate | **10%** |
| Average duration | **4288 ms** |
| Retries attempted (new code) | **n/a — not deployed** |
| Retries succeeded (new code) | **n/a — not deployed** |

#### Remaining failures (N=20)

| Request ID | HTTP | Detail |
|---|---:|---|
| `1fa91303-a07d-43a3-bbd5-b15063e0c1bb` | 400 | `Server disconnected` |
| `1cb4fabc-491f-41af-9445-1210dce08833` | 400 | `Server disconnected` |

Notes:

- Live API still returns **400** (not 429) — confirms new status mapping is not live yet.
- These two failures are connection drops, not the classic `Request rate limit reached` string (that message dominated earlier capacity runs).
- After deploy, rate-limit cases should return **429**, trigger backend + frontend retries, and show the new UI copy.

---

## Aggregate

| Suite | Success | Fail | Avg duration | Retries attempted | Retries succeeded |
|---|---:|---:|---:|---:|---:|
| Single | 1 | 0 | ~10.6s | n/a (not deployed) | n/a |
| Concurrent 5 | 5 | 0 | 5464 ms | n/a | n/a |
| Concurrent 20 | 18 | 2 | 4288 ms | n/a | n/a |

**Remaining failures after this run:** 2 (both `Server disconnected` on production without retry code).

---

## Expected behaviour after deploy

1. Backend absorbs transient Auth rate limits with up to 3 attempts (1s / 2s / 4s).
2. Exhausted rate limits return **HTTP 429** (not 400).
3. Frontend retries 429 up to 3 times, showing:
   - *Many students are registering right now. Trying again… Attempt X of 3.*
4. If still failing: *The server is temporarily busy due to high signup traffic. Please wait about 20 seconds and try again.*
5. Re-run concurrent 20 after deploy to measure **retries attempted / succeeded** from `[MHA_SIGNUP]` + Render `SIGNUP_RETRY*` logs.

---

## Recommendation

1. Review this diff.  
2. Deploy **backend (Render)** then **frontend (Vercel)**.  
3. Re-run single → concurrent5 → concurrent20 and refresh this report with live retry counters.  
4. Keep classroom bursts ≤ 15 until post-deploy concurrent-20 is re-validated.

---

No commit. No deploy. Awaiting review.
