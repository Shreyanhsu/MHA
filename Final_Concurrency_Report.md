# Final Concurrency Report

**Generated:** 2026-07-12T16:04:59.433Z
**Environment:** production
**Frontend:** https://mha-sigma.vercel.app
**API:** https://mha-4.onrender.com/api/v1

## Executive summary

Concurrent signup fails at **N=20** with **75%** failure rate. Primary root cause (from API exception text): **Supabase Auth rate limiting** (`Request rate limit reached`). Maximum fully successful concurrency: **15**.

## 1. Results for every wave

| Concurrency | Success | Failed | Avg ms | Median | P95 | Fastest | Slowest | Stop |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| 10 | 10 | 0 | 2814 | 2819 | 2831 | 2789 | 2831 | none |
| 15 | 15 | 0 | 3171 | 2337 | 4762 | 1535 | 4762 | none |
| 20 | 5 | 15 | 4403 | 3387 | 6978 | 2707 | 8197 | UNABLE_TO_CREATE_ACCOUNT |

Waves **25** and **30** were not run (Stopped after concurrency 20 wave completed with hard failures).

## 2. Maximum successful concurrency

**15**

## 3. First failing concurrency

**20**

## 4. Failure percentage (first failing wave)

**75%** (15 / 20)

## 5. Every failed Request ID

- `fb6f84c4-8bea-4e62-a77e-753c844d14c2`
- `b16c32e9-9fdf-43b9-8857-7e37daf76843`
- `7ccaf4ff-f9c5-49f1-98d1-2e4f4f783912`
- `797138f4-0c22-45fc-aa7b-82458e74e545`
- `a6afbdc7-3d21-49d1-b3cf-f997d710e14b`
- `ca80d784-378a-4589-9092-ad3c4d1d4f4a`
- `04a85737-5c67-401f-8838-e85c9aa05834`
- `7e17f6cf-9652-4b71-b0ca-e94c2cc0b5c0`
- `6bceac85-3f3c-4900-871f-113ef47ff4ee`
- `e65f5331-b3c2-4633-b6ce-ada241736960`
- `998a2b46-42ef-45d7-a5fd-c19a34996977`
- `47f754da-cb38-4e81-aa5d-bd9823090f94`
- `26454dda-8610-4c5a-a361-8df742261c32`
- `05417244-9ac6-4ea8-9f48-6755c0638c9b`
- `aea7547a-b88c-4189-82d7-3f79eaf47889`

## 6–7. Backend exceptions / Supabase messages

| Request ID | HTTP | Classification | Backend / Supabase message | Duration ms | Screenshot |
|---|---:|---|---|---:|---|
| `fb6f84c4-8bea-4e62-a77e-753c844d14c2` | 400 | NETWORK | Server disconnected | 3430 | tests\screenshots\20260712T160142061_signup_fail_student_1.png |
| `b16c32e9-9fdf-43b9-8857-7e37daf76843` | 400 | RATE_LIMIT | Request rate limit reached | 6700 | tests\screenshots\20260712T160145335_signup_fail_student_2.png |
| `7ccaf4ff-f9c5-49f1-98d1-2e4f4f783912` | 400 | RATE_LIMIT | Request rate limit reached | 3423 | tests\screenshots\20260712T160142064_signup_fail_student_3.png |
| `797138f4-0c22-45fc-aa7b-82458e74e545` | 400 | RATE_LIMIT | Request rate limit reached | 5447 | tests\screenshots\20260712T160144126_signup_fail_student_4.png |
| `a6afbdc7-3d21-49d1-b3cf-f997d710e14b` | 400 | RATE_LIMIT | Request rate limit reached | 6978 | tests\screenshots\20260712T160145665_signup_fail_student_5.png |
| `ca80d784-378a-4589-9092-ad3c4d1d4f4a` | 400 | RATE_LIMIT | Request rate limit reached | 8197 | tests\screenshots\20260712T160146893_signup_fail_student_6.png |
| `04a85737-5c67-401f-8838-e85c9aa05834` | 400 | RATE_LIMIT | Request rate limit reached | 6573 | tests\screenshots\20260712T160145272_signup_fail_student_7.png |
| `7e17f6cf-9652-4b71-b0ca-e94c2cc0b5c0` | 400 | RATE_LIMIT | Request rate limit reached | 3024 | tests\screenshots\20260712T160141728_signup_fail_student_8.png |
| `6bceac85-3f3c-4900-871f-113ef47ff4ee` | 400 | RATE_LIMIT | Request rate limit reached | 3351 | tests\screenshots\20260712T160142058_signup_fail_student_10.png |
| `e65f5331-b3c2-4633-b6ce-ada241736960` | 400 | RATE_LIMIT | Request rate limit reached | 4268 | tests\screenshots\20260712T160142978_signup_fail_student_11.png |
| `998a2b46-42ef-45d7-a5fd-c19a34996977` | 400 | NETWORK | Server disconnected | 3342 | tests\screenshots\20260712T160142055_signup_fail_student_12.png |
| `47f754da-cb38-4e81-aa5d-bd9823090f94` | 400 | RATE_LIMIT | Request rate limit reached | 6792 | tests\screenshots\20260712T160145509_signup_fail_student_13.png |
| `26454dda-8610-4c5a-a361-8df742261c32` | 400 | RATE_LIMIT | Request rate limit reached | 3090 | tests\screenshots\20260712T160141811_signup_fail_student_15.png |
| `05417244-9ac6-4ea8-9f48-6755c0638c9b` | 400 | RATE_LIMIT | Request rate limit reached | 3009 | tests\screenshots\20260712T160141732_signup_fail_student_16.png |
| `aea7547a-b88c-4189-82d7-3f79eaf47889` | 400 | RATE_LIMIT | Request rate limit reached | 6465 | tests\screenshots\20260712T160145192_signup_fail_student_19.png |

### Message counts

- **2×** `Server disconnected`
- **13×** `Request rate limit reached`

### Classification counts

- **NETWORK:** 2
- **RATE_LIMIT:** 13

### Backend stage correlation

Render logs were **not** accessible from this runner (no Render API key/CLI). Correlation used the production API error body (`detail`), which is the backend exception string raised from `AuthService.signup` → `HTTPException(400, detail=str(e))`.

For rate-limit failures, inferred stage path:

1. Validation — passed (request reached auth signup)
2. **Supabase Auth — FAIL** (`Request rate limit reached`)
3. Profile lookup / insert — **not reached**
4. Final exception — returned to client as HTTP 400

Search Render `mha.signup` logs by the Request IDs above for `SUPABASE_AUTH_FAIL`, `worker_id`, and full `supabase_error` objects.

## 8. Failure origin

| Layer | Verdict |
|---|---|
| Frontend | Not origin — single POST; UI shows generic message only |
| Backend | Pass-through — alive, returns Supabase exception text |
| **Supabase** | **Origin — Auth rate limit (+ 2× connection drop)** |
| Render | Not primary — no mass 5xx/timeout; service responding |
| Database | Not indicated — no profile-stage failure evidence |
| Client network | Not indicated — 4g; POST completed with JSON 400 |

## 9. Recommended fix

- Keep classroom simultaneous signup bursts at or below 15 concurrent users (validated 100% success).
- Stagger signups (rows of 10–15 with short gaps) for larger classes.
- Raise / review Supabase Auth rate limits on the project plan; check Auth rate-limit metrics for the test window.
- Optional follow-up ticket (not this investigation): retry/backoff for RATE_LIMIT, queue-based signup, or admin bulk provisioning.
- Operators: search Render logs for the failed Request IDs to confirm SUPABASE_AUTH_FAIL + supabase_error payloads.

## Evidence artifacts

- `Capacity_Threshold_Report.md`
- `Capacity_Threshold_Report.json`
- Screenshots: `tests/screenshots`
- Playwright retain-on-failure: `tests/artifacts/signup-signup.adaptive-Sig-625f1-ncy-until-first-degradation-chromium`

---

No application code was modified. No deploy. No commit. Analysis only.