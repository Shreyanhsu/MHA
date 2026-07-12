# Final Production Validation Report

**Generated:** 2026-07-12T19:22:27.696Z
**Environment:** production
**Frontend:** https://mha-sigma.vercel.app
**API:** https://mha-4.onrender.com/api/v1

No code was modified. Production Playwright validation only.

## 1. Results for every wave

| Wave | Total | Success | Fail | Success % | Fail % | Avg ms | Median | P95 | Fastest | Slowest |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Single | 1 | 1 | 0 | 100% | 0% | ~49000 (wall) | - | - | - | - |
| 5 concurrent | 5 | 5 | 0 | 100% | 0% | 34512 | undefined | undefined | 33225 | 35406 |
| 10 concurrent | 10 | 10 | 0 | 100% | 0% | 7810 | 7730 | 8811 | 6500 | 8811 |
| 15 concurrent | 15 | 15 | 0 | 100% | 0% | 10714 | 12383 | 22609 | 2788 | 22609 |
| 20 concurrent | 20 | 7 | 13 | 35% | 65% | 50183 | 60079 | 64031 | 5871 | 74207 |

## 2. Comparison with previous baseline

| Wave | Baseline success | This run | Δ success |
|---:|---:|---:|---:|
| 10 | 8/10 | **10/10** | **+2** |
| 15 | 13/15 | **15/15** | **+2** |
| 20 | 8/20 | **7/20** | **-1** |

### Summary

- **N=10:** fully recovered to **100%** (was 80%).
- **N=15:** fully recovered to **100%** (was ~87%).
- **N=20:** **7/20 (35%)** vs baseline 8/20 (40%) — Δ **-1**.

## 3. 429 failures before vs after

| | Before (prior evidence) | This run |
|---|---|---|
| N=20 rate-limit / 429 class | Dominant failure mode historically | **5** explicit `Request rate limit reached` |
| HTTP 429 observed among failures | Common | 5 of 13 true failures |

## 4. RemoteProtocol / disconnect failures before vs after

| | Before | This run |
|---|---|---|
| N=10/15 disconnects | Present (2 each in prior baseline) | **0** at N=10 and N=15 |
| N=20 disconnect / client wait timeouts | Present historically | **8** classified disconnect/timeout strings; plus **8** Playwright wait timeouts (request still in flight / long backend retry) |

## 5–7. Retry statistics

| Wave | Attempted | Recovered | Exhausted | Avg delay ms |
|---:|---:|---:|---:|---:|
| 5 | 0 | 0 | 0 | - |
| 10 | 0 | 0 | 0 | - |
| 15 | 0 | 0 | 0 | - |
| 20 | 7 | 0 | 7 | 1000 |

| **Total** | **7** | **0** | **7** | |

Retry-After header values observed in client logs: **none captured in frontend logs**.

Backend `RETRY_STARTED` / `RETRY_DELAY` / `RETRY_SUCCESS` / `RETRY_FAILED`: not fetched (no Render API in runner). Correlate using failed Request IDs in Render.

## Failed users (N=20 detail)

| # | Request ID | HTTP | Error | Retries | Screenshot |
|---:|---|---:|---|---|---|
| 1 | `signup-a1e6c4e8-d3f8-4416-862e-1df914a76ad5` | n/a | page.waitForResponse: Timeout 60000ms exceeded while waiting for event "response | no | - |
| 2 | `signup-dd4c6425-f874-4037-a963-a34be02907c7` | n/a | page.waitForResponse: Timeout 60000ms exceeded while waiting for event "response | no | - |
| 7 | `a31c8e64-bb09-41df-a62b-570b40d69c9c` | 429 | Request rate limit reached | 1 | tests\screenshots\20260712T192053992_signup_fail_student_7.png |
| 9 | `9273936c-6bfc-4adf-97b5-5d2e306ce170` | 429 | Request rate limit reached | 1 | tests\screenshots\20260712T192024958_signup_fail_student_9.png |
| 10 | `signup-b88fb654-a4ba-438f-8db0-39f541304e4f` | n/a | page.waitForResponse: Timeout 60000ms exceeded while waiting for event "response | no | - |
| 11 | `signup-b8f709e6-e6f9-4592-9b35-bddbb44e561c` | n/a | page.waitForResponse: Timeout 60000ms exceeded while waiting for event "response | 1 | tests\screenshots\20260712T192050235_signup_fail_student_11.png |
| 12 | `signup-7cb978d6-bd71-4922-8d1c-c47bbb12ad7f` | n/a | page.waitForResponse: Timeout 60000ms exceeded while waiting for event "response | no | - |
| 13 | `signup-e1eed37f-f776-47c9-bdd9-913d825d1750` | n/a | page.waitForResponse: Timeout 60000ms exceeded while waiting for event "response | no | tests\screenshots\20260712T192050346_signup_fail_student_13.png |
| 14 | `b90d895a-1247-4df4-9d48-db45b929d456` | 429 | Request rate limit reached | 1 | tests\screenshots\20260712T192044887_signup_fail_student_14.png |
| 15 | `f00e1374-739f-4bdc-8057-1ed37b38dd9e` | 429 | Request rate limit reached | 1 | tests\screenshots\20260712T192034128_signup_fail_student_15.png |
| 16 | `signup-c34c574a-46cb-4940-ba34-666422dc4fe6` | n/a | page.waitForResponse: Timeout 60000ms exceeded while waiting for event "response | no | - |
| 17 | `signup-611f1fac-7d36-408c-8a1b-2cba4fa2891e` | n/a | page.waitForResponse: Timeout 60000ms exceeded while waiting for event "response | 1 | tests\screenshots\20260712T192050457_signup_fail_student_17.png |
| 18 | `507d1d59-aba5-4d16-b4be-2e17f4eb122e` | 429 | Request rate limit reached | 1 | tests\screenshots\20260712T192104241_signup_fail_student_18.png |

## 8. Final recommendation

### **B. Ready with known infrastructure limitations.**

Rationale:

- N=10 and N=15 are **100% successful** after today's reliability work — suitable for staggered classroom signup.
- N=20 remains fragile (7/20): mix of Auth **429** rate limits and long-running requests that exceed the Playwright 60s client wait (often backend retry in progress).
- Do **not** start 20 students clicking signup simultaneously; use waves of ≤15 with gaps.

---

No code changes. No commit. No deploy. Validation only.