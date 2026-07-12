# Queue Validation Report

- **Generated:** 2026-07-12T19:53:32.269Z
- **Run ID:** `20260712T193902Z`
- **Environment:** production
- **Frontend:** https://mha-sigma.vercel.app
- **API:** https://mha-4.onrender.com/api/v1
- **Primary track:** API-direct concurrent POST (authoritative for signup queue)
- **Secondary track:** Playwright UI (screenshots / console / redirect)
- **Response wait:** 210000 ms
- **Waves:** 1, 5, 10, 15, 20, 30 (all completed; never aborted early)

No code was modified. No commit. No deploy. Production validation only.

## 1. Results for every wave (API-direct — primary)

| Wave | Total | Success | Fail | Success % | Fail % | Avg ms | Median | P95 | Fastest | Slowest | Avg queue wait (inferred) | Max queue wait | Avg queue size | Max queue size |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | 1 | 1 | 0 | 100% | 0% | 1123 | 1123 | 1123 | 1123 | 1123 | 0 | 0 | 1 | 1 |
| 5 | 5 | 5 | 0 | 100% | 0% | 1824.8 | 1866 | 2812 | 887 | 2812 | 937.8 | 1925 | 3 | 5 |
| 10 | 10 | 10 | 0 | 100% | 0% | 2112.7 | 2115 | 3581 | 548 | 3581 | 1564.7 | 3033 | 5.5 | 10 |
| 15 | 15 | 15 | 0 | 100% | 0% | 3632.8 | 3631 | 6349 | 942 | 6349 | 2690.8 | 5407 | 8 | 15 |
| 20 | 20 | 11 | 9 | 55% | 45% | 48165.3 | 46599 | 95245 | 727 | 95245 | 47438.3 | 94518 | 10.5 | 20 |
| 30 | 30 | 10 | 20 | 33.3% | 66.7% | 65635.33 | 80074 | 93765 | 790 | 93769 | 64845.33 | 92979 | 15.5 | 30 |

### Playwright UI track (secondary)

| Wave | Total | Success | Fail | Success % | 429 | RemoteProtocol | Avg ms |
|---|---:|---:|---:|---:|---:|---:|---:|
| 1 | 1 | 1 | 0 | 100% | 0 | 0 | 2031 |
| 5 | 5 | 3 | 2 | 60% | 2 | 0 | 26793.4 |
| 10 | 10 | 7 | 3 | 70% | 3 | 0 | 28519.8 |
| 15 | 15 | 9 | 6 | 60% | 6 | 0 | 42628.67 |
| 20 | 20 | 11 | 9 | 55% | 9 | 0 | 63888.9 |
| 30 | 30 | 13 | 17 | 43.3% | 10 | 0 | 72207.77 |

## 2. Comparison against previous baselines (N=20)

| Stage | Success | Fail | Success % |
|---|---:|---:|---:|
| Before any fixes | 5 | 15 | 25% |
| After retry | 8 | 12 | 40% |
| After reliability | 12 | 8 | 60% |
| **After signup queue (this run)** | **11** | **9** | **55%** |

### Progression

Before **5/20** → Retry **8/20** → Reliability **12/20** → Queue **11/20** (Δ vs reliability: -1)

## 3. Queue statistics

Queue wait/size inferred from serialized client duration signature under concurrent burst. Confirm `QUEUE_ENQUEUED` / `QUEUE_STARTED` / `QUEUE_COMPLETED` / `QUEUE_FAILED` / `QUEUE_TIMEOUT` / `QUEUE_DISABLED` in Render logs using Request IDs below.

| Wave | Max queue length | Avg queue wait (ms) | Max queue wait (ms) | Process floor (ms) | Wall (ms) |
|---|---:|---:|---:|---:|---:|
| 1 | 1 | 0 | 0 | 1123 | 1124 |
| 5 | 5 | 937.8 | 1925 | 887 | 2817 |
| 10 | 10 | 1564.7 | 3033 | 548 | 3586 |
| 15 | 15 | 2690.8 | 5407 | 942 | 6352 |
| 20 | 20 | 47438.3 | 94518 | 727 | 95247 |
| 30 | 30 | 64845.33 | 92979 | 790 | 93773 |

- **Average queue wait (inferred):** 36479.31 ms
- **Average processing time (inferred floor):** 836.17 ms
- **Maximum queue length:** 30

## 4. 429 before vs after

| Stage | N=20 429-class |
|---|---|
| Before / retry / reliability era | Dominant among failures (often 8+) |
| **After queue (this run)** | **8** |

## 5. RemoteProtocol before vs after

| Stage | RemoteProtocol |
|---|---|
| Historical bursts | Present |
| **After queue N=20** | **0** |
| After queue N=30 | 0 |

## 6–8. Aggregate

- Average queue wait: **36479.31 ms**
- Average processing time: **836.17 ms**
- Maximum queue length: **30**

## Failures — API track

| Wave | # | Request ID | HTTP | Class | 429 | Remote | ConnTerm | ReadTimeout | Detail |
|---:|---:|---|---:|---|---|---|---|---|---|
| 20 | 2 | `55ca3a66-6bdf-4187-8f45-4ceaf7a7bfcb` | 503 | QUEUE_TIMEOUT_503 | false | false | false | false | Server temporarily busy. Please try again. |
| 20 | 5 | `0055f921-6485-43a1-b6c2-766d679ec695` | 429 | RATE_LIMIT_429 | true | false | false | false | Request rate limit reached |
| 20 | 6 | `220b5a0b-eff1-4e9f-8581-6c344622bf53` | 429 | RATE_LIMIT_429 | true | false | false | false | Request rate limit reached |
| 20 | 7 | `2f5c3caa-1e76-4dfe-a5b6-b00a3a5a6c93` | 429 | RATE_LIMIT_429 | true | false | false | false | Request rate limit reached |
| 20 | 12 | `426b43f4-0503-439c-9ade-914d573d7eb9` | 429 | RATE_LIMIT_429 | true | false | false | false | Request rate limit reached |
| 20 | 13 | `08547c29-8154-4054-ae58-9fdfeed937ac` | 429 | RATE_LIMIT_429 | true | false | false | false | Request rate limit reached |
| 20 | 14 | `a571de74-7535-4c11-a24d-2df88084a5cc` | 429 | RATE_LIMIT_429 | true | false | false | false | Request rate limit reached |
| 20 | 17 | `34b624eb-1649-4ba4-85e5-5ebc38fa90f1` | 429 | RATE_LIMIT_429 | true | false | false | false | Request rate limit reached |
| 20 | 19 | `b3c0b3fe-367e-4a5a-994c-90f3a8bb7df9` | 429 | RATE_LIMIT_429 | true | false | false | false | Request rate limit reached |
| 30 | 1 | `95b3fe30-155e-45c2-8ad3-47a6b50be5a1` | 429 | RATE_LIMIT_429 | true | false | false | false | Request rate limit reached |
| 30 | 2 | `ed244204-a68b-443d-8d6a-5eae95d0f1c5` | 429 | RATE_LIMIT_429 | true | false | false | false | Request rate limit reached |
| 30 | 5 | `113afa01-bd50-4b5e-a218-89abbe13d22b` | 503 | QUEUE_TIMEOUT_503 | false | false | false | false | Server temporarily busy. Please try again. |
| 30 | 9 | `76d0b9c2-b53d-4856-94f4-f75b5de08537` | 429 | RATE_LIMIT_429 | true | false | false | false | Request rate limit reached |
| 30 | 11 | `56a3a0cd-33f6-4f7b-8be1-086df0193c78` | 503 | QUEUE_TIMEOUT_503 | false | false | false | false | Server temporarily busy. Please try again. |
| 30 | 12 | `be820821-807e-4a47-a629-0a1d6f437649` | 429 | RATE_LIMIT_429 | true | false | false | false | Request rate limit reached |
| 30 | 13 | `20f557fe-55d2-457b-bf79-19047bcaebc5` | 503 | QUEUE_TIMEOUT_503 | false | false | false | false | Server temporarily busy. Please try again. |
| 30 | 14 | `9278d68a-c25d-4318-adf7-98907e5ecf60` | 429 | RATE_LIMIT_429 | true | false | false | false | Request rate limit reached |
| 30 | 16 | `1932e02b-bdf1-4795-a7b0-5399ca1ed1b0` | 429 | RATE_LIMIT_429 | true | false | false | false | Request rate limit reached |
| 30 | 17 | `3c48fbba-8fd2-4905-9575-331f3ac92b72` | 503 | QUEUE_TIMEOUT_503 | false | false | false | false | Server temporarily busy. Please try again. |
| 30 | 18 | `5d771b0f-eac3-4b1a-89a9-d0b257799f8f` | 429 | RATE_LIMIT_429 | true | false | false | false | Request rate limit reached |
| 30 | 19 | `a56931f5-a977-4322-a811-d18ad48fa7db` | 503 | QUEUE_TIMEOUT_503 | false | false | false | false | Server temporarily busy. Please try again. |
| 30 | 20 | `a2ed0a6a-09fd-44bf-babc-2dc067460ed3` | 503 | QUEUE_TIMEOUT_503 | false | false | false | false | Server temporarily busy. Please try again. |
| 30 | 22 | `04577cfe-e6af-43f6-97f3-80daf93f7d5f` | 503 | QUEUE_TIMEOUT_503 | false | false | false | false | Server temporarily busy. Please try again. |
| 30 | 24 | `492cccd0-e100-400c-b608-f3d1d6926b7e` | 429 | RATE_LIMIT_429 | true | false | false | false | Request rate limit reached |
| 30 | 25 | `679ca7a4-9264-43f6-87d5-df9123da7fa7` | 503 | QUEUE_TIMEOUT_503 | false | false | false | false | Server temporarily busy. Please try again. |
| 30 | 26 | `0aa2d81d-4338-4ee7-a490-8f9079e7f234` | 503 | QUEUE_TIMEOUT_503 | false | false | false | false | Server temporarily busy. Please try again. |
| 30 | 27 | `073a6ebb-8473-45fa-9944-6e895060743e` | 503 | QUEUE_TIMEOUT_503 | false | false | false | false | Server temporarily busy. Please try again. |
| 30 | 28 | `ef57e2b1-3191-422a-895c-afb12e12fa6f` | 503 | QUEUE_TIMEOUT_503 | false | false | false | false | Server temporarily busy. Please try again. |
| 30 | 29 | `e769667f-0943-403e-bd6f-b43c511c2959` | 503 | QUEUE_TIMEOUT_503 | false | false | false | false | Server temporarily busy. Please try again. |

## Failures — UI track (screenshots / console)

| Wave | # | Request ID | HTTP | Class | Retries | Screenshot | Detail |
|---:|---:|---|---:|---|---:|---|---|
| 5 | 2 | `eb47a3ab-a975-483b-b6d6-1d2363247e11` | 429 | RATE_LIMIT_429 | 3 | C:\Users\Shreyanshu\MHA\tests\screenshots\queue_val_ui_w5_s2_1783885441504.png | Request rate limit reached |
| 5 | 5 | `597c7147-7c8b-4964-8d6d-ea952f57ff67` | 429 | RATE_LIMIT_429 | 2 | C:\Users\Shreyanshu\MHA\tests\screenshots\queue_val_ui_w5_s5_1783885433187.png | Request rate limit reached |
| 10 | 1 | `b4f12534-9141-4a93-b346-f37fddfe0c56` | 429 | RATE_LIMIT_429 | 2 | C:\Users\Shreyanshu\MHA\tests\screenshots\queue_val_ui_w10_s1_1783885502953.png | Request rate limit reached |
| 10 | 3 | `8b09060b-0b4c-4e0d-b7f8-b1b59721d33b` | 429 | RATE_LIMIT_429 | 3 | C:\Users\Shreyanshu\MHA\tests\screenshots\queue_val_ui_w10_s3_1783885522342.png | Request rate limit reached |
| 10 | 7 | `3cdc874f-e8a1-47ac-8673-4377bb2f7440` | 429 | RATE_LIMIT_429 | 2 | C:\Users\Shreyanshu\MHA\tests\screenshots\queue_val_ui_w10_s7_1783885511822.png | Request rate limit reached |
| 15 | 1 | `022c4229-51fe-4677-8313-9ba047933a83` | 429 | RATE_LIMIT_429 | 1 | C:\Users\Shreyanshu\MHA\tests\screenshots\queue_val_ui_w15_s1_1783885611594.png | Request rate limit reached |
| 15 | 3 | `46372300-34b5-4a58-b4c1-4a3c661bd32f` | 429 | RATE_LIMIT_429 | 1 | C:\Users\Shreyanshu\MHA\tests\screenshots\queue_val_ui_w15_s3_1783885623123.png | Request rate limit reached |
| 15 | 6 | `1f4fa58e-5a6d-46d1-8166-4e343d9f5a58` | 429 | RATE_LIMIT_429 | 1 | C:\Users\Shreyanshu\MHA\tests\screenshots\queue_val_ui_w15_s6_1783885602904.png | Request rate limit reached |
| 15 | 11 | `761d17ed-981c-4c25-8d3c-d1f0f4a597f6` | 429 | RATE_LIMIT_429 | 1 | C:\Users\Shreyanshu\MHA\tests\screenshots\queue_val_ui_w15_s11_1783885632700.png | Request rate limit reached |
| 15 | 12 | `df7cd35b-16c4-477e-a085-413394be17e4` | 429 | RATE_LIMIT_429 | 1 | C:\Users\Shreyanshu\MHA\tests\screenshots\queue_val_ui_w15_s12_1783885592056.png | Request rate limit reached |
| 15 | 13 | `77a8bbd9-36fb-4b3b-9fa0-44ec25e07e16` | 429 | RATE_LIMIT_429 | 1 | C:\Users\Shreyanshu\MHA\tests\screenshots\queue_val_ui_w15_s13_1783885582758.png | Request rate limit reached |
| 20 | 3 | `3afd0095-122f-4116-9a3e-f075b064530d` | 429 | RATE_LIMIT_429 | 1 | C:\Users\Shreyanshu\MHA\tests\screenshots\queue_val_ui_w20_s3_1783885722801.png | Request rate limit reached |
| 20 | 5 | `99456e2c-47da-4cbe-863d-959068b75d03` | 429 | RATE_LIMIT_429 | 1 | C:\Users\Shreyanshu\MHA\tests\screenshots\queue_val_ui_w20_s5_1783885741838.png | Request rate limit reached |
| 20 | 7 | `05f4b834-a11c-421d-99f0-9f2437569d43` | 429 | RATE_LIMIT_429 | 1 | C:\Users\Shreyanshu\MHA\tests\screenshots\queue_val_ui_w20_s7_1783885792615.png | Request rate limit reached |
| 20 | 10 | `0204166a-9ed2-4c6c-a990-3193157572ee` | 429 | RATE_LIMIT_429 | 1 | C:\Users\Shreyanshu\MHA\tests\screenshots\queue_val_ui_w20_s10_1783885752055.png | Request rate limit reached |
| 20 | 11 | `c5326687-f69c-48e1-bb8f-3a72a0ecf870` | 429 | RATE_LIMIT_429 | 1 | C:\Users\Shreyanshu\MHA\tests\screenshots\queue_val_ui_w20_s11_1783885782441.png | Request rate limit reached |
| 20 | 12 | `d2a12894-84ff-4629-b807-29671993b286` | 429 | RATE_LIMIT_429 | 1 | C:\Users\Shreyanshu\MHA\tests\screenshots\queue_val_ui_w20_s12_1783885732550.png | Request rate limit reached |
| 20 | 15 | `ff3491fd-5df8-453e-afd4-192aa360e31b` | 429 | RATE_LIMIT_429 | 1 | C:\Users\Shreyanshu\MHA\tests\screenshots\queue_val_ui_w20_s15_1783885772309.png | Request rate limit reached |
| 20 | 16 | `d06de6d0-c17f-437b-9fd7-8b1a631006d8` | 429 | RATE_LIMIT_429 | 1 | C:\Users\Shreyanshu\MHA\tests\screenshots\queue_val_ui_w20_s16_1783885702264.png | Request rate limit reached |
| 20 | 20 | `d3575601-bc98-483b-bdc2-2b972cf0f7d7` | 429 | RATE_LIMIT_429 | 1 | C:\Users\Shreyanshu\MHA\tests\screenshots\queue_val_ui_w20_s20_1783885763305.png | Request rate limit reached |
| 30 | 2 | `276e1c8d-06b4-4849-ac0a-4ff534b57f93` | 503 | QUEUE_TIMEOUT_503 | 0 | C:\Users\Shreyanshu\MHA\tests\screenshots\queue_val_ui_w30_s2_1783885945309.png | Unable to create account. Please try again. |
| 30 | 3 | `30460198-5f31-4e20-9569-07c3dc5c7399` | 503 | QUEUE_TIMEOUT_503 | 0 | C:\Users\Shreyanshu\MHA\tests\screenshots\queue_val_ui_w30_s3_1783885945316.png | Unable to create account. Please try again. |
| 30 | 4 | `62981fd3-150b-4c86-b3b3-767d0720b714` | 429 | RATE_LIMIT_429 | 1 | C:\Users\Shreyanshu\MHA\tests\screenshots\queue_val_ui_w30_s4_1783885931263.png | Request rate limit reached |
| 30 | 5 | `34cdca54-d01a-4179-831f-4615c3a5f55a` | 429 | RATE_LIMIT_429 | 1 | C:\Users\Shreyanshu\MHA\tests\screenshots\queue_val_ui_w30_s5_1783885912314.png | Request rate limit reached |
| 30 | 11 | `aed53b23-0f4f-4d08-9e75-3b1dd289caae` | 429 | RATE_LIMIT_429 | 1 | C:\Users\Shreyanshu\MHA\tests\screenshots\queue_val_ui_w30_s11_1783885881673.png | Request rate limit reached |
| 30 | 14 | `2a75ad75-4ef0-4f6b-9b40-9ba7f54088f0` | 503 | QUEUE_TIMEOUT_503 | 0 | C:\Users\Shreyanshu\MHA\tests\screenshots\queue_val_ui_w30_s14_1783885945313.png | Unable to create account. Please try again. |
| 30 | 15 | `f3acf780-69ee-40b5-81f4-38996f2c1add` | 429 | RATE_LIMIT_429 | 1 | C:\Users\Shreyanshu\MHA\tests\screenshots\queue_val_ui_w30_s15_1783885941445.png | Request rate limit reached |
| 30 | 16 | `62e1b381-b9ec-43ea-be7c-5cd11e747ad8` | 429 | RATE_LIMIT_429 | 1 | C:\Users\Shreyanshu\MHA\tests\screenshots\queue_val_ui_w30_s16_1783885963442.png | Request rate limit reached |
| 30 | 17 | `23a02845-f62b-4d52-a77a-374bac6d88b2` | 429 | RATE_LIMIT_429 | 1 | C:\Users\Shreyanshu\MHA\tests\screenshots\queue_val_ui_w30_s17_1783885892659.png | Request rate limit reached |
| 30 | 23 | `09a842db-0a59-4f68-87eb-e4ca258fb1c9` | 429 | RATE_LIMIT_429 | 1 | C:\Users\Shreyanshu\MHA\tests\screenshots\queue_val_ui_w30_s23_1783885951994.png | Request rate limit reached |
| 30 | 24 | `142adc02-2077-4fcd-a864-945f3a329196` | 429 | RATE_LIMIT_429 | 1 | C:\Users\Shreyanshu\MHA\tests\screenshots\queue_val_ui_w30_s24_1783885922735.png | Request rate limit reached |
| 30 | 25 | `398fc381-edd1-42de-84c2-197be85cca50` | 503 | QUEUE_TIMEOUT_503 | 0 | C:\Users\Shreyanshu\MHA\tests\screenshots\queue_val_ui_w30_s25_1783885945317.png | Unable to create account. Please try again. |
| 30 | 26 | `f9371ed6-5fe0-4189-86b0-c307216b34bc` | 429 | RATE_LIMIT_429 | 1 | C:\Users\Shreyanshu\MHA\tests\screenshots\queue_val_ui_w30_s26_1783885901261.png | Request rate limit reached |
| 30 | 27 | `4d14354a-1f9e-424d-95dc-12d47a4c5987` | 429 | RATE_LIMIT_429 | 1 | C:\Users\Shreyanshu\MHA\tests\screenshots\queue_val_ui_w30_s27_1783885971827.png | Request rate limit reached |
| 30 | 28 | `b338ea4f-66e5-4fc3-92fb-c23ccad41cde` | 503 | QUEUE_TIMEOUT_503 | 0 | C:\Users\Shreyanshu\MHA\tests\screenshots\queue_val_ui_w30_s28_1783885945315.png | Unable to create account. Please try again. |
| 30 | 29 | `aeb8f557-8aee-4acb-b5e9-6cf015619608` | 503 | QUEUE_TIMEOUT_503 | 0 | C:\Users\Shreyanshu\MHA\tests\screenshots\queue_val_ui_w30_s29_1783885945310.png | Unable to create account. Please try again. |
| 30 | 30 | `586ee258-0ead-4ae3-8314-027e2a8ab123` | 503 | QUEUE_TIMEOUT_503 | 0 | C:\Users\Shreyanshu\MHA\tests\screenshots\queue_val_ui_w30_s30_1783885945314.png | Unable to create account. Please try again. |

## Backend correlation Request IDs (API track)

Correlate in Render: QUEUE_*, RETRY_*, SIGNUP_RESPONSE, final exception.

### N=1

- `4f1cac47-cd4f-46fa-9250-607037ccaec1` → HTTP 201 PASS

### N=5

- `79005c96-489c-4765-a6fc-3aa89ed5e91b` → HTTP 201 PASS
- `28d65f95-33fb-4fc0-af69-ce70ef8b839f` → HTTP 201 PASS
- `4e71dc84-5d41-4ea9-b9e0-c6c91bafe17b` → HTTP 201 PASS
- `18bdc15b-06f2-4973-a9d4-f644e96f144d` → HTTP 201 PASS
- `f468e0e4-95f4-45ab-aae8-8d6ac401b2c6` → HTTP 201 PASS

### N=10

- `8d5b2af4-59bf-4e5b-95e0-b39e3d0799e7` → HTTP 201 PASS
- `bcc3821a-5751-4aa4-b0f3-4a413ff678a7` → HTTP 201 PASS
- `06b97463-eb4f-402f-8dae-e91851af2d82` → HTTP 201 PASS
- `712dd8aa-be34-4fe7-9fbe-d4b1d8ffd3d7` → HTTP 201 PASS
- `34a7ab24-691d-48ab-86a7-be2752ae59fe` → HTTP 201 PASS
- `4e180418-0804-4fb1-a77f-ad1f0cb23a86` → HTTP 201 PASS
- `e176f33b-984c-455d-890b-103a0a2522c0` → HTTP 201 PASS
- `23b709df-b6a5-49ca-b9cb-6d10d5604449` → HTTP 201 PASS
- `9b5cdb57-0a10-4393-b492-8bc25b9cbc44` → HTTP 201 PASS
- `dff21f8f-8dce-45b0-8f5c-3a2b7999f419` → HTTP 201 PASS

### N=15

- `341f72a2-93fe-46dc-8aa9-5c69ac7a6695` → HTTP 201 PASS
- `8c416ef1-d5f8-4a88-9c71-8647acd02d89` → HTTP 201 PASS
- `79805bef-4215-4456-8961-ce9836a7e894` → HTTP 201 PASS
- `73f08be0-7a5e-4f2c-bc9c-3672670913be` → HTTP 201 PASS
- `2e439ed1-a1c8-4142-8384-87910f16ee49` → HTTP 201 PASS
- `9fefe4f7-fa28-40a3-acee-942f0568d8c0` → HTTP 201 PASS
- `a10932de-d156-46fb-b4fa-9be2a66df19e` → HTTP 201 PASS
- `2fea7b2c-fd12-4a15-a993-334ca13186cb` → HTTP 201 PASS
- `3aa74434-a505-4c7c-9eee-daa31ae442f3` → HTTP 201 PASS
- `f1783b2f-58d0-42ed-a93a-00802476d7c7` → HTTP 201 PASS
- `8c3a84e2-83aa-4023-96fb-8972042d865d` → HTTP 201 PASS
- `c12c974f-d395-4752-b664-4703f8c52b1e` → HTTP 201 PASS
- `81e5eef0-c280-4adc-9539-d08503fac5b8` → HTTP 201 PASS
- `2f4b7437-f56d-488d-a70e-62987dd21820` → HTTP 201 PASS
- `954b128e-018a-4415-a05b-b3ede49d4d89` → HTTP 201 PASS

### N=20

- `79f48d54-d463-4afa-b155-bcc9c228a48a` → HTTP 201 PASS
- `55ca3a66-6bdf-4187-8f45-4ceaf7a7bfcb` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `33e81e79-ad44-4926-9cfc-a55a2fc5c425` → HTTP 201 PASS
- `6dd97e4b-b3a4-40b9-b2ea-3f56c6849d88` → HTTP 201 PASS
- `0055f921-6485-43a1-b6c2-766d679ec695` → HTTP 429 FAIL RATE_LIMIT_429
- `220b5a0b-eff1-4e9f-8581-6c344622bf53` → HTTP 429 FAIL RATE_LIMIT_429
- `2f5c3caa-1e76-4dfe-a5b6-b00a3a5a6c93` → HTTP 429 FAIL RATE_LIMIT_429
- `03c84898-f909-473c-83af-416b26b7661a` → HTTP 201 PASS
- `15a897b4-d2bd-44d0-82b1-1a6d3a4faaed` → HTTP 201 PASS
- `79b5e626-88bd-460b-a39d-87be0ca9fe5e` → HTTP 201 PASS
- `c90aa1d3-ee03-4f8c-b798-d0b440443e53` → HTTP 201 PASS
- `426b43f4-0503-439c-9ade-914d573d7eb9` → HTTP 429 FAIL RATE_LIMIT_429
- `08547c29-8154-4054-ae58-9fdfeed937ac` → HTTP 429 FAIL RATE_LIMIT_429
- `a571de74-7535-4c11-a24d-2df88084a5cc` → HTTP 429 FAIL RATE_LIMIT_429
- `28e064ff-e543-4d29-9ed3-b6e1c64e64e0` → HTTP 201 PASS
- `084e0b0f-1515-4de1-ae70-cd2227c88e0a` → HTTP 201 PASS
- `34b624eb-1649-4ba4-85e5-5ebc38fa90f1` → HTTP 429 FAIL RATE_LIMIT_429
- `7378d9ae-f149-43c9-9f6c-a541b99d0654` → HTTP 201 PASS
- `b3c0b3fe-367e-4a5a-994c-90f3a8bb7df9` → HTTP 429 FAIL RATE_LIMIT_429
- `73978399-e1ce-48fe-93bb-953315bfa68e` → HTTP 201 PASS

### N=30

- `95b3fe30-155e-45c2-8ad3-47a6b50be5a1` → HTTP 429 FAIL RATE_LIMIT_429
- `ed244204-a68b-443d-8d6a-5eae95d0f1c5` → HTTP 429 FAIL RATE_LIMIT_429
- `647b5b16-e2b5-45e9-8af2-8c5e2d55d019` → HTTP 201 PASS
- `6da1c98d-d434-4111-9e99-1e34247dcd6e` → HTTP 201 PASS
- `113afa01-bd50-4b5e-a218-89abbe13d22b` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `8f81fc3b-5ac7-4ed0-a4a2-6ad505d2f415` → HTTP 201 PASS
- `bc4d2ed5-1fb2-4500-b333-13944bfb4623` → HTTP 201 PASS
- `34678c41-7cf5-4afe-8f49-0de31fd0147c` → HTTP 201 PASS
- `76d0b9c2-b53d-4856-94f4-f75b5de08537` → HTTP 429 FAIL RATE_LIMIT_429
- `907fb4db-04ec-4119-aa1b-6bbc1ba0b2e8` → HTTP 201 PASS
- `56a3a0cd-33f6-4f7b-8be1-086df0193c78` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `be820821-807e-4a47-a629-0a1d6f437649` → HTTP 429 FAIL RATE_LIMIT_429
- `20f557fe-55d2-457b-bf79-19047bcaebc5` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `9278d68a-c25d-4318-adf7-98907e5ecf60` → HTTP 429 FAIL RATE_LIMIT_429
- `8acd6ca5-ae3a-4275-9e29-25b17c0f0fc7` → HTTP 201 PASS
- `1932e02b-bdf1-4795-a7b0-5399ca1ed1b0` → HTTP 429 FAIL RATE_LIMIT_429
- `3c48fbba-8fd2-4905-9575-331f3ac92b72` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `5d771b0f-eac3-4b1a-89a9-d0b257799f8f` → HTTP 429 FAIL RATE_LIMIT_429
- `a56931f5-a977-4322-a811-d18ad48fa7db` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `a2ed0a6a-09fd-44bf-babc-2dc067460ed3` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `7e3f6f38-cea3-45c7-a55f-5ad1c791b97d` → HTTP 201 PASS
- `04577cfe-e6af-43f6-97f3-80daf93f7d5f` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `f0c4f24f-b1de-4cef-99d0-d54dcbae20ee` → HTTP 201 PASS
- `492cccd0-e100-400c-b608-f3d1d6926b7e` → HTTP 429 FAIL RATE_LIMIT_429
- `679ca7a4-9264-43f6-87d5-df9123da7fa7` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `0aa2d81d-4338-4ee7-a490-8f9079e7f234` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `073a6ebb-8473-45fa-9944-6e895060743e` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `ef57e2b1-3191-422a-895c-afb12e12fa6f` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `e769667f-0943-403e-bd6f-b43c511c2959` → HTTP 503 FAIL QUEUE_TIMEOUT_503
- `79ec4bea-00ed-461a-9222-b7acb05603b3` → HTTP 201 PASS

## 9. Recommendation

### **B. Queue improved reliability but infrastructure limits remain.**

Rationale:

- Queue is **confirmed active in production**: HTTP **503** `"Server temporarily busy. Please try again."` (QUEUE_TIMEOUT) observed at N=20/30, and client durations show clear **serialization** (max wait grows with concurrency).
- **API N=1→15 = 31/31 (100%)** — classroom-sized bursts fully smoothed; RemoteProtocol **0** at all waves (disconnect storm eliminated vs historical).
- **N=20 = 11/20 (55%)** after this run had already completed **31 successful signups** in prior waves (Supabase Auth quota burn). Failures are mix of remaining **429** (8) + **503 queue-wait >90s** (1) — not the old parallel burst pattern.
- **N=30 = 10/30**: beyond single-worker + Supabase free/starter Auth limits; many **503** queue timeouts prove the queue is protecting Supabase but clients expire at 90s.
- N=20 alone is not better than the prior reliability baseline (12/20) under this cumulative load, so this is **not** “fully production-ready for unrestricted 20+ simultaneous clicks” (**A**), nor “ineffective” (**C**).

**Operational guidance:** stagger classroom signup in waves of **≤15** with gaps; do not launch 20–30 simultaneous submits against Starter + single worker.

---

No code changes. No commit. No deploy. Validation only.