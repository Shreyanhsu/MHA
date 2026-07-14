# Adaptive Queue v2 Validation Report

- **Generated:** 2026-07-12T21:16:20.529Z
- **Run ID:** `20260712T211122Z`
- **Environment:** production
- **Frontend:** https://mha-sigma.vercel.app
- **API:** https://mha-4.onrender.com/api/v1
- **Track:** API-direct concurrent POST
- **Waves:** 1, 5, 10, 15, 20, 30 (all completed; never aborted early)

No code was modified. No commit. No deploy. Production validation only.

Server-side `QUEUE_ESTIMATED_WAIT`, `QUEUE_TIMEOUT_UPDATED`, `QUEUE_MOVING_AVERAGE`, `QUEUE_DELAY_*` must be confirmed in Render using Request IDs below. Client metrics below are inferred from durations where noted.

## 1. Results of every wave

| Wave | Total | Success | Fail | Success % | Fail % | Avg ms | Median | P95 | Fastest | Slowest |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | 1 | 1 | 0 | 100% | 0% | 2571 | 2571 | 2571 | 2571 | 2571 |
| 5 | 5 | 5 | 0 | 100% | 0% | 2061.6 | 2139 | 3291 | 729 | 3291 |
| 10 | 10 | 10 | 0 | 100% | 0% | 3522.7 | 3527 | 6354 | 702 | 6354 |
| 15 | 15 | 15 | 0 | 100% | 0% | 4975.93 | 4941 | 9375 | 705 | 9375 |
| 20 | 20 | 8 | 12 | 40% | 60% | 42328.4 | 45649 | 75893 | 796 | 75904 |
| 30 | 30 | 20 | 10 | 66.7% | 33.3% | 95180.73 | 105781 | 163128 | 6689 | 170066 |

### Queue metrics (client-inferred)

| Wave | Avg wait | Max wait | Avg q size | Max q size | Process floor | Inferred avg delay | Inferred max delay | Est. |error| avg (s) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | 0 | 0 | 1 | 1 | 2571 | null | null | 2.82 |
| 5 | 1332.6 | 2562 | 3 | 5 | 729 | 640.5 | 708 | 3.02 |
| 10 | 2820.7 | 5652 | 5.5 | 10 | 702 | 628 | 763 | 4.49 |
| 15 | 4270.93 | 8670 | 8 | 15 | 705 | 619.29 | 968 | 6.72 |
| 20 | 41532.4 | 75108 | 10.5 | 20 | 796 | 3115.33 | 7960 | 10.5 |
| 30 | 88491.73 | 163377 | 15.5 | 30 | 6689 | 4613.75 | 6938 | 103.9 |

## 2. Timeline (N=20 success)

```
Initial              5/20
  ↓
Retry                8/20
  ↓
Reliability         12/20
  ↓
Basic Queue         11/20   (429=8)
  ↓
Adaptive Queue      12/20   (429=4, 503=4, Remote=0)
  ↓
Adaptive Queue v2    8/20   (429=4, 503=8, Remote=0)
```

- Δ vs Adaptive v1: **-4** successes
- Δ vs Basic Queue: **-3** successes

## 3. 429 comparison (N=20)

| Stage | 429 count |
|---|---:|
| Basic Queue | 8 |
| Adaptive Queue v1 | 4 |
| **Adaptive Queue v2** | **4** |
| Δ vs v1 | **0** |

## 4. 503 comparison

| Stage / Wave | 503 count |
|---|---:|
| Adaptive v1 N=20 | 4 |
| Adaptive v2 N=1 | 0 |
| Adaptive v2 N=5 | 0 |
| Adaptive v2 N=10 | 0 |
| Adaptive v2 N=15 | 0 |
| Adaptive v2 N=20 | 8 |
| Adaptive v2 N=30 | 9 |

## 5. RemoteProtocol comparison

| Stage | RemoteProtocol |
|---|---:|
| Adaptive v1 N=20 | 0 |
| **Adaptive v2 N=20** | **0** |
| Adaptive v2 N=30 | 0 |

## 6. Average queue wait

- **Overall average queue wait (inferred):** 44251.04 ms
- **Maximum queue length:** 30
- N=1: avg **0 ms**, max **0 ms**
- N=5: avg **1332.6 ms**, max **2562 ms**
- N=10: avg **2820.7 ms**, max **5652 ms**
- N=15: avg **4270.93 ms**, max **8670 ms**
- N=20: avg **41532.4 ms**, max **75108 ms**
- N=30: avg **88491.73 ms**, max **163377 ms**

## 7. Estimated wait accuracy

Per-request `QUEUE_ESTIMATED_WAIT` / timeout values are server-side. Client proxy uses rank × (process floor + gap):

| Wave | Avg |est−actual| (s, client proxy) |
|---|---:|
| 1 | 2.82 |
| 5 | 3.02 |
| 10 | 4.49 |
| 15 | 6.72 |
| 20 | 10.5 |
| 30 | 103.9 |

Confirm exact accuracy in Render against `QUEUE_ESTIMATED_WAIT` vs `QUEUE_WAIT_MS`.

## 8. Moving average statistics

| Wave | Process floor (proxy for warm avg) |
|---|---:|
| 1 | 2571 |
| 5 | 729 |
| 10 | 702 |
| 15 | 705 |
| 20 | 796 |
| 30 | 6689 |

Confirm `QUEUE_MOVING_AVERAGE` sample_count and moving_average_processing in Render.

## 9. Adaptive delay behaviour

| Wave | Inferred min delay | Inferred avg delay | Inferred max delay |
|---|---:|---:|---:|
| 1 | null | null | null |
| 5 | 573 | 640.5 | 708 |
| 10 | 578 | 628 | 763 |
| 15 | 555 | 619.29 | 968 |
| 20 | 566 | 3115.33 | 7960 |
| 30 | 3366 | 4613.75 | 6938 |

Verify `QUEUE_DELAY_INCREASE` / `QUEUE_DELAY_DECREASE` / `QUEUE_DELAY_REASON` / `CURRENT_QUEUE_DELAY` in Render for this run.

## Failures

| Wave | # | Request ID | HTTP | Class | 429 | 503 | Remote | Detail |
|---:|---:|---|---:|---|---|---|---|---|
| 20 | 4 | `88f3f35b-b32d-4739-91da-ccdca91662fd` | 429 | RATE_LIMIT_429 | true | false | false | Request rate limit reached |
| 20 | 6 | `ea1b961b-8fb5-42bd-bc50-41ca44f74559` | 503 | QUEUE_TIMEOUT_503 | false | true | false | Server temporarily busy. Please try again. |
| 20 | 7 | `f9d33cce-af61-4132-8ade-f6c0d9176277` | 429 | RATE_LIMIT_429 | true | false | false | Request rate limit reached |
| 20 | 8 | `cb3f6f05-5979-4854-92a1-57c266af9b93` | 503 | QUEUE_TIMEOUT_503 | false | true | false | Server temporarily busy. Please try again. |
| 20 | 12 | `11505c8f-965c-47bd-b9e1-5e45ebd1a1fb` | 429 | RATE_LIMIT_429 | true | false | false | Request rate limit reached |
| 20 | 14 | `4e8546ef-5379-4a36-9335-4b4cd6dbefb7` | 429 | RATE_LIMIT_429 | true | false | false | Request rate limit reached |
| 20 | 15 | `9f28ec61-7c0a-42b1-886a-2a232351c923` | 503 | QUEUE_TIMEOUT_503 | false | true | false | Server temporarily busy. Please try again. |
| 20 | 16 | `c909567c-3250-4955-a0fd-1cd05a483123` | 503 | QUEUE_TIMEOUT_503 | false | true | false | Server temporarily busy. Please try again. |
| 20 | 17 | `95684af6-ee0e-4255-95c9-72385eb884ae` | 503 | QUEUE_TIMEOUT_503 | false | true | false | Server temporarily busy. Please try again. |
| 20 | 18 | `e51904ea-a561-4e55-b8a3-9b9b00c4ed4f` | 503 | QUEUE_TIMEOUT_503 | false | true | false | Server temporarily busy. Please try again. |
| 20 | 19 | `3ccdeaf3-6dc3-4a1e-bada-4505bc555701` | 503 | QUEUE_TIMEOUT_503 | false | true | false | Server temporarily busy. Please try again. |
| 20 | 20 | `667ac5a1-fa1f-40fc-a9fc-e5948c688aed` | 503 | QUEUE_TIMEOUT_503 | false | true | false | Server temporarily busy. Please try again. |
| 30 | 1 | `36ebd72f-9369-4c79-8c66-c8db2ed4adc0` | 503 | QUEUE_TIMEOUT_503 | false | true | false | Server temporarily busy. Please try again. |
| 30 | 2 | `3d199501-f22a-4859-827a-55e73c1d1093` | 503 | QUEUE_TIMEOUT_503 | false | true | false | Server temporarily busy. Please try again. |
| 30 | 6 | `ceb64f44-1701-42cd-a1d9-8bccfe19f5bb` | 503 | QUEUE_TIMEOUT_503 | false | true | false | Server temporarily busy. Please try again. |
| 30 | 12 | `b7e88b78-28c9-4f9d-bfa7-6367ad0f6d99` | 503 | QUEUE_TIMEOUT_503 | false | true | false | Server temporarily busy. Please try again. |
| 30 | 13 | `c8b1963e-d14c-4b80-97cd-0e6e846cae3d` | 503 | QUEUE_TIMEOUT_503 | false | true | false | Server temporarily busy. Please try again. |
| 30 | 21 | `6cbe4411-5c0d-4277-87c7-f08c88ce2e53` | 429 | RATE_LIMIT_429 | true | false | false | Request rate limit reached |
| 30 | 22 | `e27f67a5-5e62-4827-9dcf-173d29f773a8` | 503 | QUEUE_TIMEOUT_503 | false | true | false | Server temporarily busy. Please try again. |
| 30 | 24 | `1c379071-d5c7-42d0-9743-c8207b556015` | 503 | QUEUE_TIMEOUT_503 | false | true | false | Server temporarily busy. Please try again. |
| 30 | 25 | `fa995b3e-08ce-422e-8286-7b7c85690c3a` | 503 | QUEUE_TIMEOUT_503 | false | true | false | Server temporarily busy. Please try again. |
| 30 | 28 | `8c70b618-172f-4ac8-b213-a95d3557e6e7` | 503 | QUEUE_TIMEOUT_503 | false | true | false | Server temporarily busy. Please try again. |

## Backend correlation Request IDs

Search Render for: `QUEUE_ESTIMATED_WAIT`, `QUEUE_TIMEOUT_UPDATED`, `QUEUE_MOVING_AVERAGE`, `QUEUE_DELAY_REASON`, `QUEUE_DELAY_INCREASE`, `QUEUE_DELAY_DECREASE`, `RETRY_*`, final exception.

### N=1

- `5f9221d0-fed8-4c29-a6cf-8edbd4532757` → HTTP 201 PASS

### N=5

- `310762a3-0865-435d-8bc1-784ac40ea73d` → HTTP 201 PASS
- `f2ee53c6-8e70-44e9-b83a-be1ee52128bc` → HTTP 201 PASS
- `24ec63b4-06fa-4879-b03b-6666875da9d9` → HTTP 201 PASS
- `dab1693c-2210-4400-ac60-5c96284ff294` → HTTP 201 PASS
- `b5f65bab-cf64-46cc-ae60-8b59ba2d596d` → HTTP 201 PASS

### N=10

- `0812acc6-f839-4138-a359-05ff92eb46a4` → HTTP 201 PASS
- `573f06e8-ce48-41bd-95d1-1dd260fbfc2a` → HTTP 201 PASS
- `e244b67b-3850-4930-8c65-b4c9682edd10` → HTTP 201 PASS
- `d4411cf9-bb34-48a6-909d-2c149c077324` → HTTP 201 PASS
- `49dbd05f-1765-414c-9feb-f5e129e58d7a` → HTTP 201 PASS
- `2958752a-5e98-4b16-8a1f-c40c40c68040` → HTTP 201 PASS
- `4b98a36a-024c-4a55-b7b5-6e1c72811cfb` → HTTP 201 PASS
- `e87fd840-f913-4a17-b525-2485a83c22e8` → HTTP 201 PASS
- `e38da6dc-b2a4-4dcd-a2e6-33ac41dc19b8` → HTTP 201 PASS
- `4f161aa1-6a00-4a34-849a-f0ce492285c7` → HTTP 201 PASS

### N=15

- `07235b8c-cb7e-4bc0-913d-e652279e642d` → HTTP 201 PASS
- `338092f7-05f3-4658-9113-4fd24da2ef79` → HTTP 201 PASS
- `ca7a076e-4f0c-43bf-bf99-39fa70c7efa4` → HTTP 201 PASS
- `7c745b5d-d2b0-443b-b401-4ed9fdc05cdc` → HTTP 201 PASS
- `ff9b8bc6-6ed0-4fba-884d-7053411ff165` → HTTP 201 PASS
- `1d95f3c4-69f2-46b6-b885-78f8de9837b9` → HTTP 201 PASS
- `06c87dd6-a1a8-4f9f-8d02-aacd5932c988` → HTTP 201 PASS
- `10db3772-b306-40ae-b842-4a2ecb7f2711` → HTTP 201 PASS
- `28c30872-3bfd-4431-9c55-f8e1701d4033` → HTTP 201 PASS
- `8d453988-6f7f-40fb-b357-85341fa63504` → HTTP 201 PASS
- `250e1d1c-3d87-40ed-aa8a-e2e6c61c7613` → HTTP 201 PASS
- `8012d97f-17db-4db4-a777-65cb223d5854` → HTTP 201 PASS
- `8f9f58b5-5fc0-4fe2-8ec9-e3e438b6ad1d` → HTTP 201 PASS
- `da1206e6-c717-45c7-a97f-73d430c2c5a2` → HTTP 201 PASS
- `fc017814-a52b-4061-af36-304e17afecca` → HTTP 201 PASS

### N=20

- `8bc99f7c-63d9-4627-b95e-b1a243ac8538` → HTTP 201 PASS
- `f1f88101-67bf-476a-934f-581affdf21ce` → HTTP 201 PASS
- `28f9a8b1-af29-4bed-aea1-08f6c7fe6f8b` → HTTP 201 PASS
- `88f3f35b-b32d-4739-91da-ccdca91662fd` → HTTP 429 FAIL RATE_LIMIT_429
- `2a56c5bf-823f-444b-9aff-5d3b5dd4dbc5` → HTTP 201 PASS
- `ea1b961b-8fb5-42bd-bc50-41ca44f74559` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `f9d33cce-af61-4132-8ade-f6c0d9176277` → HTTP 429 FAIL RATE_LIMIT_429
- `cb3f6f05-5979-4854-92a1-57c266af9b93` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `ab09c7d6-780a-447b-ae08-aa6ccdc0cb13` → HTTP 201 PASS
- `aee401ab-ff8d-44f1-8deb-09366d12be12` → HTTP 201 PASS
- `e14ceb3d-ee83-4dd5-add9-80215a161df8` → HTTP 201 PASS
- `11505c8f-965c-47bd-b9e1-5e45ebd1a1fb` → HTTP 429 FAIL RATE_LIMIT_429
- `afd40881-926a-4b48-adc7-d86aacf18693` → HTTP 201 PASS
- `4e8546ef-5379-4a36-9335-4b4cd6dbefb7` → HTTP 429 FAIL RATE_LIMIT_429
- `9f28ec61-7c0a-42b1-886a-2a232351c923` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `c909567c-3250-4955-a0fd-1cd05a483123` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `95684af6-ee0e-4255-95c9-72385eb884ae` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `e51904ea-a561-4e55-b8a3-9b9b00c4ed4f` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `3ccdeaf3-6dc3-4a1e-bada-4505bc555701` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `667ac5a1-fa1f-40fc-a9fc-e5948c688aed` → HTTP 503 FAIL QUEUE_TIMEOUT_503

### N=30

- `36ebd72f-9369-4c79-8c66-c8db2ed4adc0` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `3d199501-f22a-4859-827a-55e73c1d1093` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `9498f38f-8577-4e21-b930-58d96198778a` → HTTP 201 PASS
- `151680de-7a0e-4135-a374-85cad4dff974` → HTTP 201 PASS
- `4487da3f-6149-4ccd-840c-51bdde8f7784` → HTTP 201 PASS
- `ceb64f44-1701-42cd-a1d9-8bccfe19f5bb` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `8a951220-07b6-451f-af0e-605e5b54de1f` → HTTP 201 PASS
- `3501592b-a16c-4436-8b85-80db49f85c1f` → HTTP 201 PASS
- `31dbac2b-1045-47a8-ac43-03293d6cb22b` → HTTP 201 PASS
- `9d546799-b715-4502-a3e8-bea337c24c23` → HTTP 201 PASS
- `0214fa94-8ab8-4b99-b7ae-f0609feca03f` → HTTP 201 PASS
- `b7e88b78-28c9-4f9d-bfa7-6367ad0f6d99` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `c8b1963e-d14c-4b80-97cd-0e6e846cae3d` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `db168beb-7b91-4b3f-a650-a54585dd9028` → HTTP 201 PASS
- `45b1425d-4cb5-43d6-9386-35adf7321254` → HTTP 201 PASS
- `a772cdfb-2b37-428c-bf4e-e223cb657765` → HTTP 201 PASS
- `1ed20661-c3ff-42df-bdf0-86d08e0206fc` → HTTP 201 PASS
- `3d752d51-90e5-4343-97db-2881559c6d69` → HTTP 201 PASS
- `bf7d1ba7-65c9-4504-a8ae-56e64cac2e6a` → HTTP 201 PASS
- `f22c9605-a30c-46e0-9fab-460f4b158cc0` → HTTP 201 PASS
- `6cbe4411-5c0d-4277-87c7-f08c88ce2e53` → HTTP 429 FAIL RATE_LIMIT_429
- `e27f67a5-5e62-4827-9dcf-173d29f773a8` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `21e82db4-d868-46ac-bf59-826bd41e6999` → HTTP 201 PASS
- `1c379071-d5c7-42d0-9743-c8207b556015` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `fa995b3e-08ce-422e-8286-7b7c85690c3a` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `40663836-33a9-4222-831f-a362acad3a3d` → HTTP 201 PASS
- `079da833-efe1-4d98-b62b-f784ddba1687` → HTTP 201 PASS
- `8c70b618-172f-4ac8-b213-a95d3557e6e7` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `13c941b9-ff90-4efc-b6cf-3c7406a30b68` → HTTP 201 PASS
- `3ca29c6b-6339-462e-99f5-e090db9335f9` → HTTP 201 PASS

## 10. Final recommendation

### **B. Production Ready with Free Tier limitations**

Rationale:

- N=20: **8/20** vs Adaptive v1 **12/20**, Basic Queue **11/20**, Reliability **12/20**.
- 429: **4** (v1 had 4); 503: **8** (v1 had 4); RemoteProtocol: **0**.
- Perfect waves: **1, 5, 10, 15**.
- N=30: **20/30** (429=1, 503=9) — free-tier / single-worker ceiling still visible.

---

No code changes. No commit. No deploy. Validation only.