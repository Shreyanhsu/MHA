# Capacity Threshold Report

- **Generated:** 2026-07-12T17:42:32.030Z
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
| Successful users | 11 |
| Failed users | 9 |
| Success rate | 55.0% |
| Average duration (ms) | 15850 |
| Median duration (ms) | 7663 |
| P95 duration (ms) | 31012 |
| Fastest (ms) | 2066 |
| Slowest (ms) | 31366 |
| Stop reason | ONE_OR_MORE_SIGNUPS_FAILED |

#### Failure Classification

| Class | Count |
|---|---|
| TIMEOUT | 9 |

#### Per-user results

| # | Email | Username | HTTP | Request ID | Duration | Pass | Class | Reason | Screenshot | Trace | Video |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | student.20260712T174134681.jwf9355@example.com | student_20260712t174134681_jn688 | 201 | ba8d36c1-06ee-4ec4-82fe-f710e9dae96d | 11240 | PASS | - | - | - | - | - |
| 2 | student.20260712T174134681.aff3573@example.com | student_20260712t174134681_ux055 | 201 | 55e69424-a0bb-4201-bf12-053edb2518fe | 2285 | PASS | - | - | - | - | - |
| 3 | student.20260712T174134681.apa3879@example.com | student_20260712t174134681_fu955 | 429 | df487548-c41a-4108-8b18-b32e952d5d8f | 31366 | FAIL | TIMEOUT | locator.textContent: Timeout 20000ms exceeded.
Call log:
[2m  - waiting for locator('p.text-red-600')[22m
 | tests\screenshots\20260712T174212370_signup_fail_student_3.png | C:\Users\Shreyanshu\MHA\tests\artifacts\signup-signup.adaptive-Sig-625f1-ncy-until-first-degradation-chromium | tests/artifacts/videos |
| 4 | student.20260712T174134681.jnk4273@example.com | student_20260712t174134681_vq468 | 201 | 4954c99a-f9c4-4efe-aaa6-15ebafdbc476 | 3993 | PASS | - | - | - | - | - |
| 5 | student.20260712T174134681.wdo1387@example.com | student_20260712t174134681_mn734 | 201 | 5c7b3a72-1eb3-427b-a42a-f3f2003f6684 | 2066 | PASS | - | - | - | - | - |
| 6 | student.20260712T174134681.zbe5675@example.com | student_20260712t174134681_ek330 | 201 | 7eada0cf-b8ec-406f-8949-77a603227fd5 | 4086 | PASS | - | - | - | - | - |
| 7 | student.20260712T174134681.lnq7959@example.com | student_20260712t174134681_qq593 | 201 | e119a06d-9551-44cf-9576-0d3f05d1a8e9 | 2287 | PASS | - | - | - | - | - |
| 8 | student.20260712T174134681.zjh1834@example.com | student_20260712t174134681_rk772 | 201 | 5ad31261-2631-43f0-a4c8-826d9e55ae75 | 4083 | PASS | - | - | - | - | - |
| 9 | student.20260712T174134681.tpy1455@example.com | student_20260712t174134681_eg231 | 201 | da8b8016-11a0-4d66-8e4e-5e9b38238ccb | 2262 | PASS | - | - | - | - | - |
| 10 | student.20260712T174134681.fre3749@example.com | student_20260712t174134681_nt374 | 429 | 47cd7c31-e13e-40e6-a876-c10c27f7d84c | 30508 | FAIL | TIMEOUT | locator.textContent: Timeout 20000ms exceeded.
Call log:
[2m  - waiting for locator('p.text-red-600')[22m
 | tests\screenshots\20260712T174211529_signup_fail_student_10.png | C:\Users\Shreyanshu\MHA\tests\artifacts\signup-signup.adaptive-Sig-625f1-ncy-until-first-degradation-chromium | tests/artifacts/videos |
| 11 | student.20260712T174134681.ady7569@example.com | student_20260712t174134681_vd454 | 429 | b14450ef-19d5-4267-854a-f400309360cb | 30432 | FAIL | TIMEOUT | locator.textContent: Timeout 20000ms exceeded.
Call log:
[2m  - waiting for locator('p.text-red-600')[22m
 | tests\screenshots\20260712T174211455_signup_fail_student_11.png | C:\Users\Shreyanshu\MHA\tests\artifacts\signup-signup.adaptive-Sig-625f1-ncy-until-first-degradation-chromium | tests/artifacts/videos |
| 12 | student.20260712T174134681.fyj0692@example.com | student_20260712t174134681_on207 | 201 | aa2fb3a5-0568-40e8-a972-f2b8f9d1dda6 | 2653 | PASS | - | - | - | - | - |
| 13 | student.20260712T174134682.vbl7198@example.com | student_20260712t174134682_cy200 | 429 | 81f61fbb-c5f1-41e7-b033-f3f237db7e2b | 30630 | FAIL | TIMEOUT | locator.textContent: Timeout 20000ms exceeded.
Call log:
[2m  - waiting for locator('p.text-red-600')[22m
 | tests\screenshots\20260712T174211657_signup_fail_student_13.png | C:\Users\Shreyanshu\MHA\tests\artifacts\signup-signup.adaptive-Sig-625f1-ncy-until-first-degradation-chromium | tests/artifacts/videos |
| 14 | student.20260712T174134682.eun2607@example.com | student_20260712t174134682_hv108 | 201 | 6491b567-34f2-4647-b8bf-fb0de4ed721b | 4074 | PASS | - | - | - | - | - |
| 15 | student.20260712T174134682.pwc4291@example.com | student_20260712t174134682_qo959 | 429 | b145e66c-9631-402f-9353-0f41fd0740e7 | 30673 | FAIL | TIMEOUT | locator.textContent: Timeout 20000ms exceeded.
Call log:
[2m  - waiting for locator('p.text-red-600')[22m
 | tests\screenshots\20260712T174211705_signup_fail_student_15.png | C:\Users\Shreyanshu\MHA\tests\artifacts\signup-signup.adaptive-Sig-625f1-ncy-until-first-degradation-chromium | tests/artifacts/videos |
| 16 | student.20260712T174134682.gka5576@example.com | student_20260712t174134682_og103 | 201 | 25625d23-695f-4751-bce7-f70b43357ca2 | 2807 | PASS | - | - | - | - | - |
| 17 | student.20260712T174134682.xeq2711@example.com | student_20260712t174134682_di111 | 429 | b536f7b5-861e-4ad6-897c-374f303cf003 | 30481 | FAIL | TIMEOUT | locator.textContent: Timeout 20000ms exceeded.
Call log:
[2m  - waiting for locator('p.text-red-600')[22m
 | tests\screenshots\20260712T174211516_signup_fail_student_17.png | C:\Users\Shreyanshu\MHA\tests\artifacts\signup-signup.adaptive-Sig-625f1-ncy-until-first-degradation-chromium | tests/artifacts/videos |
| 18 | student.20260712T174134682.vpp0808@example.com | student_20260712t174134682_rh513 | 429 | 9e8d0e10-c5a2-4320-924e-c7a081ada1d8 | 31012 | FAIL | TIMEOUT | locator.textContent: Timeout 20000ms exceeded.
Call log:
[2m  - waiting for locator('p.text-red-600')[22m
 | tests\screenshots\20260712T174212048_signup_fail_student_18.png | C:\Users\Shreyanshu\MHA\tests\artifacts\signup-signup.adaptive-Sig-625f1-ncy-until-first-degradation-chromium | tests/artifacts/videos |
| 19 | student.20260712T174134682.qew6113@example.com | student_20260712t174134682_dh333 | 429 | dd581645-1837-4a7e-84ce-b3241a187ccf | 30665 | FAIL | TIMEOUT | locator.textContent: Timeout 20000ms exceeded.
Call log:
[2m  - waiting for locator('p.text-red-600')[22m
 | tests\screenshots\20260712T174211703_signup_fail_student_19.png | C:\Users\Shreyanshu\MHA\tests\artifacts\signup-signup.adaptive-Sig-625f1-ncy-until-first-degradation-chromium | tests/artifacts/videos |
| 20 | student.20260712T174134682.upv5164@example.com | student_20260712t174134682_to521 | 429 | d17b9fc5-3aaf-4172-a55c-5ef330dc7b5f | 29389 | FAIL | TIMEOUT | locator.textContent: Timeout 20000ms exceeded.
Call log:
[2m  - waiting for locator('p.text-red-600')[22m
 | tests\screenshots\20260712T174210429_signup_fail_student_20.png | C:\Users\Shreyanshu\MHA\tests\artifacts\signup-signup.adaptive-Sig-625f1-ncy-until-first-degradation-chromium | tests/artifacts/videos |

#### HTTP statuses

- `201`
- `429`

#### Request IDs

- #1: `ba8d36c1-06ee-4ec4-82fe-f710e9dae96d`
- #2: `55e69424-a0bb-4201-bf12-053edb2518fe`
- #3: `df487548-c41a-4108-8b18-b32e952d5d8f`
- #4: `4954c99a-f9c4-4efe-aaa6-15ebafdbc476`
- #5: `5c7b3a72-1eb3-427b-a42a-f3f2003f6684`
- #6: `7eada0cf-b8ec-406f-8949-77a603227fd5`
- #7: `e119a06d-9551-44cf-9576-0d3f05d1a8e9`
- #8: `5ad31261-2631-43f0-a4c8-826d9e55ae75`
- #9: `da8b8016-11a0-4d66-8e4e-5e9b38238ccb`
- #10: `47cd7c31-e13e-40e6-a876-c10c27f7d84c`
- #11: `b14450ef-19d5-4267-854a-f400309360cb`
- #12: `aa2fb3a5-0568-40e8-a972-f2b8f9d1dda6`
- #13: `81f61fbb-c5f1-41e7-b033-f3f237db7e2b`
- #14: `6491b567-34f2-4647-b8bf-fb0de4ed721b`
- #15: `b145e66c-9631-402f-9353-0f41fd0740e7`
- #16: `25625d23-695f-4751-bce7-f70b43357ca2`
- #17: `b536f7b5-861e-4ad6-897c-374f303cf003`
- #18: `9e8d0e10-c5a2-4320-924e-c7a081ada1d8`
- #19: `dd581645-1837-4a7e-84ce-b3241a187ccf`
- #20: `d17b9fc5-3aaf-4172-a55c-5ef330dc7b5f`

#### Failed user console excerpts

**#3 student.20260712T174134681.apa3879@example.com**

- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:09.453Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_API_ERROR","stage":"API_RESPONSE_RECEIVED","request_id":"df487548-c41a-4108-8b18-b32e952d5d8f","duration_ms"`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:09.453Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_RETRY","stage":"UI_RETRY","request_id":"df487548-c41a-4108-8b18-b32e952d5d8f","attempt":3,"delay_ms":4000,"m`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:13.459Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_RETRY_FAILED","stage":"UI_RETRY","request_id":"df487548-c41a-4108-8b18-b32e952d5d8f","attempt":3,"max_attemp`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:13.459Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_UI_FAILED","stage":"UI_FAIL","request_id":"df487548-c41a-4108-8b18-b32e952d5d8f","email_mask":"s***@example.`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:13.459Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_LOADING_FINISHED","stage":"UI","request_id":"df487548-c41a-4108-8b18-b32e952d5d8f","email_mask":"s***@exampl`

**#10 student.20260712T174134681.fre3749@example.com**

- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:10.261Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_API_ERROR","stage":"API_RESPONSE_RECEIVED","request_id":"47cd7c31-e13e-40e6-a876-c10c27f7d84c","duration_ms"`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:10.261Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_RETRY","stage":"UI_RETRY","request_id":"47cd7c31-e13e-40e6-a876-c10c27f7d84c","attempt":3,"delay_ms":4000,"m`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:14.268Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_RETRY_FAILED","stage":"UI_RETRY","request_id":"47cd7c31-e13e-40e6-a876-c10c27f7d84c","attempt":3,"max_attemp`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:14.269Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_UI_FAILED","stage":"UI_FAIL","request_id":"47cd7c31-e13e-40e6-a876-c10c27f7d84c","email_mask":"s***@example.`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:14.269Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_LOADING_FINISHED","stage":"UI","request_id":"47cd7c31-e13e-40e6-a876-c10c27f7d84c","email_mask":"s***@exampl`

**#11 student.20260712T174134681.ady7569@example.com**

- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:00.350Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_API_ERROR","stage":"API_RESPONSE_RECEIVED","request_id":"b14450ef-19d5-4267-854a-f400309360cb","duration_ms"`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:00.351Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_RETRY","stage":"UI_RETRY","request_id":"b14450ef-19d5-4267-854a-f400309360cb","attempt":2,"delay_ms":2000,"m`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:02.352Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_API_REQUEST","stage":"API_REQUEST_SENT","request_id":"b14450ef-19d5-4267-854a-f400309360cb"}`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:10.563Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_API_ERROR","stage":"API_RESPONSE_RECEIVED","request_id":"b14450ef-19d5-4267-854a-f400309360cb","duration_ms"`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:10.563Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_RETRY","stage":"UI_RETRY","request_id":"b14450ef-19d5-4267-854a-f400309360cb","attempt":3,"delay_ms":4000,"m`

**#13 student.20260712T174134682.vbl7198@example.com**

- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:10.565Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_API_ERROR","stage":"API_RESPONSE_RECEIVED","request_id":"81f61fbb-c5f1-41e7-b033-f3f237db7e2b","duration_ms"`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:10.565Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_RETRY","stage":"UI_RETRY","request_id":"81f61fbb-c5f1-41e7-b033-f3f237db7e2b","attempt":3,"delay_ms":4000,"m`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:14.576Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_RETRY_FAILED","stage":"UI_RETRY","request_id":"81f61fbb-c5f1-41e7-b033-f3f237db7e2b","attempt":3,"max_attemp`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:14.576Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_UI_FAILED","stage":"UI_FAIL","request_id":"81f61fbb-c5f1-41e7-b033-f3f237db7e2b","email_mask":"s***@example.`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:14.576Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_LOADING_FINISHED","stage":"UI","request_id":"81f61fbb-c5f1-41e7-b033-f3f237db7e2b","email_mask":"s***@exampl`

**#15 student.20260712T174134682.pwc4291@example.com**

- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:08.991Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.6,"rtt":0,"saveData":false},"event":"SIGNUP_API_ERROR","stage":"API_RESPONSE_RECEIVED","request_id":"b145e66c-9631-402f-9353-0f41fd0740e7","duration_ms`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:08.991Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.6,"rtt":0,"saveData":false},"event":"SIGNUP_RETRY","stage":"UI_RETRY","request_id":"b145e66c-9631-402f-9353-0f41fd0740e7","attempt":3,"delay_ms":4000,"`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:12.991Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.6,"rtt":0,"saveData":false},"event":"SIGNUP_RETRY_FAILED","stage":"UI_RETRY","request_id":"b145e66c-9631-402f-9353-0f41fd0740e7","attempt":3,"max_attem`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:12.992Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.6,"rtt":0,"saveData":false},"event":"SIGNUP_UI_FAILED","stage":"UI_FAIL","request_id":"b145e66c-9631-402f-9353-0f41fd0740e7","email_mask":"s***@example`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:12.992Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.6,"rtt":0,"saveData":false},"event":"SIGNUP_LOADING_FINISHED","stage":"UI","request_id":"b145e66c-9631-402f-9353-0f41fd0740e7","email_mask":"s***@examp`

**#17 student.20260712T174134682.xeq2711@example.com**

- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:00.887Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_API_ERROR","stage":"API_RESPONSE_RECEIVED","request_id":"b536f7b5-861e-4ad6-897c-374f303cf003","duration_ms"`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:00.887Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_RETRY","stage":"UI_RETRY","request_id":"b536f7b5-861e-4ad6-897c-374f303cf003","attempt":2,"delay_ms":2000,"m`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:02.894Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_API_REQUEST","stage":"API_REQUEST_SENT","request_id":"b536f7b5-861e-4ad6-897c-374f303cf003"}`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:10.781Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_API_ERROR","stage":"API_RESPONSE_RECEIVED","request_id":"b536f7b5-861e-4ad6-897c-374f303cf003","duration_ms"`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:10.781Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_RETRY","stage":"UI_RETRY","request_id":"b536f7b5-861e-4ad6-897c-374f303cf003","attempt":3,"delay_ms":4000,"m`

**#18 student.20260712T174134682.vpp0808@example.com**

- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:01.266Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_API_ERROR","stage":"API_RESPONSE_RECEIVED","request_id":"9e8d0e10-c5a2-4320-924e-c7a081ada1d8","duration_ms"`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:01.266Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_RETRY","stage":"UI_RETRY","request_id":"9e8d0e10-c5a2-4320-924e-c7a081ada1d8","attempt":2,"delay_ms":2000,"m`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:03.282Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_API_REQUEST","stage":"API_REQUEST_SENT","request_id":"9e8d0e10-c5a2-4320-924e-c7a081ada1d8"}`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:10.782Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_API_ERROR","stage":"API_RESPONSE_RECEIVED","request_id":"9e8d0e10-c5a2-4320-924e-c7a081ada1d8","duration_ms"`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:10.783Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_RETRY","stage":"UI_RETRY","request_id":"9e8d0e10-c5a2-4320-924e-c7a081ada1d8","attempt":3,"delay_ms":4000,"m`

**#19 student.20260712T174134682.qew6113@example.com**

- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:01.934Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_API_REQUEST","stage":"API_REQUEST_SENT","request_id":"dd581645-1837-4a7e-84ce-b3241a187ccf"}`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:02.710Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_API_RESPONSE","stage":"API_RESPONSE_RECEIVED","request_id":"dd581645-1837-4a7e-84ce-b3241a187ccf","duration_`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:02.710Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_RETRY_SUCCESS","stage":"UI_RETRY","request_id":"dd581645-1837-4a7e-84ce-b3241a187ccf","attempt":3,"max_attem`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:02.711Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_UI_SUCCESS","stage":"UI_SUCCESS","request_id":"dd581645-1837-4a7e-84ce-b3241a187ccf","email_mask":"s***@exam`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:02.711Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_LOADING_FINISHED","stage":"UI","request_id":"dd581645-1837-4a7e-84ce-b3241a187ccf","email_mask":"s***@exampl`

**#20 student.20260712T174134682.upv5164@example.com**

- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:00.320Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9,"rtt":0,"saveData":false},"event":"SIGNUP_API_ERROR","stage":"API_RESPONSE_RECEIVED","request_id":"d17b9fc5-3aaf-4172-a55c-5ef330dc7b5f","duration_ms":`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:00.320Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9,"rtt":0,"saveData":false},"event":"SIGNUP_RETRY","stage":"UI_RETRY","request_id":"d17b9fc5-3aaf-4172-a55c-5ef330dc7b5f","attempt":2,"delay_ms":2000,"ma`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:02.321Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9,"rtt":0,"saveData":false},"event":"SIGNUP_API_REQUEST","stage":"API_REQUEST_SENT","request_id":"d17b9fc5-3aaf-4172-a55c-5ef330dc7b5f"}`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:10.885Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9,"rtt":0,"saveData":false},"event":"SIGNUP_API_ERROR","stage":"API_RESPONSE_RECEIVED","request_id":"d17b9fc5-3aaf-4172-a55c-5ef330dc7b5f","duration_ms":`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:42:10.885Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9,"rtt":0,"saveData":false},"event":"SIGNUP_RETRY","stage":"UI_RETRY","request_id":"d17b9fc5-3aaf-4172-a55c-5ef330dc7b5f","attempt":3,"delay_ms":4000,"ma`

#### Failed user network excerpts

**#3**

- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=429 failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=429 failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=429 failure=-

**#10**

- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=429 failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=429 failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=429 failure=-

**#11**

- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=429 failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=429 failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=429 failure=-

**#13**

- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=429 failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=429 failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=429 failure=-

**#15**

- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=429 failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=429 failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=429 failure=-

**#17**

- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=429 failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=429 failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=429 failure=-

**#18**

- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=429 failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=429 failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=429 failure=-

**#19**

- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=429 failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=429 failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=201 failure=-

**#20**

- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=429 failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=429 failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=429 failure=-

## Failed Request IDs (stopping wave)

- `df487548-c41a-4108-8b18-b32e952d5d8f`
- `47cd7c31-e13e-40e6-a876-c10c27f7d84c`
- `b14450ef-19d5-4267-854a-f400309360cb`
- `81f61fbb-c5f1-41e7-b033-f3f237db7e2b`
- `b145e66c-9631-402f-9353-0f41fd0740e7`
- `b536f7b5-861e-4ad6-897c-374f303cf003`
- `9e8d0e10-c5a2-4320-924e-c7a081ada1d8`
- `dd581645-1837-4a7e-84ce-b3241a187ccf`
- `d17b9fc5-3aaf-4172-a55c-5ef330dc7b5f`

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

- student.20260712T174134681.apa3879@example.com (df487548-c41a-4108-8b18-b32e952d5d8f)
- student.20260712T174134681.fre3749@example.com (47cd7c31-e13e-40e6-a876-c10c27f7d84c)
- student.20260712T174134681.ady7569@example.com (b14450ef-19d5-4267-854a-f400309360cb)
- student.20260712T174134682.vbl7198@example.com (81f61fbb-c5f1-41e7-b033-f3f237db7e2b)
- student.20260712T174134682.pwc4291@example.com (b145e66c-9631-402f-9353-0f41fd0740e7)
- student.20260712T174134682.xeq2711@example.com (b536f7b5-861e-4ad6-897c-374f303cf003)
- student.20260712T174134682.vpp0808@example.com (9e8d0e10-c5a2-4320-924e-c7a081ada1d8)
- student.20260712T174134682.qew6113@example.com (dd581645-1837-4a7e-84ce-b3241a187ccf)
- student.20260712T174134682.upv5164@example.com (d17b9fc5-3aaf-4172-a55c-5ef330dc7b5f)

### UNKNOWN

_None._

## Recommendation

Likely cause label: **Render**.

Full machine-readable evidence (including complete console/network logs): `tests/reports/Concurrency_Threshold_Report.json`.
