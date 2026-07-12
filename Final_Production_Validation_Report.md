# Final Production Validation Report

**Generated:** 2026-07-12T17:42:58.455Z
**Environment:** https://mha-sigma.vercel.app → https://mha-4.onrender.com/api/v1

Validation only — no code changes, no commit, no deploy.

## 1. Results for every wave

| Wave | Total | Success | Fail | Success % | Fail % | Avg ms | Median | P95 | Fastest | Slowest |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Single | 1 | 1 | 0 | 100% | 0% | 9200 | 9200 | 9200 | 9200 | 9200 |
| 5 | 5 | 5 | 0 | 100% | 0% | 3911 | - | - | - | - |
| 10 | 10 | 10 | 0 | 100% | 0% | 3056 | 3234 | 3652 | 1725 | 3652 |
| 15 | 15 | 15 | 0 | 100% | 0% | 2817 | 2278 | 4153 | 1911 | 4153 |
| 20 | 20 | 12 | 8 | 60% | 40% | 15850 | 7663 | 31012 | 2066 | 31366 |

True success uses frontend `SIGNUP_UI_SUCCESS` (accounts for retries after an initial 429).

## 2. Comparison with previous baseline

| Wave | Before success | After success | Δ success | Before fail | After fail | Δ fail |
|---:|---:|---:|---:|---:|---:|---:|
| 10 | 8 | 10 | **+2** | 2 | 0 | -2 |
| 15 | 13 | 15 | **+2** | 2 | 0 | -2 |
| 20 | 8 | 12 | **+4** | 12 | 8 | **-4** |

### Headline (N=20)

- Before: **8 / 20** success
- After: **12 / 20** success
- Improvement: **+4 successful signups**, **4 fewer failures**

## 3. 429 failures before vs after

| | N=20 |
|---|---|
| Before (prior validation) | Dominant failure mode under load (rate limit + disconnect mix; 12 true failures) |
| After (this run) | **8** remaining failures — all `Request rate limit reached` (HTTP 429) |

N=10 and N=15: **0** rate-limit failures (100% success).

## 4. RemoteProtocol / disconnect failures before vs after

| | N=10 | N=15 | N=20 |
|---|---:|---:|---:|
| Before | present (Server disconnected) | present | present among remaining fails |
| After | **0** | **0** | **0** |

This run shows **no** `Server disconnected` / `ConnectionTerminated` / timeout hard failures.

## 5–7. Retry statistics

| Metric | Wave 10 | Wave 15 | Wave 20 | Total |
|---|---:|---:|---:|---:|
| Retries attempted | 0 | 0 | 9 | 9 |
| Retries recovered | 0 | 0 | 1 | 1 |
| Retries exhausted | 0 | 0 | 8 | 8 |

Average frontend retry delay (N=20 samples): **2269 ms**

Backend `RETRY_STARTED` / `RETRY_DELAY` / `RETRY_SUCCESS` / `RETRY_FAILED`: not queried via Render API from this runner. Use Request IDs in section below to confirm in Render.

## Failed users (N=20)

| Request ID | HTTP | Error | Retry attempts | Screenshot |
|---|---:|---|---|---|
| `df487548-c41a-4108-8b18-b32e952d5d8f` | 429 | Request rate limit reached | 1,2,3 | tests\screenshots\20260712T174212370_signup_fail_student_3.png |
| `47cd7c31-e13e-40e6-a876-c10c27f7d84c` | 429 | Request rate limit reached | 1,2,3 | tests\screenshots\20260712T174211529_signup_fail_student_10.png |
| `b14450ef-19d5-4267-854a-f400309360cb` | 429 | Request rate limit reached | 1,2,3 | tests\screenshots\20260712T174211455_signup_fail_student_11.png |
| `81f61fbb-c5f1-41e7-b033-f3f237db7e2b` | 429 | Request rate limit reached | 1,2,3 | tests\screenshots\20260712T174211657_signup_fail_student_13.png |
| `b145e66c-9631-402f-9353-0f41fd0740e7` | 429 | Request rate limit reached | 1,2,3 | tests\screenshots\20260712T174211705_signup_fail_student_15.png |
| `b536f7b5-861e-4ad6-897c-374f303cf003` | 429 | Request rate limit reached | 1,2,3 | tests\screenshots\20260712T174211516_signup_fail_student_17.png |
| `9e8d0e10-c5a2-4320-924e-c7a081ada1d8` | 429 | Request rate limit reached | 1,2,3 | tests\screenshots\20260712T174212048_signup_fail_student_18.png |
| `d17b9fc5-3aaf-4172-a55c-5ef330dc7b5f` | 429 | Request rate limit reached | 1,2,3 | tests\screenshots\20260712T174210429_signup_fail_student_20.png |

## 8. Final recommendation

### **B. Ready with known infrastructure limitations.**

Rationale:

- Single, 5, **10**, and **15** concurrent signups are **100%** in this run (improved vs prior 8/10 and 13/15).
- At **20** concurrent, success improved **8 → 12**, but **8** users still exhaust retries on Supabase Auth **429**.
- Infrastructure rate limits remain a classroom risk if everyone submits at the exact same moment.
- Operational guidance: keep simultaneous bursts ≤ **15**, or stagger larger groups.

---

No code modified. No push. No deploy.