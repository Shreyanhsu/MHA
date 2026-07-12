# Retry Comparison Report

**Generated:** 2026-07-12T16:43:36.875Z
**Environment:** production (https://mha-sigma.vercel.app → https://mha-4.onrender.com/api/v1)

> True outcomes use frontend `SIGNUP_UI_SUCCESS`. Playwright sometimes records the first HTTP 429 before retries finish; those are called out explicitly.

## 1. Results of every wave

| Concurrency | True success | True fail | Playwright success | Avg ms | Median | P95 | Fastest | Slowest |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 10 | 8/10 | 2 | 8/10 | 7710 | 7707 | 7796 | 7485 | 7796 |
| 15 | 13/15 | 2 | 13/15 | 4070 | 4319 | 5659 | 2598 | 5659 |
| 20 | 8/20 | 12 | 6/20 | 12744 | 3724 | 32343 | 2178 | 32384 |

## 2. Comparison against previous baseline

### Before Retry (baseline)

| Wave | Success | Fail |
|---:|---:|---:|
| 10 | 10 | 0 |
| 15 | 15 | 0 |
| 20 | 5 | 15 |

### After Retry (this run — true UI success)

| Wave | Success | Fail | Δ success | Δ fail |
|---:|---:|---:|---:|---:|
| 10 | 8 | 2 | -2 | 2 |
| 15 | 13 | 2 | -2 | 2 |
| 20 | 8 | 12 | **+3** | **-3** |

### Headline (N=20)

Before Retry: **20 users → 5 success / 15 fail**

After Retry: **20 users → 8 success / 12 fail**

Improvement: **+3 successful signups**, **3 fewer failures**

Playwright raw score was 6/20; **2** additional users actually reached UI success after retry (first response was 429).

## 3. Retry statistics

| Metric | Wave 10 | Wave 15 | Wave 20 | Total |
|---|---:|---:|---:|---:|
| Retries attempted (users) | 0 | 0 | 8 | 8 |
| Retries succeeded (recovered) | 0 | 0 | 2 | 2 |
| Retries exhausted / unrecovered | 0 | 0 | 6 | 6 |
| Avg retry delay (ms) | - | - | 2000 | |

Frontend evidence: `SIGNUP_RETRY` delays observed at 1000 / 2000 / 4000 ms. HTTP **429** returned for rate-limit cases (deploy confirmed).

Backend `SIGNUP_RETRY*` lines: not fetched here (no Render API). Correlate using Request IDs below in Render logs.

## 4. Remaining failures (true failures)

### Wave 10 (2)
- `5b824dfd-1bfa-4551-8e5c-e71d6232ca3c` HTTP 400 — Server disconnected
- `87749f32-def7-48e4-8155-55b81580beea` HTTP 400 — Server disconnected

### Wave 15 (2)
- `3a1f07fe-f622-4dae-a0eb-32ebdd780745` HTTP 400 — Server disconnected
- `0429c3cf-291a-446e-a854-2359c5460f37` HTTP 400 — Server disconnected

### Wave 20 (12)
- `60bafee5-0c54-4485-abaa-b4fd4396b302` HTTP 429 — Request rate limit reached | retry=true | screenshot=tests\screenshots\20260712T163744254_signup_fail_student_4.png
- `8c0c67b8-0efe-4a8e-a6c0-3ec16e68269c` HTTP 429 — Request rate limit reached | retry=true | screenshot=tests\screenshots\20260712T163743171_signup_fail_student_5.png
- `5663735b-bb57-4c4d-94e0-be8bd232c3ab` HTTP 400 — Server disconnected | retry=false | screenshot=tests\screenshots\20260712T163715639_signup_fail_student_6.png
- `75d447b2-f5ab-424b-ab3e-eda55955d008` HTTP 400 — <ConnectionTerminated error_code:9, last_stream_id:29, additional_data:None> | retry=false | screenshot=tests\screenshots\20260712T163715239_signup_fail_student_8.png
- `22a5fb91-3ffa-4fec-89b9-a51140385350` HTTP 400 — <ConnectionTerminated error_code:9, last_stream_id:29, additional_data:None> | retry=false | screenshot=tests\screenshots\20260712T163715162_signup_fail_student_9.png
- `e5127994-a19a-476c-852c-7bca8a8ce698` HTTP 429 — Request rate limit reached | retry=true | screenshot=tests\screenshots\20260712T163725472_signup_fail_student_12.png
- `ed27eb6f-0570-4d80-bfb0-d109336ff7df` HTTP 429 — Request rate limit reached | retry=true | screenshot=tests\screenshots\20260712T163743735_signup_fail_student_13.png
- `fd1bd206-b415-4a68-8df9-a1f1ac9e2d3f` HTTP 400 — Server disconnected | retry=false | screenshot=tests\screenshots\20260712T163715652_signup_fail_student_15.png
- `dcdfc64c-0428-410a-949a-5b0c7e21f473` HTTP 400 — <ConnectionTerminated error_code:9, last_stream_id:29, additional_data:None> | retry=false | screenshot=tests\screenshots\20260712T163715150_signup_fail_student_16.png
- `cb89e3b9-a174-470f-9a7f-cbaacd27f671` HTTP 429 — Request rate limit reached | retry=true | screenshot=tests\screenshots\20260712T163725575_signup_fail_student_17.png
- `5fb5db59-51d3-4c6e-84bd-a4e164b80807` HTTP 429 — Request rate limit reached | retry=true | screenshot=tests\screenshots\20260712T163744257_signup_fail_student_18.png
- `6ae0bc3a-e9eb-40b0-960f-3f28dd363925` HTTP 400 — <ConnectionTerminated error_code:9, last_stream_id:29, additional_data:None> | retry=false | screenshot=tests\screenshots\20260712T163715237_signup_fail_student_19.png

## 5. Root cause of remaining failures

| Cause | Evidence | Waves |
|---|---|---|
| **Supabase Auth rate limit** | HTTP 429 + `Request rate limit reached` after client retries | 20 (6 unrecovered after retry) |
| **Upstream disconnect** | HTTP 400 `Server disconnected` (not retried — not classified as 429) | 10, 15, 20 |
| **HTTP/2 connection terminated** | `ConnectionTerminated error_code:9` | 20 |

Retries only fire on 429 / rate-limit messages. Disconnect / ConnectionTerminated failures bypass the retry path.

## 6. Recommendation

### **B. Retry improved the issue but signup queue is recommended.**

At N=20 true success rose 5→8 (+3) with 2 users recovered by frontend retry after HTTP 429. 12/20 still fail (rate limit after retries, Server disconnected, ConnectionTerminated). N=10/15 also showed non-rate-limit disconnect failures. Retry helps but does not make classroom-scale bursts reliable.

Operational guidance until a queue exists:

- Keep simultaneous classroom signups ≤ **10–12** with stagger gaps.
- Expect retries to absorb some 429s at ~20, not all.
- Treat disconnect errors as separate infrastructure pressure.

---

No application code modified. No deploy. No commit. Evidence only.