# Capacity Threshold Report

- **Generated:** 2026-07-12T19:21:53.258Z
- **Environment:** production
- **BASE_URL:** https://mha-sigma.vercel.app
- **API_URL:** https://mha-4.onrender.com/api/v1
- **Start / Step / Max:** 20 / 5 / 20
- **Avg duration stop:** disabled

## Threshold Summary

| Metric | Value |
|---|---|
| Maximum successful concurrency | n/a |
| First failing concurrency | 20 |
| Stop reason | ONE_OR_MORE_SIGNUPS_FAILED |
| Likely cause | Render |

## Waves

### Concurrency 20

| Metric | Value |
|---|---|
| Successful users | 6 |
| Failed users | 14 |
| Success rate | 30.0% |
| Average duration (ms) | 50183 |
| Median duration (ms) | 60079 |
| P95 duration (ms) | 64031 |
| Fastest (ms) | 5871 |
| Slowest (ms) | 74207 |
| Stop reason | ONE_OR_MORE_SIGNUPS_FAILED |

#### Failure Classification

| Class | Count |
|---|---|
| TIMEOUT | 14 |

#### Per-user results

| # | Email | Username | HTTP | Request ID | Duration | Pass | Class | Reason | Screenshot | Trace | Video |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | student.20260712T191926961.mye8305@example.com | student_20260712t191926961_if472 | n/a | signup-a1e6c4e8-d3f8-4416-862e-1df914a76ad5 | 60042 | FAIL | TIMEOUT | page.waitForResponse: Timeout 60000ms exceeded while waiting for event "response" | - | C:\Users\Shreyanshu\MHA\tests\artifacts\signup-signup.adaptive-Sig-625f1-ncy-until-first-degradation-chromium | tests/artifacts/videos |
| 2 | student.20260712T191926962.fdb9249@example.com | student_20260712t191926962_uk547 | n/a | signup-dd4c6425-f874-4037-a963-a34be02907c7 | 60116 | FAIL | TIMEOUT | page.waitForResponse: Timeout 60000ms exceeded while waiting for event "response" | - | C:\Users\Shreyanshu\MHA\tests\artifacts\signup-signup.adaptive-Sig-625f1-ncy-until-first-degradation-chromium | tests/artifacts/videos |
| 3 | student.20260712T191926962.oxn4991@example.com | student_20260712t191926962_fi705 | 201 | d6aafd74-f1c6-4c87-991b-fb1823d66131 | 55699 | PASS | - | - | - | - | - |
| 4 | student.20260712T191926962.rhn0565@example.com | student_20260712t191926962_zy028 | n/a | signup-509bd9b9-28cf-4576-b7f8-78f4934155aa | 60185 | FAIL | TIMEOUT | page.waitForResponse: Timeout 60000ms exceeded while waiting for event "response" | - | C:\Users\Shreyanshu\MHA\tests\artifacts\signup-signup.adaptive-Sig-625f1-ncy-until-first-degradation-chromium | tests/artifacts/videos |
| 5 | student.20260712T191926962.vhl0708@example.com | student_20260712t191926962_ed263 | 201 | f47dcc2f-3630-4f15-9e5d-eaf8b85fb379 | 47613 | PASS | - | - | - | - | - |
| 6 | student.20260712T191926962.vfo4332@example.com | student_20260712t191926962_du482 | 201 | 2888c391-511f-48d9-b0dc-2c6bb3560b7f | 5871 | PASS | - | - | - | - | - |
| 7 | student.20260712T191926962.yoz1370@example.com | student_20260712t191926962_wl941 | 429 | a31c8e64-bb09-41df-a62b-570b40d69c9c | 64031 | FAIL | TIMEOUT | locator.textContent: Timeout 20000ms exceeded.
Call log:
[2m  - waiting for locator('p.text-red-600')[22m
 | tests\screenshots\20260712T192053992_signup_fail_student_7.png | C:\Users\Shreyanshu\MHA\tests\artifacts\signup-signup.adaptive-Sig-625f1-ncy-until-first-degradation-chromium | tests/artifacts/videos |
| 8 | student.20260712T191926962.pjm7823@example.com | student_20260712t191926962_iu943 | 201 | 7d87b086-3955-46b8-b591-f0e8f0b02994 | 16178 | PASS | - | - | - | - | - |
| 9 | student.20260712T191926962.rsm7681@example.com | student_20260712t191926962_wv783 | 429 | 9273936c-6bfc-4adf-97b5-5d2e306ce170 | 34983 | FAIL | TIMEOUT | locator.textContent: Timeout 20000ms exceeded.
Call log:
[2m  - waiting for locator('p.text-red-600')[22m
 | tests\screenshots\20260712T192024958_signup_fail_student_9.png | C:\Users\Shreyanshu\MHA\tests\artifacts\signup-signup.adaptive-Sig-625f1-ncy-until-first-degradation-chromium | tests/artifacts/videos |
| 10 | student.20260712T191926962.tnn9319@example.com | student_20260712t191926962_vy746 | n/a | signup-b88fb654-a4ba-438f-8db0-39f541304e4f | 60208 | FAIL | TIMEOUT | page.waitForResponse: Timeout 60000ms exceeded while waiting for event "response" | - | C:\Users\Shreyanshu\MHA\tests\artifacts\signup-signup.adaptive-Sig-625f1-ncy-until-first-degradation-chromium | tests/artifacts/videos |
| 11 | student.20260712T191926962.awt9240@example.com | student_20260712t191926962_de609 | n/a | signup-b8f709e6-e6f9-4592-9b35-bddbb44e561c | 60247 | FAIL | TIMEOUT | page.waitForResponse: Timeout 60000ms exceeded while waiting for event "response" | tests\screenshots\20260712T192050235_signup_fail_student_11.png | C:\Users\Shreyanshu\MHA\tests\artifacts\signup-signup.adaptive-Sig-625f1-ncy-until-first-degradation-chromium | tests/artifacts/videos |
| 12 | student.20260712T191926962.dgd9615@example.com | student_20260712t191926962_da004 | n/a | signup-7cb978d6-bd71-4922-8d1c-c47bbb12ad7f | 60311 | FAIL | TIMEOUT | page.waitForResponse: Timeout 60000ms exceeded while waiting for event "response" | - | C:\Users\Shreyanshu\MHA\tests\artifacts\signup-signup.adaptive-Sig-625f1-ncy-until-first-degradation-chromium | tests/artifacts/videos |
| 13 | student.20260712T191926962.fzz8757@example.com | student_20260712t191926962_rv984 | n/a | signup-e1eed37f-f776-47c9-bdd9-913d825d1750 | 60346 | FAIL | TIMEOUT | page.waitForResponse: Timeout 60000ms exceeded while waiting for event "response" | tests\screenshots\20260712T192050346_signup_fail_student_13.png | C:\Users\Shreyanshu\MHA\tests\artifacts\signup-signup.adaptive-Sig-625f1-ncy-until-first-degradation-chromium | tests/artifacts/videos |
| 14 | student.20260712T191926962.thw0419@example.com | student_20260712t191926962_sw565 | 429 | b90d895a-1247-4df4-9d48-db45b929d456 | 54882 | FAIL | TIMEOUT | locator.textContent: Timeout 20000ms exceeded.
Call log:
[2m  - waiting for locator('p.text-red-600')[22m
 | tests\screenshots\20260712T192044887_signup_fail_student_14.png | C:\Users\Shreyanshu\MHA\tests\artifacts\signup-signup.adaptive-Sig-625f1-ncy-until-first-degradation-chromium | tests/artifacts/videos |
| 15 | student.20260712T191926962.ajb2379@example.com | student_20260712t191926962_kw329 | 429 | f00e1374-739f-4bdc-8057-1ed37b38dd9e | 44117 | FAIL | TIMEOUT | locator.textContent: Timeout 20000ms exceeded.
Call log:
[2m  - waiting for locator('p.text-red-600')[22m
 | tests\screenshots\20260712T192034128_signup_fail_student_15.png | C:\Users\Shreyanshu\MHA\tests\artifacts\signup-signup.adaptive-Sig-625f1-ncy-until-first-degradation-chromium | tests/artifacts/videos |
| 16 | student.20260712T191926963.fmp4697@example.com | student_20260712t191926963_wb616 | n/a | signup-c34c574a-46cb-4940-ba34-666422dc4fe6 | 60382 | FAIL | TIMEOUT | page.waitForResponse: Timeout 60000ms exceeded while waiting for event "response" | - | C:\Users\Shreyanshu\MHA\tests\artifacts\signup-signup.adaptive-Sig-625f1-ncy-until-first-degradation-chromium | tests/artifacts/videos |
| 17 | student.20260712T191926963.ogt2246@example.com | student_20260712t191926963_nm386 | n/a | signup-611f1fac-7d36-408c-8a1b-2cba4fa2891e | 60432 | FAIL | TIMEOUT | page.waitForResponse: Timeout 60000ms exceeded while waiting for event "response" | tests\screenshots\20260712T192050457_signup_fail_student_17.png | C:\Users\Shreyanshu\MHA\tests\artifacts\signup-signup.adaptive-Sig-625f1-ncy-until-first-degradation-chromium | tests/artifacts/videos |
| 18 | student.20260712T191926963.pcz4019@example.com | student_20260712t191926963_pf282 | 429 | 507d1d59-aba5-4d16-b4be-2e17f4eb122e | 74207 | FAIL | TIMEOUT | locator.textContent: Timeout 20000ms exceeded.
Call log:
[2m  - waiting for locator('p.text-red-600')[22m
 | tests\screenshots\20260712T192104241_signup_fail_student_18.png | C:\Users\Shreyanshu\MHA\tests\artifacts\signup-signup.adaptive-Sig-625f1-ncy-until-first-degradation-chromium | tests/artifacts/videos |
| 19 | student.20260712T191926963.awn9486@example.com | student_20260712t191926963_mp687 | 201 | 5999af2d-7e7d-49f3-8ca5-4e27029766bf | 27702 | PASS | - | - | - | - | - |
| 20 | student.20260712T191926963.clz8913@example.com | student_20260712t191926963_gt216 | 201 | fb119060-f48a-4eee-9427-6098fa4b3dec | 36111 | PASS | - | - | - | - | - |

#### HTTP statuses

- `null`
- `201`
- `429`

#### Request IDs

- #1: `signup-a1e6c4e8-d3f8-4416-862e-1df914a76ad5`
- #2: `signup-dd4c6425-f874-4037-a963-a34be02907c7`
- #3: `d6aafd74-f1c6-4c87-991b-fb1823d66131`
- #4: `signup-509bd9b9-28cf-4576-b7f8-78f4934155aa`
- #5: `f47dcc2f-3630-4f15-9e5d-eaf8b85fb379`
- #6: `2888c391-511f-48d9-b0dc-2c6bb3560b7f`
- #7: `a31c8e64-bb09-41df-a62b-570b40d69c9c`
- #8: `7d87b086-3955-46b8-b591-f0e8f0b02994`
- #9: `9273936c-6bfc-4adf-97b5-5d2e306ce170`
- #10: `signup-b88fb654-a4ba-438f-8db0-39f541304e4f`
- #11: `signup-b8f709e6-e6f9-4592-9b35-bddbb44e561c`
- #12: `signup-7cb978d6-bd71-4922-8d1c-c47bbb12ad7f`
- #13: `signup-e1eed37f-f776-47c9-bdd9-913d825d1750`
- #14: `b90d895a-1247-4df4-9d48-db45b929d456`
- #15: `f00e1374-739f-4bdc-8057-1ed37b38dd9e`
- #16: `signup-c34c574a-46cb-4940-ba34-666422dc4fe6`
- #17: `signup-611f1fac-7d36-408c-8a1b-2cba4fa2891e`
- #18: `507d1d59-aba5-4d16-b4be-2e17f4eb122e`
- #19: `5999af2d-7e7d-49f3-8ca5-4e27029766bf`
- #20: `fb119060-f48a-4eee-9427-6098fa4b3dec`

#### Failed user console excerpts

**#1 student.20260712T191926961.mye8305@example.com**

- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:06.264Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_BUTTON_CLICKED","stage":"UI","request_id":null}`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:06.288Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_LOADING_STARTED","stage":"UI","request_id":"c8ef2938-e67d-49d2-bb88-d8a12f14d234","email_mask":"s***@example`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:06.289Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_UI_START","stage":"UI_START","request_id":"c8ef2938-e67d-49d2-bb88-d8a12f14d234","email_mask":"s***@example.`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:06.289Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_UI_VALIDATION_OK","stage":"VALIDATION","request_id":"c8ef2938-e67d-49d2-bb88-d8a12f14d234","email_mask":"s**`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:06.290Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_API_REQUEST","stage":"API_REQUEST_SENT","request_id":"c8ef2938-e67d-49d2-bb88-d8a12f14d234"}`

**#2 student.20260712T191926962.fdb9249@example.com**

- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:05.253Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.4,"rtt":0,"saveData":false},"event":"SIGNUP_BUTTON_CLICKED","stage":"UI","request_id":null}`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:05.279Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.4,"rtt":0,"saveData":false},"event":"SIGNUP_LOADING_STARTED","stage":"UI","request_id":"65df981a-9e61-475b-b982-d0bc6349e052","email_mask":"s***@exampl`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:05.279Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.4,"rtt":0,"saveData":false},"event":"SIGNUP_UI_START","stage":"UI_START","request_id":"65df981a-9e61-475b-b982-d0bc6349e052","email_mask":"s***@example`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:05.279Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.4,"rtt":0,"saveData":false},"event":"SIGNUP_UI_VALIDATION_OK","stage":"VALIDATION","request_id":"65df981a-9e61-475b-b982-d0bc6349e052","email_mask":"s*`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:05.281Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.4,"rtt":0,"saveData":false},"event":"SIGNUP_API_REQUEST","stage":"API_REQUEST_SENT","request_id":"65df981a-9e61-475b-b982-d0bc6349e052"}`

**#4 student.20260712T191926962.rhn0565@example.com**

- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:04.705Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.4,"rtt":0,"saveData":false},"event":"SIGNUP_UI_VALIDATION_OK","stage":"VALIDATION","request_id":"5e9fb8ec-dfcd-4515-9f1c-bd363d762e68","email_mask":"s*`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:04.705Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.4,"rtt":0,"saveData":false},"event":"SIGNUP_API_REQUEST","stage":"API_REQUEST_SENT","request_id":"5e9fb8ec-dfcd-4515-9f1c-bd363d762e68"}`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:21:01.057Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.4,"rtt":0,"saveData":false},"event":"SIGNUP_API_RESPONSE","stage":"API_RESPONSE_RECEIVED","request_id":"5e9fb8ec-dfcd-4515-9f1c-bd363d762e68","duration`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:21:01.058Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.4,"rtt":0,"saveData":false},"event":"SIGNUP_UI_SUCCESS","stage":"UI_SUCCESS","request_id":"5e9fb8ec-dfcd-4515-9f1c-bd363d762e68","email_mask":"s***@exa`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:21:01.060Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.4,"rtt":0,"saveData":false},"event":"SIGNUP_LOADING_FINISHED","stage":"UI","request_id":"5e9fb8ec-dfcd-4515-9f1c-bd363d762e68","email_mask":"s***@examp`

**#7 student.20260712T191926962.yoz1370@example.com**

- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:04.112Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.4,"rtt":0,"saveData":false},"event":"SIGNUP_UI_VALIDATION_OK","stage":"VALIDATION","request_id":"a31c8e64-bb09-41df-a62b-570b40d69c9c","email_mask":"s*`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:04.113Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.4,"rtt":0,"saveData":false},"event":"SIGNUP_API_REQUEST","stage":"API_REQUEST_SENT","request_id":"a31c8e64-bb09-41df-a62b-570b40d69c9c"}`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:33.435Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.4,"rtt":0,"saveData":false},"event":"SIGNUP_API_ERROR","stage":"API_RESPONSE_RECEIVED","request_id":"a31c8e64-bb09-41df-a62b-570b40d69c9c","duration_ms`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:33.435Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.4,"rtt":0,"saveData":false},"event":"SIGNUP_RETRY","stage":"UI_RETRY","request_id":"a31c8e64-bb09-41df-a62b-570b40d69c9c","attempt":1,"delay_ms":1000,"`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:34.443Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.4,"rtt":0,"saveData":false},"event":"SIGNUP_API_REQUEST","stage":"API_REQUEST_SENT","request_id":"a31c8e64-bb09-41df-a62b-570b40d69c9c"}`

**#9 student.20260712T191926962.rsm7681@example.com**

- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:19:56.724Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_UI_VALIDATION_OK","stage":"VALIDATION","request_id":"9273936c-6bfc-4adf-97b5-5d2e306ce170","email_mask":"s**`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:19:56.725Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_API_REQUEST","stage":"API_REQUEST_SENT","request_id":"9273936c-6bfc-4adf-97b5-5d2e306ce170"}`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:04.321Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_API_ERROR","stage":"API_RESPONSE_RECEIVED","request_id":"9273936c-6bfc-4adf-97b5-5d2e306ce170","duration_ms"`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:04.322Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_RETRY","stage":"UI_RETRY","request_id":"9273936c-6bfc-4adf-97b5-5d2e306ce170","attempt":1,"delay_ms":1000,"m`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:05.332Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_API_REQUEST","stage":"API_REQUEST_SENT","request_id":"9273936c-6bfc-4adf-97b5-5d2e306ce170"}`

**#10 student.20260712T191926962.tnn9319@example.com**

- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:04.968Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_BUTTON_CLICKED","stage":"UI","request_id":null}`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:04.993Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_LOADING_STARTED","stage":"UI","request_id":"65427e6c-ebaa-44f5-bf8b-1afbe7937d96","email_mask":"s***@example`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:04.993Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_UI_START","stage":"UI_START","request_id":"65427e6c-ebaa-44f5-bf8b-1afbe7937d96","email_mask":"s***@example.`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:04.993Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_UI_VALIDATION_OK","stage":"VALIDATION","request_id":"65427e6c-ebaa-44f5-bf8b-1afbe7937d96","email_mask":"s**`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:04.994Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_API_REQUEST","stage":"API_REQUEST_SENT","request_id":"65427e6c-ebaa-44f5-bf8b-1afbe7937d96"}`

**#11 student.20260712T191926962.awt9240@example.com**

- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:04.562Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_UI_VALIDATION_OK","stage":"VALIDATION","request_id":"98851abb-5886-482f-b747-dd63afd0194b","email_mask":"s**`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:04.562Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_API_REQUEST","stage":"API_REQUEST_SENT","request_id":"98851abb-5886-482f-b747-dd63afd0194b"}`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:53.408Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_API_ERROR","stage":"API_RESPONSE_RECEIVED","request_id":"98851abb-5886-482f-b747-dd63afd0194b","duration_ms"`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:53.408Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_RETRY","stage":"UI_RETRY","request_id":"98851abb-5886-482f-b747-dd63afd0194b","attempt":1,"delay_ms":1000,"m`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:21:00.710Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_API_REQUEST","stage":"API_REQUEST_SENT","request_id":"98851abb-5886-482f-b747-dd63afd0194b"}`

**#12 student.20260712T191926962.dgd9615@example.com**

- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:05.682Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.5,"rtt":0,"saveData":false},"event":"SIGNUP_BUTTON_CLICKED","stage":"UI","request_id":null}`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:05.708Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.5,"rtt":0,"saveData":false},"event":"SIGNUP_LOADING_STARTED","stage":"UI","request_id":"e86fc266-b44b-4dcb-acff-bcf700ec49b8","email_mask":"s***@exampl`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:05.709Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.5,"rtt":0,"saveData":false},"event":"SIGNUP_UI_START","stage":"UI_START","request_id":"e86fc266-b44b-4dcb-acff-bcf700ec49b8","email_mask":"s***@example`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:05.709Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.5,"rtt":0,"saveData":false},"event":"SIGNUP_UI_VALIDATION_OK","stage":"VALIDATION","request_id":"e86fc266-b44b-4dcb-acff-bcf700ec49b8","email_mask":"s*`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:05.710Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.5,"rtt":0,"saveData":false},"event":"SIGNUP_API_REQUEST","stage":"API_REQUEST_SENT","request_id":"e86fc266-b44b-4dcb-acff-bcf700ec49b8"}`

**#13 student.20260712T191926962.fzz8757@example.com**

- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:06.263Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.4,"rtt":0,"saveData":false},"event":"SIGNUP_BUTTON_CLICKED","stage":"UI","request_id":null}`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:06.287Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.4,"rtt":0,"saveData":false},"event":"SIGNUP_LOADING_STARTED","stage":"UI","request_id":"23ac17b7-feae-4d88-8f3f-dd3cfbf684e0","email_mask":"s***@exampl`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:06.288Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.4,"rtt":0,"saveData":false},"event":"SIGNUP_UI_START","stage":"UI_START","request_id":"23ac17b7-feae-4d88-8f3f-dd3cfbf684e0","email_mask":"s***@example`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:06.288Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.4,"rtt":0,"saveData":false},"event":"SIGNUP_UI_VALIDATION_OK","stage":"VALIDATION","request_id":"23ac17b7-feae-4d88-8f3f-dd3cfbf684e0","email_mask":"s*`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:06.289Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.4,"rtt":0,"saveData":false},"event":"SIGNUP_API_REQUEST","stage":"API_REQUEST_SENT","request_id":"23ac17b7-feae-4d88-8f3f-dd3cfbf684e0"}`

**#14 student.20260712T191926962.thw0419@example.com**

- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:00.501Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_UI_VALIDATION_OK","stage":"VALIDATION","request_id":"b90d895a-1247-4df4-9d48-db45b929d456","email_mask":"s**`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:00.504Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_API_REQUEST","stage":"API_REQUEST_SENT","request_id":"b90d895a-1247-4df4-9d48-db45b929d456"}`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:24.308Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_API_ERROR","stage":"API_RESPONSE_RECEIVED","request_id":"b90d895a-1247-4df4-9d48-db45b929d456","duration_ms"`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:24.308Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_RETRY","stage":"UI_RETRY","request_id":"b90d895a-1247-4df4-9d48-db45b929d456","attempt":1,"delay_ms":1000,"m`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:25.316Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_API_REQUEST","stage":"API_REQUEST_SENT","request_id":"b90d895a-1247-4df4-9d48-db45b929d456"}`

**#15 student.20260712T191926962.ajb2379@example.com**

- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:19:57.074Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_UI_VALIDATION_OK","stage":"VALIDATION","request_id":"f00e1374-739f-4bdc-8057-1ed37b38dd9e","email_mask":"s**`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:19:57.074Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_API_REQUEST","stage":"API_REQUEST_SENT","request_id":"f00e1374-739f-4bdc-8057-1ed37b38dd9e"}`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:13.475Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_API_ERROR","stage":"API_RESPONSE_RECEIVED","request_id":"f00e1374-739f-4bdc-8057-1ed37b38dd9e","duration_ms"`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:13.476Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_RETRY","stage":"UI_RETRY","request_id":"f00e1374-739f-4bdc-8057-1ed37b38dd9e","attempt":1,"delay_ms":1000,"m`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:14.480Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_API_REQUEST","stage":"API_REQUEST_SENT","request_id":"f00e1374-739f-4bdc-8057-1ed37b38dd9e"}`

**#16 student.20260712T191926963.fmp4697@example.com**

- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:05.543Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.8,"rtt":0,"saveData":false},"event":"SIGNUP_BUTTON_CLICKED","stage":"UI","request_id":null}`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:05.567Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.8,"rtt":0,"saveData":false},"event":"SIGNUP_LOADING_STARTED","stage":"UI","request_id":"5be611b5-d2e7-4250-b366-ef1fa9361755","email_mask":"s***@exampl`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:05.567Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.8,"rtt":0,"saveData":false},"event":"SIGNUP_UI_START","stage":"UI_START","request_id":"5be611b5-d2e7-4250-b366-ef1fa9361755","email_mask":"s***@example`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:05.568Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.8,"rtt":0,"saveData":false},"event":"SIGNUP_UI_VALIDATION_OK","stage":"VALIDATION","request_id":"5be611b5-d2e7-4250-b366-ef1fa9361755","email_mask":"s*`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:05.568Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.8,"rtt":0,"saveData":false},"event":"SIGNUP_API_REQUEST","stage":"API_REQUEST_SENT","request_id":"5be611b5-d2e7-4250-b366-ef1fa9361755"}`

**#17 student.20260712T191926963.ogt2246@example.com**

- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:04.851Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_UI_VALIDATION_OK","stage":"VALIDATION","request_id":"c8d2ca30-d2a9-4a90-8cc1-9632c8e7c128","email_mask":"s**`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:04.851Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_API_REQUEST","stage":"API_REQUEST_SENT","request_id":"c8d2ca30-d2a9-4a90-8cc1-9632c8e7c128"}`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:21:04.207Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_API_ERROR","stage":"API_RESPONSE_RECEIVED","request_id":"c8d2ca30-d2a9-4a90-8cc1-9632c8e7c128","duration_ms"`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:21:04.208Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_RETRY","stage":"UI_RETRY","request_id":"c8d2ca30-d2a9-4a90-8cc1-9632c8e7c128","attempt":1,"delay_ms":1000,"m`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:21:05.218Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_API_REQUEST","stage":"API_REQUEST_SENT","request_id":"c8d2ca30-d2a9-4a90-8cc1-9632c8e7c128"}`

**#18 student.20260712T191926963.pcz4019@example.com**

- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:04.258Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.3,"rtt":0,"saveData":false},"event":"SIGNUP_UI_VALIDATION_OK","stage":"VALIDATION","request_id":"507d1d59-aba5-4d16-b4be-2e17f4eb122e","email_mask":"s*`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:04.259Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.3,"rtt":0,"saveData":false},"event":"SIGNUP_API_REQUEST","stage":"API_REQUEST_SENT","request_id":"507d1d59-aba5-4d16-b4be-2e17f4eb122e"}`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:43.910Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.3,"rtt":0,"saveData":false},"event":"SIGNUP_API_ERROR","stage":"API_RESPONSE_RECEIVED","request_id":"507d1d59-aba5-4d16-b4be-2e17f4eb122e","duration_ms`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:43.910Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.3,"rtt":0,"saveData":false},"event":"SIGNUP_RETRY","stage":"UI_RETRY","request_id":"507d1d59-aba5-4d16-b4be-2e17f4eb122e","attempt":1,"delay_ms":1000,"`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T19:20:44.913Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.3,"rtt":0,"saveData":false},"event":"SIGNUP_API_REQUEST","stage":"API_REQUEST_SENT","request_id":"507d1d59-aba5-4d16-b4be-2e17f4eb122e"}`

#### Failed user network excerpts

**#1**

- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-

**#2**

- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-

**#4**

- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=201 failure=-

**#7**

- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=429 failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-

**#9**

- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=429 failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-

**#10**

- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-

**#11**

- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=429 failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-

**#12**

- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-

**#13**

- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-

**#14**

- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=429 failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-

**#15**

- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=429 failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-

**#16**

- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-

**#17**

- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=429 failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-

**#18**

- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=429 failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-

## Failed Request IDs (stopping wave)

- `signup-a1e6c4e8-d3f8-4416-862e-1df914a76ad5`
- `signup-dd4c6425-f874-4037-a963-a34be02907c7`
- `signup-509bd9b9-28cf-4576-b7f8-78f4934155aa`
- `a31c8e64-bb09-41df-a62b-570b40d69c9c`
- `9273936c-6bfc-4adf-97b5-5d2e306ce170`
- `signup-b88fb654-a4ba-438f-8db0-39f541304e4f`
- `signup-b8f709e6-e6f9-4592-9b35-bddbb44e561c`
- `signup-7cb978d6-bd71-4922-8d1c-c47bbb12ad7f`
- `signup-e1eed37f-f776-47c9-bdd9-913d825d1750`
- `b90d895a-1247-4df4-9d48-db45b929d456`
- `f00e1374-739f-4bdc-8057-1ed37b38dd9e`
- `signup-c34c574a-46cb-4940-ba34-666422dc4fe6`
- `signup-611f1fac-7d36-408c-8a1b-2cba4fa2891e`
- `507d1d59-aba5-4d16-b4be-2e17f4eb122e`

## Root Cause Grouping (stopping wave)

### AUTH_FAILED

_None._

### PROFILE_FAILED

_None._

### HTTP_ERROR

_None._

### NETWORK_ERROR

_None._

### TIMEOUT

- student.20260712T191926961.mye8305@example.com (signup-a1e6c4e8-d3f8-4416-862e-1df914a76ad5)
- student.20260712T191926962.fdb9249@example.com (signup-dd4c6425-f874-4037-a963-a34be02907c7)
- student.20260712T191926962.rhn0565@example.com (signup-509bd9b9-28cf-4576-b7f8-78f4934155aa)
- student.20260712T191926962.yoz1370@example.com (a31c8e64-bb09-41df-a62b-570b40d69c9c)
- student.20260712T191926962.rsm7681@example.com (9273936c-6bfc-4adf-97b5-5d2e306ce170)
- student.20260712T191926962.tnn9319@example.com (signup-b88fb654-a4ba-438f-8db0-39f541304e4f)
- student.20260712T191926962.awt9240@example.com (signup-b8f709e6-e6f9-4592-9b35-bddbb44e561c)
- student.20260712T191926962.dgd9615@example.com (signup-7cb978d6-bd71-4922-8d1c-c47bbb12ad7f)
- student.20260712T191926962.fzz8757@example.com (signup-e1eed37f-f776-47c9-bdd9-913d825d1750)
- student.20260712T191926962.thw0419@example.com (b90d895a-1247-4df4-9d48-db45b929d456)
- student.20260712T191926962.ajb2379@example.com (f00e1374-739f-4bdc-8057-1ed37b38dd9e)
- student.20260712T191926963.fmp4697@example.com (signup-c34c574a-46cb-4940-ba34-666422dc4fe6)
- student.20260712T191926963.ogt2246@example.com (signup-611f1fac-7d36-408c-8a1b-2cba4fa2891e)
- student.20260712T191926963.pcz4019@example.com (507d1d59-aba5-4d16-b4be-2e17f4eb122e)

### UNKNOWN

_None._

## Recommendation

Likely cause label: **Render**.

Full machine-readable evidence (including complete console/network logs): `tests/reports/Concurrency_Threshold_Report.json`.
