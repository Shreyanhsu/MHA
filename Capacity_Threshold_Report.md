# Capacity Threshold Report

- **Generated:** 2026-07-12T16:24:17.399Z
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
| Average duration (ms) | 4288 |
| Median duration (ms) | 3858 |
| P95 duration (ms) | 7222 |
| Fastest (ms) | 2890 |
| Slowest (ms) | 7806 |
| Stop reason | UNABLE_TO_CREATE_ACCOUNT |

#### Failure Classification

| Class | Count |
|---|---|
| HTTP_ERROR | 2 |

#### Per-user results

| # | Email | Username | HTTP | Request ID | Duration | Pass | Class | Reason | Screenshot | Trace | Video |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | student.20260712T162358020.yka9795@example.com | student_20260712t162358020_tj543 | 201 | f7716dc1-1858-40e2-9558-697212527cf5 | 3482 | PASS | - | - | - | - | - |
| 2 | student.20260712T162358021.ucv4669@example.com | student_20260712t162358021_fj895 | 201 | 684d3a0f-7c9d-4ae6-91ed-9d05987a3543 | 3596 | PASS | - | - | - | - | - |
| 3 | student.20260712T162358021.uwk8198@example.com | student_20260712t162358021_ev556 | 201 | 928c9efe-3c73-452a-a171-990399b2342d | 3679 | PASS | - | - | - | - | - |
| 4 | student.20260712T162358021.bjl0648@example.com | student_20260712t162358021_ph597 | 400 | 1fa91303-a07d-43a3-bbd5-b15063e0c1bb | 2899 | FAIL | HTTP_ERROR | Unable to create account. Please try again. | tests\screenshots\20260712T162408000_signup_fail_student_4.png | C:\Users\Shreyanshu\MHA\tests\artifacts\signup-signup.adaptive-Sig-625f1-ncy-until-first-degradation-chromium | tests/artifacts/videos |
| 5 | student.20260712T162358021.irk5105@example.com | student_20260712t162358021_qr550 | 201 | 3967b3a6-1dc0-47da-ae3e-ae4a34f008f4 | 5426 | PASS | - | - | - | - | - |
| 6 | student.20260712T162358021.dfr2072@example.com | student_20260712t162358021_sr080 | 201 | 9777f688-a642-469d-8779-fe2f53b1f664 | 7222 | PASS | - | - | - | - | - |
| 7 | student.20260712T162358021.zdt5952@example.com | student_20260712t162358021_vj571 | 400 | 1cb4fabc-491f-41af-9445-1210dce08833 | 2890 | FAIL | HTTP_ERROR | Unable to create account. Please try again. | tests\screenshots\20260712T162407996_signup_fail_student_7.png | C:\Users\Shreyanshu\MHA\tests\artifacts\signup-signup.adaptive-Sig-625f1-ncy-until-first-degradation-chromium | tests/artifacts/videos |
| 8 | student.20260712T162358021.ifx6692@example.com | student_20260712t162358021_lf497 | 201 | e4ae5395-1358-4707-83a7-7e41947beb56 | 4995 | PASS | - | - | - | - | - |
| 9 | student.20260712T162358021.tjp5879@example.com | student_20260712t162358021_ao771 | 201 | 269db20c-ade3-45c1-b16b-14c27db9c660 | 3954 | PASS | - | - | - | - | - |
| 10 | student.20260712T162358021.wvh4422@example.com | student_20260712t162358021_zr499 | 201 | 0cdc42d7-6b46-4b7f-92e6-5ec43cd9aaa8 | 5200 | PASS | - | - | - | - | - |
| 11 | student.20260712T162358021.nff0549@example.com | student_20260712t162358021_vl873 | 201 | f77e4b2a-72f3-4486-bb94-94a3e805a83d | 4079 | PASS | - | - | - | - | - |
| 12 | student.20260712T162358021.kwo3754@example.com | student_20260712t162358021_kg161 | 201 | ed22a89b-a968-49c8-9889-03d4f1ff606d | 4080 | PASS | - | - | - | - | - |
| 13 | student.20260712T162358021.hff2192@example.com | student_20260712t162358021_dr509 | 201 | fec1f6a8-cca4-4f65-8d5e-b47826203f96 | 3871 | PASS | - | - | - | - | - |
| 14 | student.20260712T162358021.vdg2933@example.com | student_20260712t162358021_px832 | 201 | cf0a0d43-72f7-4b76-9e90-bef8c0ebc83f | 3778 | PASS | - | - | - | - | - |
| 15 | student.20260712T162358021.aaw2287@example.com | student_20260712t162358021_bp743 | 201 | dbb8020e-a2d3-4b64-adcd-b46d3839a390 | 3772 | PASS | - | - | - | - | - |
| 16 | student.20260712T162358021.hxt4592@example.com | student_20260712t162358021_mv868 | 201 | 5b17ec66-dcfb-46ca-97c9-14c9459fb638 | 3574 | PASS | - | - | - | - | - |
| 17 | student.20260712T162358021.smk3848@example.com | student_20260712t162358021_ke669 | 201 | 0eff04ad-1e46-4fe3-ac50-b7d77f9d4970 | 7806 | PASS | - | - | - | - | - |
| 18 | student.20260712T162358021.qyu4748@example.com | student_20260712t162358021_qx759 | 201 | 7ce7efec-eca9-4cc7-ba75-f45b8b462e04 | 3657 | PASS | - | - | - | - | - |
| 19 | student.20260712T162358021.zok1838@example.com | student_20260712t162358021_mj848 | 201 | cfd6ce44-21bd-4d16-b527-27f7368ceade | 3844 | PASS | - | - | - | - | - |
| 20 | student.20260712T162358021.qkp7880@example.com | student_20260712t162358021_zo747 | 201 | f11c83e3-d573-472b-82fa-473eaa360cb9 | 3964 | PASS | - | - | - | - | - |

#### HTTP statuses

- `201`
- `400`

#### Request IDs

- #1: `f7716dc1-1858-40e2-9558-697212527cf5`
- #2: `684d3a0f-7c9d-4ae6-91ed-9d05987a3543`
- #3: `928c9efe-3c73-452a-a171-990399b2342d`
- #4: `1fa91303-a07d-43a3-bbd5-b15063e0c1bb`
- #5: `3967b3a6-1dc0-47da-ae3e-ae4a34f008f4`
- #6: `9777f688-a642-469d-8779-fe2f53b1f664`
- #7: `1cb4fabc-491f-41af-9445-1210dce08833`
- #8: `e4ae5395-1358-4707-83a7-7e41947beb56`
- #9: `269db20c-ade3-45c1-b16b-14c27db9c660`
- #10: `0cdc42d7-6b46-4b7f-92e6-5ec43cd9aaa8`
- #11: `f77e4b2a-72f3-4486-bb94-94a3e805a83d`
- #12: `ed22a89b-a968-49c8-9889-03d4f1ff606d`
- #13: `fec1f6a8-cca4-4f65-8d5e-b47826203f96`
- #14: `cf0a0d43-72f7-4b76-9e90-bef8c0ebc83f`
- #15: `dbb8020e-a2d3-4b64-adcd-b46d3839a390`
- #16: `5b17ec66-dcfb-46ca-97c9-14c9459fb638`
- #17: `0eff04ad-1e46-4fe3-ac50-b7d77f9d4970`
- #18: `7ce7efec-eca9-4cc7-ba75-f45b8b462e04`
- #19: `cfd6ce44-21bd-4d16-b527-27f7368ceade`
- #20: `f11c83e3-d573-472b-82fa-473eaa360cb9`

#### Failed user console excerpts

**#4 student.20260712T162358021.bjl0648@example.com**

- `[MHA_SIGNUP] {"timestamp":"2026-07-12T16:24:06.453Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_UI_VALIDATION_OK","stage":"VALIDATION","request_id":"1fa91303-a07d-43a3-bbd5-b15063e0c1bb","email_mask":"s**`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T16:24:06.454Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_API_REQUEST","stage":"API_REQUEST_SENT","request_id":"1fa91303-a07d-43a3-bbd5-b15063e0c1bb"}`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T16:24:07.978Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_API_ERROR","stage":"API_RESPONSE_RECEIVED","request_id":"1fa91303-a07d-43a3-bbd5-b15063e0c1bb","duration_ms"`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T16:24:07.979Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_UI_FAILED","stage":"UI_FAIL","request_id":"1fa91303-a07d-43a3-bbd5-b15063e0c1bb","email_mask":"s***@example.`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T16:24:07.979Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":10,"rtt":0,"saveData":false},"event":"SIGNUP_LOADING_FINISHED","stage":"UI","request_id":"1fa91303-a07d-43a3-bbd5-b15063e0c1bb","email_mask":"s***@exampl`

**#7 student.20260712T162358021.zdt5952@example.com**

- `[MHA_SIGNUP] {"timestamp":"2026-07-12T16:24:06.186Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.8,"rtt":0,"saveData":false},"event":"SIGNUP_UI_VALIDATION_OK","stage":"VALIDATION","request_id":"1cb4fabc-491f-41af-9445-1210dce08833","email_mask":"s*`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T16:24:06.186Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.8,"rtt":0,"saveData":false},"event":"SIGNUP_API_REQUEST","stage":"API_REQUEST_SENT","request_id":"1cb4fabc-491f-41af-9445-1210dce08833"}`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T16:24:07.978Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.8,"rtt":0,"saveData":false},"event":"SIGNUP_API_ERROR","stage":"API_RESPONSE_RECEIVED","request_id":"1cb4fabc-491f-41af-9445-1210dce08833","duration_ms`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T16:24:07.979Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.8,"rtt":0,"saveData":false},"event":"SIGNUP_UI_FAILED","stage":"UI_FAIL","request_id":"1cb4fabc-491f-41af-9445-1210dce08833","email_mask":"s***@example`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T16:24:07.979Z","service":"frontend","route":"/api/v1/auth/signup","network":{"effectiveType":"4g","downlink":9.8,"rtt":0,"saveData":false},"event":"SIGNUP_LOADING_FINISHED","stage":"UI","request_id":"1cb4fabc-491f-41af-9445-1210dce08833","email_mask":"s***@examp`

#### Failed user network excerpts

**#4**

- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=400 failure=-

**#7**

- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=400 failure=-

## Failed Request IDs (stopping wave)

- `1fa91303-a07d-43a3-bbd5-b15063e0c1bb`
- `1cb4fabc-491f-41af-9445-1210dce08833`

## Root Cause Grouping (stopping wave)

### AUTH_FAILED

_None._

### PROFILE_FAILED

_None._

### HTTP_ERROR

- student.20260712T162358021.bjl0648@example.com (1fa91303-a07d-43a3-bbd5-b15063e0c1bb)
- student.20260712T162358021.zdt5952@example.com (1cb4fabc-491f-41af-9445-1210dce08833)

### NETWORK_ERROR

_None._

### TIMEOUT

_None._

### UNKNOWN

_None._

## Recommendation

Likely cause label: **Application**.

Full machine-readable evidence (including complete console/network logs): `tests/reports/Concurrency_Threshold_Report.json`.
