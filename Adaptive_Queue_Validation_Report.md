# Adaptive Queue Validation Report

- **Generated:** 2026-07-12T20:28:40.365Z
- **Run ID:** `20260712T202343Z`
- **Environment:** production
- **Frontend:** https://mha-sigma.vercel.app
- **API:** https://mha-4.onrender.com/api/v1
- **Track:** API-direct concurrent POST (authoritative)
- **Waves:** 1, 5, 10, 15, 20, 30 (all completed; never aborted early)

No code was modified. No commit. No deploy. Production validation only.

## 1. Results for every wave

| Wave | Total | Success | Fail | Success % | Fail % | Avg ms | Median | P95 | Fastest | Slowest | Avg queue wait | Max queue wait | Queue size | Inferred avg delay |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | 1 | 1 | 0 | 100% | 0% | 2246 | 2246 | 2246 | 2246 | 2246 | 0 | 0 | 1 | null |
| 5 | 5 | 5 | 0 | 100% | 0% | 2433 | 2394 | 3736 | 1053 | 3736 | 1380 | 2683 | 5 | 670.75 |
| 10 | 10 | 10 | 0 | 100% | 0% | 3956.8 | 3966 | 6783 | 790 | 6783 | 3166.8 | 5993 | 10 | 665.89 |
| 15 | 15 | 15 | 0 | 100% | 0% | 5159.47 | 5163 | 9325 | 926 | 9325 | 4233.47 | 8399 | 15 | 599.93 |
| 20 | 20 | 12 | 8 | 60% | 40% | 49931.35 | 45550 | 98710 | 912 | 100674 | 49019.35 | 99762 | 20 | 816 |
| 30 | 30 | 11 | 19 | 36.7% | 63.3% | 92071.73 | 105831 | 141253 | 1111 | 143918 | 90960.73 | 142807 | 30 | 3278 |

## 2. Comparison against previous baselines (N=20)

| Stage | Success | Notes |
|---|---:|---|
| Initial | 5/20 | — |
| Retry | 8/20 | — |
| Reliability | 12/20 | — |
| Basic Queue | 11/20 | 429=8, RemoteProtocol=0 |
| **Adaptive Queue (this run)** | **12/20** | 429=4, 503=4, Remote=0 |

### Progression

**5/20 → 8/20 → 12/20 → 11/20 → Adaptive 12/20**
- Δ vs Basic Queue: **+1** successes
- Δ vs Reliability (12): **+0**

## 3. 429 reduction

| Stage | N=20 429 count |
|---|---:|
| Basic Queue | 8 |
| **Adaptive Queue** | **4** |
| Δ | **-4** |

## 4. 503 reduction / queue timeouts

| Wave | 503 (queue busy / timeout) |
|---|---:|
| 1 | 0 |
| 5 | 0 |
| 10 | 0 |
| 15 | 0 |
| 20 | 4 |
| 30 | 18 |

## 5. Queue statistics

| Wave | Avg wait (ms) | Max wait (ms) | Max queue size | Process floor (ms) | Wall (ms) |
|---|---:|---:|---:|---:|---:|
| 1 | 0 | 0 | 1 | 2246 | 2247 |
| 5 | 1380 | 2683 | 5 | 1053 | 3738 |
| 10 | 3166.8 | 5993 | 10 | 790 | 6789 |
| 15 | 4233.47 | 8399 | 15 | 926 | 9328 |
| 20 | 49019.35 | 99762 | 20 | 912 | 100679 |
| 30 | 90960.73 | 142807 | 30 | 1111 | 143922 |

- **Overall average queue wait (inferred):** 47052.83 ms
- **Maximum queue length observed:** 30

## 6. Adaptive pacing statistics

Server-side `QUEUE_DELAY_INCREASE` / `QUEUE_DELAY_DECREASE` / `CURRENT_QUEUE_DELAY` / `QUEUE_PACING_REASON` live in Render logs. Correlate via Request IDs below. Client-inferred delay proxies from success-duration gaps:

| Wave | Inferred min delay | Inferred avg delay | Inferred max delay |
|---|---:|---:|---:|
| 1 | null | null | null |
| 5 | 487 | 670.75 | 854 |
| 10 | 434 | 665.89 | 889 |
| 15 | 428 | 599.93 | 751 |
| 20 | 761 | 816 | 871 |
| 30 | 3278 | 3278 | 3278 |

- **Minimum delay (inferred across waves):** 428 ms
- **Average delay (inferred across waves):** 1206.11 ms
- **Maximum delay (inferred across waves):** 3278 ms
- **Delay increases / decreases:** not observable from client; verify `QUEUE_DELAY_INCREASE` / `QUEUE_DELAY_DECREASE` counts in Render for this run’s Request IDs.

## Failures

| Wave | # | Request ID | HTTP | Class | 429 | 503 | Remote | Detail |
|---:|---:|---|---:|---|---|---|---|---|
| 20 | 1 | `31c6d827-6759-4b88-8805-c5e3aee98f40` | 503 | QUEUE_TIMEOUT_503 | false | true | false | Server temporarily busy. Please try again. |
| 20 | 2 | `706bdf3a-fb1c-4250-af15-ded4bb404960` | 429 | RATE_LIMIT_429 | true | false | false | Request rate limit reached |
| 20 | 5 | `778fa8ed-b6ac-418b-989a-70407408fc9b` | 429 | RATE_LIMIT_429 | true | false | false | Request rate limit reached |
| 20 | 6 | `ca4b7bec-af2c-45d6-bf62-e4e53c5e9f25` | 429 | RATE_LIMIT_429 | true | false | false | Request rate limit reached |
| 20 | 7 | `81f0d848-5487-4e04-922f-8f781db16bdc` | 503 | QUEUE_TIMEOUT_503 | false | true | false | Server temporarily busy. Please try again. |
| 20 | 11 | `3425c202-1109-4f94-8777-849bafef585f` | 429 | RATE_LIMIT_429 | true | false | false | Request rate limit reached |
| 20 | 17 | `d51f8fd8-e74c-41c5-af1b-c34880935b71` | 503 | QUEUE_TIMEOUT_503 | false | true | false | Server temporarily busy. Please try again. |
| 20 | 19 | `34c93efd-b9f2-4fbe-b0f1-8e0bff4fc0ff` | 503 | QUEUE_TIMEOUT_503 | false | true | false | Server temporarily busy. Please try again. |
| 30 | 1 | `9c603892-a578-4629-b658-42f0a786175e` | 503 | QUEUE_TIMEOUT_503 | false | true | false | Server temporarily busy. Please try again. |
| 30 | 3 | `833a6b59-f1e2-41a3-9398-c1f6bfd52e09` | 503 | QUEUE_TIMEOUT_503 | false | true | false | Server temporarily busy. Please try again. |
| 30 | 5 | `bd412199-7f8f-4267-bffd-e8cc90adc3fe` | 503 | QUEUE_TIMEOUT_503 | false | true | false | Server temporarily busy. Please try again. |
| 30 | 6 | `525f45f1-1c6b-4c12-bd31-ae6d8419fef7` | 503 | QUEUE_TIMEOUT_503 | false | true | false | Server temporarily busy. Please try again. |
| 30 | 10 | `65c1a463-587e-4878-8b71-0c54043090a3` | 503 | QUEUE_TIMEOUT_503 | false | true | false | Server temporarily busy. Please try again. |
| 30 | 12 | `ac0f0dda-ab65-48fa-bf02-4b7d38c6796d` | 503 | QUEUE_TIMEOUT_503 | false | true | false | Server temporarily busy. Please try again. |
| 30 | 13 | `1ff08475-e365-4209-b180-f0562c7036b5` | 503 | QUEUE_TIMEOUT_503 | false | true | false | Server temporarily busy. Please try again. |
| 30 | 14 | `f67d935f-63d9-4c37-ae59-71dd7dcc3461` | 503 | QUEUE_TIMEOUT_503 | false | true | false | Server temporarily busy. Please try again. |
| 30 | 15 | `1eaf933a-9ff7-43f8-8a98-4dd88180c933` | 503 | QUEUE_TIMEOUT_503 | false | true | false | Server temporarily busy. Please try again. |
| 30 | 17 | `888e5161-e23d-4f8c-88cd-e84def5a9706` | 503 | QUEUE_TIMEOUT_503 | false | true | false | Server temporarily busy. Please try again. |
| 30 | 19 | `23e1c693-f785-4428-ba43-756cb9f344fd` | 503 | QUEUE_TIMEOUT_503 | false | true | false | Server temporarily busy. Please try again. |
| 30 | 20 | `18adf00c-8db1-4a6f-9d7b-14ea219e24fa` | 503 | QUEUE_TIMEOUT_503 | false | true | false | Server temporarily busy. Please try again. |
| 30 | 21 | `0e39950a-f9c5-4740-9cd3-cbfebca73d26` | 503 | QUEUE_TIMEOUT_503 | false | true | false | Server temporarily busy. Please try again. |
| 30 | 22 | `bda36070-63b7-4130-9ef2-f28eb9c62fd7` | 503 | QUEUE_TIMEOUT_503 | false | true | false | Server temporarily busy. Please try again. |
| 30 | 23 | `8455fe17-b441-43b6-a9e7-8fbcf6fdcf9c` | 429 | RATE_LIMIT_429 | true | false | false | Request rate limit reached |
| 30 | 25 | `6b27a259-e95f-4bd8-b725-0e1a6bb2a838` | 503 | QUEUE_TIMEOUT_503 | false | true | false | Server temporarily busy. Please try again. |
| 30 | 26 | `ebf7d720-90f1-470b-a6eb-b2deb6d26763` | 503 | QUEUE_TIMEOUT_503 | false | true | false | Server temporarily busy. Please try again. |
| 30 | 28 | `e0d00bf0-88e4-4463-805d-7af2583a4dc6` | 503 | QUEUE_TIMEOUT_503 | false | true | false | Server temporarily busy. Please try again. |
| 30 | 29 | `0cdcbea1-539c-4936-a49c-9c01732c3df5` | 503 | QUEUE_TIMEOUT_503 | false | true | false | Server temporarily busy. Please try again. |

## Backend correlation Request IDs

In Render, search for: `QUEUE_ENQUEUED`, `QUEUE_STARTED`, `QUEUE_COMPLETED`, `QUEUE_FAILED`, `QUEUE_DELAY_INCREASE`, `QUEUE_DELAY_DECREASE`, `CURRENT_QUEUE_DELAY`, `QUEUE_PACING_REASON`, `RETRY_*`, final exception.

### N=1

- `a7bf5fa5-c4be-46eb-8c10-34a8dca18b4a` → HTTP 201 PASS

### N=5

- `46cad194-2191-4a8d-bfd8-f2ce7466568d` → HTTP 201 PASS
- `02538ea3-ea2b-4fb6-b70b-1537d3f8f05c` → HTTP 201 PASS
- `14a59067-7a33-4858-b5de-20e5e20bf65a` → HTTP 201 PASS
- `9e168bc5-56ca-4d49-8c79-73064d0dd10e` → HTTP 201 PASS
- `ebdf68aa-9e9f-4090-80c0-3221adb50e0b` → HTTP 201 PASS

### N=10

- `62b1efb4-a1aa-4432-afd5-e8afcf0778e9` → HTTP 201 PASS
- `c14a7d02-4159-48b5-9a8f-71a20d0490f2` → HTTP 201 PASS
- `12d2eb06-13b8-47a3-b2f8-98e8898b5d43` → HTTP 201 PASS
- `d8cd21d1-50ef-4a0d-8c52-1c9cc2e5071f` → HTTP 201 PASS
- `a488cb70-ed48-4395-8849-aa4dd805d9cb` → HTTP 201 PASS
- `462674d6-f933-4e10-b842-6b7ce2883b4b` → HTTP 201 PASS
- `8fb051d5-fab2-4ab6-b66b-b017df991e00` → HTTP 201 PASS
- `1161955a-1be4-47b9-af11-546ea31f3a92` → HTTP 201 PASS
- `b5e718d2-23f9-4716-875d-6223ba7c6976` → HTTP 201 PASS
- `b6efca49-f312-4965-9b0f-501f61cbc374` → HTTP 201 PASS

### N=15

- `cfeb08d2-477f-4839-9006-396e4143cec4` → HTTP 201 PASS
- `f21f7a74-61c1-47c4-9205-301953d607dd` → HTTP 201 PASS
- `f5c90046-b34f-49e9-924a-a52ead61aaeb` → HTTP 201 PASS
- `dbe2819b-885a-4e5d-9d1b-15c1183acd47` → HTTP 201 PASS
- `98f661f4-42de-46a7-97e2-e1125c4cd54b` → HTTP 201 PASS
- `1344750a-cbaa-4c93-b01a-69f3e2378535` → HTTP 201 PASS
- `21004d25-7867-4a75-b2bf-90272a939ae8` → HTTP 201 PASS
- `c7ff24ae-d659-46cc-b705-6436a33259e4` → HTTP 201 PASS
- `4d0acf93-4296-4d87-b35e-3e8a573c2e49` → HTTP 201 PASS
- `46f177ae-6908-4783-93ab-3be89417ec44` → HTTP 201 PASS
- `92d5fb23-158b-4120-aa67-e2fbcb9d9c5a` → HTTP 201 PASS
- `e4585859-25d0-4f0e-bbd2-78877c832c65` → HTTP 201 PASS
- `136487eb-5d35-40dd-b172-e0968abe0b89` → HTTP 201 PASS
- `7c537e51-7d6b-4250-b13e-25c3b106440e` → HTTP 201 PASS
- `ae37d7e1-fe07-4c02-a766-81ab9622917d` → HTTP 201 PASS

### N=20

- `31c6d827-6759-4b88-8805-c5e3aee98f40` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `706bdf3a-fb1c-4250-af15-ded4bb404960` → HTTP 429 FAIL RATE_LIMIT_429
- `0b47ebd3-9de0-4b94-97b7-4f5e36eb4086` → HTTP 201 PASS
- `92ce92b8-e7fd-4f64-81ce-fba9e5e9993d` → HTTP 201 PASS
- `778fa8ed-b6ac-418b-989a-70407408fc9b` → HTTP 429 FAIL RATE_LIMIT_429
- `ca4b7bec-af2c-45d6-bf62-e4e53c5e9f25` → HTTP 429 FAIL RATE_LIMIT_429
- `81f0d848-5487-4e04-922f-8f781db16bdc` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `8da70bfe-be76-455f-9161-6ccec258d534` → HTTP 201 PASS
- `7c3fd857-b9b5-4d6b-9746-c5d43a3b2f8d` → HTTP 201 PASS
- `f0f817b5-26c1-4bf1-bcc7-4c2291bd95f3` → HTTP 201 PASS
- `3425c202-1109-4f94-8777-849bafef585f` → HTTP 429 FAIL RATE_LIMIT_429
- `be40c5a8-0d4d-4953-a025-4877fae47c5a` → HTTP 201 PASS
- `9a33cf48-27bb-4665-91d9-74a632b8d817` → HTTP 201 PASS
- `05c0e84b-00ca-4f9f-8f21-96c9cef40d61` → HTTP 201 PASS
- `81e52921-aab2-44eb-8020-d99b44343422` → HTTP 201 PASS
- `c9d8218a-36ab-4544-9d02-a766cccc5411` → HTTP 201 PASS
- `d51f8fd8-e74c-41c5-af1b-c34880935b71` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `2404781f-9000-4775-803f-97d71568c385` → HTTP 201 PASS
- `34c93efd-b9f2-4fbe-b0f1-8e0bff4fc0ff` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `f151cf09-f822-4135-855b-2d507d516604` → HTTP 201 PASS

### N=30

- `9c603892-a578-4629-b658-42f0a786175e` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `11b95f95-21cd-4514-a87f-4d1b81b0e309` → HTTP 201 PASS
- `833a6b59-f1e2-41a3-9398-c1f6bfd52e09` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `d682823a-6c1c-4fff-9ffe-f5bb01eb195b` → HTTP 201 PASS
- `bd412199-7f8f-4267-bffd-e8cc90adc3fe` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `525f45f1-1c6b-4c12-bd31-ae6d8419fef7` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `afeecdd9-a5a4-41cd-8a06-70f63296deaa` → HTTP 201 PASS
- `30dc9315-c2a3-4753-a454-1cc064f4b004` → HTTP 201 PASS
- `844f0285-de6e-4ad0-aa9a-31b002002440` → HTTP 201 PASS
- `65c1a463-587e-4878-8b71-0c54043090a3` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `fbbf29be-750c-4799-bcd7-20131c106e7f` → HTTP 201 PASS
- `ac0f0dda-ab65-48fa-bf02-4b7d38c6796d` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `1ff08475-e365-4209-b180-f0562c7036b5` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `f67d935f-63d9-4c37-ae59-71dd7dcc3461` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `1eaf933a-9ff7-43f8-8a98-4dd88180c933` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `f2944ffb-bdc0-489f-953d-067befe3f02f` → HTTP 201 PASS
- `888e5161-e23d-4f8c-88cd-e84def5a9706` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `94d83496-0281-48f6-9cf0-72f9cafdaa61` → HTTP 201 PASS
- `23e1c693-f785-4428-ba43-756cb9f344fd` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `18adf00c-8db1-4a6f-9d7b-14ea219e24fa` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `0e39950a-f9c5-4740-9cd3-cbfebca73d26` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `bda36070-63b7-4130-9ef2-f28eb9c62fd7` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `8455fe17-b441-43b6-a9e7-8fbcf6fdcf9c` → HTTP 429 FAIL RATE_LIMIT_429
- `5e702649-1be5-448b-bc58-ac87bab81be3` → HTTP 201 PASS
- `6b27a259-e95f-4bd8-b725-0e1a6bb2a838` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `ebf7d720-90f1-470b-a6eb-b2deb6d26763` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `0a6ec5da-97af-4960-9c34-ed2d59c395bc` → HTTP 201 PASS
- `e0d00bf0-88e4-4463-805d-7af2583a4dc6` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `0cdcbea1-539c-4936-a49c-9c01732c3df5` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `2514807e-8b83-464b-96ec-507670d3ad22` → HTTP 201 PASS

## 7. Recommendation

### **B. Adaptive Queue improved reliability but free-tier infrastructure remains the bottleneck.**

Rationale:

- N=20 success **12/20** vs Basic Queue **11/20** and Reliability **12/20**.
- 429 at N=20: **4** (Basic Queue had **8**); RemoteProtocol: **0**.
- 503 queue-timeout at N=20: **4**.
- N=30 success **11/30** (429=1, 503=18).
- Perfect waves: **1, 5, 10, 15**.

---

No code changes. No commit. No deploy. Validation only.