# Capacity Threshold Report

- **Generated:** 2026-07-12T17:32:19.833Z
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
| Stop reason | UNABLE_TO_CREATE_ACCOUNT |
| Likely cause | Application |

## Waves

### Concurrency 20

| Metric | Value |
|---|---|
| Successful users | 18 |
| Failed users | 2 |
| Success rate | 90.0% |
| Average duration (ms) | 4765 |
| Median duration (ms) | 3522 |
| P95 duration (ms) | 9116 |
| Fastest (ms) | 2288 |
| Slowest (ms) | 9674 |
| Stop reason | UNABLE_TO_CREATE_ACCOUNT |

#### Failure Classification

| Class | Count |
|---|---|
| HTTP_ERROR | 2 |

#### Per-user results

| # | Email | Username | HTTP | Request ID | Duration | Pass | Class | Reason | Screenshot | Trace | Video |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | student.20260712T173152478.kfp7557@example.com | student_20260712t173152478_pd650 | 400 | b25c3353-a86e-47a3-be1f-99e9023d876f | 3815 | FAIL | HTTP_ERROR | Unable to create account. Please try again. | tests\screenshots\20260712T173203687_signup_fail_student_1.png | C:\Users\Shreyanshu\MHA\tests\artifacts\signup-signup.adaptive-Sig-625f1-ncy-until-first-degradation-chromium | tests/artifacts/videos |
| 2 | student.20260712T173152478.fro3948@example.com | student_20260712t173152478_fh404 | 201 | 994b9530-2dc8-4557-b7d7-881c9120cc95 | 3482 | PASS | - | - | - | - | - |
| 3 | student.20260712T173152478.cfs5383@example.com | student_20260712t173152478_db818 | 400 | bd5de240-6d79-47dc-a661-84a3d9bb6bff | 3789 | FAIL | HTTP_ERROR | Unable to create account. Please try again. | tests\screenshots\20260712T173203679_signup_fail_student_3.png | C:\Users\Shreyanshu\MHA\tests\artifacts\signup-signup.adaptive-Sig-625f1-ncy-until-first-degradation-chromium | tests/artifacts/videos |
| 4 | student.20260712T173152478.crq2216@example.com | student_20260712t173152478_nm630 | 201 | e2d35523-cd69-4b03-8b43-843f3cc2dd55 | 3264 | PASS | - | - | - | - | - |
| 5 | student.20260712T173152478.pfv4743@example.com | student_20260712t173152478_fl905 | 201 | 26b2f7f1-07f3-446c-8b61-a1bd10d43e74 | 3151 | PASS | - | - | - | - | - |
| 6 | student.20260712T173152479.ata0252@example.com | student_20260712t173152479_px218 | 201 | bbd31737-c291-4acb-bcad-f0456a06ff6a | 3547 | PASS | - | - | - | - | - |
| 7 | student.20260712T173152479.pqa1976@example.com | student_20260712t173152479_xt005 | 201 | 3e497979-e11e-4219-a9d9-ce80402d598b | 3031 | PASS | - | - | - | - | - |
| 8 | student.20260712T173152479.oor8780@example.com | student_20260712t173152479_ks306 | 201 | d657bab9-5b35-46a7-99b0-31ce2886e51f | 8902 | PASS | - | - | - | - | - |
| 9 | student.20260712T173152479.lln9153@example.com | student_20260712t173152479_mf944 | 201 | 5928278a-85bb-4a42-8734-1465bd5abfb4 | 2288 | PASS | - | - | - | - | - |
| 10 | student.20260712T173152479.rtx3859@example.com | student_20260712t173152479_ce389 | 201 | b2cff02a-3f10-402b-b855-07da3f7159d1 | 3528 | PASS | - | - | - | - | - |
| 11 | student.20260712T173152479.ofy2406@example.com | student_20260712t173152479_mh006 | 201 | 398a81a5-f9b0-4e38-9941-76bf791b5118 | 3516 | PASS | - | - | - | - | - |
| 12 | student.20260712T173152479.tvw9199@example.com | student_20260712t173152479_au694 | 201 | ace9395e-58c1-484e-be9a-2d05ac4a0bf8 | 9116 | PASS | - | - | - | - | - |
| 13 | student.20260712T173152479.yig9988@example.com | student_20260712t173152479_zc206 | 201 | 7aa931d4-2aa3-4a53-ba6a-bae4ed63de55 | 2894 | PASS | - | - | - | - | - |
| 14 | student.20260712T173152479.dmp2716@example.com | student_20260712t173152479_al265 | 201 | c93d6620-bc28-4e1a-980b-ba9b22074ca4 | 6537 | PASS | - | - | - | - | - |
| 15 | student.20260712T173152479.wkg7997@example.com | student_20260712t173152479_ai385 | 201 | e3cbae54-1124-47c9-94c0-0810812d227f | 6733 | PASS | - | - | - | - | - |
| 16 | student.20260712T173152479.agt3436@example.com | student_20260712t173152479_us872 | 201 | 3eae2d22-d434-4889-85b2-d56274092da8 | 9674 | PASS | - | - | - | - | - |
| 17 | student.20260712T173152479.enr2264@example.com | student_20260712t173152479_ua931 | 201 | cdfbf9f6-d766-49f8-b49e-6ae24119df4e | 3181 | PASS | - | - | - | - | - |
| 18 | student.20260712T173152479.lhh4118@example.com | student_20260712t173152479_xf226 | 201 | c1912b9a-c09e-4013-9846-de915d5a1522 | 3472 | PASS | - | - | - | - | - |
| 19 | student.20260712T173152479.bps2189@example.com | student_20260712t173152479_mq495 | 201 | 070a0093-2723-459c-9512-b598ec94d2e0 | 3168 | PASS | - | - | - | - | - |
| 20 | student.20260712T173152479.kms5412@example.com | student_20260712t173152479_uv964 | 201 | b03964b8-00e6-4ec2-a27a-529be20eebf7 | 8210 | PASS | - | - | - | - | - |

#### HTTP statuses

- `400`
- `201`

#### Request IDs

- #1: `b25c3353-a86e-47a3-be1f-99e9023d876f`
- #2: `994b9530-2dc8-4557-b7d7-881c9120cc95`
- #3: `bd5de240-6d79-47dc-a661-84a3d9bb6bff`
- #4: `e2d35523-cd69-4b03-8b43-843f3cc2dd55`
- #5: `26b2f7f1-07f3-446c-8b61-a1bd10d43e74`
- #6: `bbd31737-c291-4acb-bcad-f0456a06ff6a`
- #7: `3e497979-e11e-4219-a9d9-ce80402d598b`
- #8: `d657bab9-5b35-46a7-99b0-31ce2886e51f`
- #9: `5928278a-85bb-4a42-8734-1465bd5abfb4`
- #10: `b2cff02a-3f10-402b-b855-07da3f7159d1`
- #11: `398a81a5-f9b0-4e38-9941-76bf791b5118`
- #12: `ace9395e-58c1-484e-be9a-2d05ac4a0bf8`
- #13: `7aa931d4-2aa3-4a53-ba6a-bae4ed63de55`
- #14: `c93d6620-bc28-4e1a-980b-ba9b22074ca4`
- #15: `e3cbae54-1124-47c9-94c0-0810812d227f`
- #16: `3eae2d22-d434-4889-85b2-d56274092da8`
- #17: `cdfbf9f6-d766-49f8-b49e-6ae24119df4e`
- #18: `c1912b9a-c09e-4013-9846-de915d5a1522`
- #19: `070a0093-2723-459c-9512-b598ec94d2e0`
- #20: `b03964b8-00e6-4ec2-a27a-529be20eebf7`

#### Failed user console excerpts

**#1 student.20260712T173152478.kfp7557@example.com**

- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:32:03.009Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_UI_VALIDATION_OK","stage":"VALIDATION","request_id":"b25c3353-a86e-47a3-be1f-99e9023d876f","email_mask":"s**`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:32:03.009Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_API_REQUEST","stage":"API_REQUEST_SENT","request_id":"b25c3353-a86e-47a3-be1f-99e9023d876f"}`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:32:03.646Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_API_ERROR","stage":"API_RESPONSE_RECEIVED","request_id":"b25c3353-a86e-47a3-be1f-99e9023d876f","duration_ms"`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:32:03.647Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_UI_FAILED","stage":"UI_FAIL","request_id":"b25c3353-a86e-47a3-be1f-99e9023d876f","email_mask":"s***@example.`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:32:03.647Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_LOADING_FINISHED","stage":"UI","request_id":"b25c3353-a86e-47a3-be1f-99e9023d876f","email_mask":"s***@exampl`

**#3 student.20260712T173152478.cfs5383@example.com**

- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:32:02.801Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_UI_VALIDATION_OK","stage":"VALIDATION","request_id":"bd5de240-6d79-47dc-a661-84a3d9bb6bff","email_mask":"s**`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:32:02.801Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_API_REQUEST","stage":"API_REQUEST_SENT","request_id":"bd5de240-6d79-47dc-a661-84a3d9bb6bff"}`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:32:03.646Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_API_ERROR","stage":"API_RESPONSE_RECEIVED","request_id":"bd5de240-6d79-47dc-a661-84a3d9bb6bff","duration_ms"`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:32:03.647Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_UI_FAILED","stage":"UI_FAIL","request_id":"bd5de240-6d79-47dc-a661-84a3d9bb6bff","email_mask":"s***@example.`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T17:32:03.647Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_LOADING_FINISHED","stage":"UI","request_id":"bd5de240-6d79-47dc-a661-84a3d9bb6bff","email_mask":"s***@exampl`

#### Failed user network excerpts

**#1**

- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=400 failure=-

**#3**

- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=400 failure=-

## Failed Request IDs (stopping wave)

- `b25c3353-a86e-47a3-be1f-99e9023d876f`
- `bd5de240-6d79-47dc-a661-84a3d9bb6bff`

## Root Cause Grouping (stopping wave)

### AUTH_FAILED

_None._

### PROFILE_FAILED

_None._

### HTTP_ERROR

- student.20260712T173152478.kfp7557@example.com (b25c3353-a86e-47a3-be1f-99e9023d876f)
- student.20260712T173152478.cfs5383@example.com (bd5de240-6d79-47dc-a661-84a3d9bb6bff)

### NETWORK_ERROR

_None._

### TIMEOUT

_None._

### UNKNOWN

_None._

## Recommendation

Likely cause label: **Application**.

Full machine-readable evidence (including complete console/network logs): `tests/reports/Concurrency_Threshold_Report.json`.
