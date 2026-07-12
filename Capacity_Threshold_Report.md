# Capacity Threshold Report

- **Generated:** 2026-07-12T14:13:37.462Z
- **Environment:** production
- **BASE_URL:** https://mha-sigma.vercel.app
- **API_URL:** https://mha-4.onrender.com/api/v1
- **Start / Step / Max:** 10 / 5 / 30
- **Avg duration stop:** disabled

## Threshold Summary

| Metric | Value |
|---|---|
| Maximum successful concurrency | 15 |
| First failing concurrency | 20 |
| Stop reason | UNABLE_TO_CREATE_ACCOUNT |
| Likely cause | Supabase |

## Waves

### Concurrency 10

| Metric | Value |
|---|---|
| Successful users | 10 |
| Failed users | 0 |
| Success rate | 100.0% |
| Average duration (ms) | 43719 |
| Median duration (ms) | 43725 |
| P95 duration (ms) | 43979 |
| Fastest (ms) | 43415 |
| Slowest (ms) | 43979 |
| Stop reason | none (passed) |

#### Failure Classification

_No failures._

#### Per-user results

| # | Email | Username | HTTP | Request ID | Duration | Pass | Class | Reason | Screenshot | Trace | Video |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | student.20260712T141105266.vqv6051@example.com | student_20260712t141105266_dx323 | 201 | 294098f5-3fae-46ff-8c42-5cbe62a09ef4 | 43979 | PASS | - | - | - | - | - |
| 2 | student.20260712T141105266.gop6213@example.com | student_20260712t141105266_dq367 | 201 | d216a796-34c5-46a3-b390-433ea37854b5 | 43726 | PASS | - | - | - | - | - |
| 3 | student.20260712T141105266.knz8566@example.com | student_20260712t141105266_ty217 | 201 | 8b8c4a83-2251-4130-b5fc-41aa806de728 | 43969 | PASS | - | - | - | - | - |
| 4 | student.20260712T141105267.xzl6229@example.com | student_20260712t141105267_mp170 | 201 | d5632d32-9e9c-4582-a61b-bb40b10661b8 | 43420 | PASS | - | - | - | - | - |
| 5 | student.20260712T141105267.jsb6848@example.com | student_20260712t141105267_yx685 | 201 | 2103ae20-e8df-4be9-8886-034802396498 | 43724 | PASS | - | - | - | - | - |
| 6 | student.20260712T141105267.bmf4634@example.com | student_20260712t141105267_fs019 | 201 | 14f317b4-1f5d-42a7-a029-5179f96dae98 | 43415 | PASS | - | - | - | - | - |
| 7 | student.20260712T141105267.uau8891@example.com | student_20260712t141105267_ak461 | 201 | db99a0dc-18ac-4383-ac4c-130203594f8e | 43727 | PASS | - | - | - | - | - |
| 8 | student.20260712T141105267.rlv7075@example.com | student_20260712t141105267_uy444 | 201 | 405aa003-1911-4646-a33d-1e2da7baa289 | 43553 | PASS | - | - | - | - | - |
| 9 | student.20260712T141105267.say5690@example.com | student_20260712t141105267_lx120 | 201 | e96c794a-2bd2-4055-954e-69179e2d0cea | 43715 | PASS | - | - | - | - | - |
| 10 | student.20260712T141105267.wmc8951@example.com | student_20260712t141105267_kj228 | 201 | a6c7da29-1a09-42d6-8f68-6a0f63595382 | 43957 | PASS | - | - | - | - | - |

#### HTTP statuses

- `201`

#### Request IDs

- #1: `294098f5-3fae-46ff-8c42-5cbe62a09ef4`
- #2: `d216a796-34c5-46a3-b390-433ea37854b5`
- #3: `8b8c4a83-2251-4130-b5fc-41aa806de728`
- #4: `d5632d32-9e9c-4582-a61b-bb40b10661b8`
- #5: `2103ae20-e8df-4be9-8886-034802396498`
- #6: `14f317b4-1f5d-42a7-a029-5179f96dae98`
- #7: `db99a0dc-18ac-4383-ac4c-130203594f8e`
- #8: `405aa003-1911-4646-a33d-1e2da7baa289`
- #9: `e96c794a-2bd2-4055-954e-69179e2d0cea`
- #10: `a6c7da29-1a09-42d6-8f68-6a0f63595382`

### Concurrency 15

| Metric | Value |
|---|---|
| Successful users | 15 |
| Failed users | 0 |
| Success rate | 100.0% |
| Average duration (ms) | 13600 |
| Median duration (ms) | 15918 |
| P95 duration (ms) | 20329 |
| Fastest (ms) | 5704 |
| Slowest (ms) | 20329 |
| Stop reason | none (passed) |

#### Failure Classification

_No failures._

#### Per-user results

| # | Email | Username | HTTP | Request ID | Duration | Pass | Class | Reason | Screenshot | Trace | Video |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | student.20260712T141202667.iex9157@example.com | student_20260712t141202667_gi083 | 201 | d6fe12ba-5506-4497-9589-7029f72525cf | 16477 | PASS | - | - | - | - | - |
| 2 | student.20260712T141202668.cix6098@example.com | student_20260712t141202668_mq403 | 201 | 912cb600-9ed5-48b5-8c19-b372b139bb36 | 7887 | PASS | - | - | - | - | - |
| 3 | student.20260712T141202668.pwu0992@example.com | student_20260712t141202668_bv254 | 201 | c9b932cf-16b2-44dd-b277-3b45c5abbfba | 20329 | PASS | - | - | - | - | - |
| 4 | student.20260712T141202668.fyc1492@example.com | student_20260712t141202668_nu444 | 201 | 024c83eb-8a1a-4a13-a6d2-530ffa6b796c | 7616 | PASS | - | - | - | - | - |
| 5 | student.20260712T141202668.hda1046@example.com | student_20260712t141202668_ae566 | 201 | 755a18aa-b431-4ffa-bb03-96f9954ac15d | 20317 | PASS | - | - | - | - | - |
| 6 | student.20260712T141202668.nsv0673@example.com | student_20260712t141202668_mp176 | 201 | 996ec3a0-5cf9-4d90-85f6-54cbbf7f84a0 | 5704 | PASS | - | - | - | - | - |
| 7 | student.20260712T141202668.rji8750@example.com | student_20260712t141202668_tc464 | 201 | 633c6d14-eec8-4758-8103-869fc1e18b6f | 14025 | PASS | - | - | - | - | - |
| 8 | student.20260712T141202668.yrf6643@example.com | student_20260712t141202668_rr644 | 201 | 254446f5-afa4-45b2-94ed-9e85ce0026d3 | 16786 | PASS | - | - | - | - | - |
| 9 | student.20260712T141202668.zcp8909@example.com | student_20260712t141202668_ta286 | 201 | a37a1bf8-9d60-4d85-b49e-6a6a729247d6 | 19964 | PASS | - | - | - | - | - |
| 10 | student.20260712T141202668.gwk1236@example.com | student_20260712t141202668_du443 | 201 | d8927d86-e6a2-4f82-b517-305318994df6 | 11741 | PASS | - | - | - | - | - |
| 11 | student.20260712T141202668.itg5148@example.com | student_20260712t141202668_ke223 | 201 | e1404d76-e077-46b5-bde3-784f3a11bbed | 15918 | PASS | - | - | - | - | - |
| 12 | student.20260712T141202668.jto4343@example.com | student_20260712t141202668_aq250 | 201 | f7cc4610-4566-4b9c-b4b3-c9882713073a | 16413 | PASS | - | - | - | - | - |
| 13 | student.20260712T141202668.jej0904@example.com | student_20260712t141202668_zf191 | 201 | db5100ba-3c21-42b0-aa06-d255f1ed34c4 | 6983 | PASS | - | - | - | - | - |
| 14 | student.20260712T141202668.veo8648@example.com | student_20260712t141202668_zh941 | 201 | 089375fc-3edb-41c1-97bb-69f24ec00fae | 6768 | PASS | - | - | - | - | - |
| 15 | student.20260712T141202668.rff7845@example.com | student_20260712t141202668_yt536 | 201 | f9260068-8c72-4389-85e4-1efe907ef4d9 | 17074 | PASS | - | - | - | - | - |

#### HTTP statuses

- `201`

#### Request IDs

- #1: `d6fe12ba-5506-4497-9589-7029f72525cf`
- #2: `912cb600-9ed5-48b5-8c19-b372b139bb36`
- #3: `c9b932cf-16b2-44dd-b277-3b45c5abbfba`
- #4: `024c83eb-8a1a-4a13-a6d2-530ffa6b796c`
- #5: `755a18aa-b431-4ffa-bb03-96f9954ac15d`
- #6: `996ec3a0-5cf9-4d90-85f6-54cbbf7f84a0`
- #7: `633c6d14-eec8-4758-8103-869fc1e18b6f`
- #8: `254446f5-afa4-45b2-94ed-9e85ce0026d3`
- #9: `a37a1bf8-9d60-4d85-b49e-6a6a729247d6`
- #10: `d8927d86-e6a2-4f82-b517-305318994df6`
- #11: `e1404d76-e077-46b5-bde3-784f3a11bbed`
- #12: `f7cc4610-4566-4b9c-b4b3-c9882713073a`
- #13: `db5100ba-3c21-42b0-aa06-d255f1ed34c4`
- #14: `089375fc-3edb-41c1-97bb-69f24ec00fae`
- #15: `f9260068-8c72-4389-85e4-1efe907ef4d9`

### Concurrency 20

| Metric | Value |
|---|---|
| Successful users | 14 |
| Failed users | 6 |
| Success rate | 70.0% |
| Average duration (ms) | 18461 |
| Median duration (ms) | 19645 |
| P95 duration (ms) | 20206 |
| Fastest (ms) | 13613 |
| Slowest (ms) | 20238 |
| Stop reason | UNABLE_TO_CREATE_ACCOUNT |

#### Failure Classification

| Class | Count |
|---|---|
| AUTH_FAILED | 6 |

#### Per-user results

| # | Email | Username | HTTP | Request ID | Duration | Pass | Class | Reason | Screenshot | Trace | Video |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | student.20260712T141248555.gzw6465@example.com | student_20260712t141248555_tm320 | 201 | 3ec77abc-dcde-4ab3-8ee6-d6f54d7262af | 19770 | PASS | - | - | - | - | - |
| 2 | student.20260712T141248556.oib5249@example.com | student_20260712t141248556_jg210 | 201 | 8076acc8-e272-40b5-858c-ded1ec786f98 | 17240 | PASS | - | - | - | - | - |
| 3 | student.20260712T141248556.vdn8323@example.com | student_20260712t141248556_lk460 | 201 | 1a56d3da-1582-4999-bbc4-c8ab48ea011b | 19763 | PASS | - | - | - | - | - |
| 4 | student.20260712T141248556.xji2996@example.com | student_20260712t141248556_ui229 | 201 | f178abf7-f40d-4c76-9208-e857cb9a1283 | 16335 | PASS | - | - | - | - | - |
| 5 | student.20260712T141248556.uyc9094@example.com | student_20260712t141248556_mu909 | 201 | 98cde86b-0432-4410-916b-47d212c29e2b | 20238 | PASS | - | - | - | - | - |
| 6 | student.20260712T141248556.ckh0576@example.com | student_20260712t141248556_na533 | 201 | dd8604a0-f93e-40d7-b310-ada1cf5d8509 | 13613 | PASS | - | - | - | - | - |
| 7 | student.20260712T141248556.nin0097@example.com | student_20260712t141248556_yi306 | 201 | f890851e-87a5-4e11-8bc8-2954fa908db6 | 17219 | PASS | - | - | - | - | - |
| 8 | student.20260712T141248556.cqn8592@example.com | student_20260712t141248556_un153 | 201 | 94a8537a-4f72-45e3-a9c7-a46e783f3105 | 15309 | PASS | - | - | - | - | - |
| 9 | student.20260712T141248556.fxx1631@example.com | student_20260712t141248556_th419 | 201 | 21e026e7-2ba7-479a-bab2-f5ae17a8ab6d | 16597 | PASS | - | - | - | - | - |
| 10 | student.20260712T141248556.uxm0803@example.com | student_20260712t141248556_fd357 | 201 | e843fb11-575b-47a5-bb89-6efbcd941499 | 16308 | PASS | - | - | - | - | - |
| 11 | student.20260712T141248557.meu6767@example.com | student_20260712t141248557_zj450 | 400 | f6256c89-393b-4815-b228-7a786ff497a3 | 19703 | FAIL | AUTH_FAILED | Unable to create account. Please try again. | tests\screenshots\20260712T141325259_signup_fail_student_11.png | C:\Users\Shreyanshu\MHA\tests\artifacts\signup-signup.adaptive-Sig-625f1-ncy-until-first-degradation-chromium | tests/artifacts/videos |
| 12 | student.20260712T141248557.qmo1481@example.com | student_20260712t141248557_wp893 | 400 | 78a5a1ee-f333-4568-804e-6f5cbbee6a90 | 19738 | FAIL | AUTH_FAILED | Unable to create account. Please try again. | tests\screenshots\20260712T141325298_signup_fail_student_12.png | C:\Users\Shreyanshu\MHA\tests\artifacts\signup-signup.adaptive-Sig-625f1-ncy-until-first-degradation-chromium | tests/artifacts/videos |
| 13 | student.20260712T141248557.dlz8139@example.com | student_20260712t141248557_do679 | 201 | bdcb1c0b-9d2f-449c-bfa9-f69645e48c59 | 19722 | PASS | - | - | - | - | - |
| 14 | student.20260712T141248557.jsg9015@example.com | student_20260712t141248557_rp095 | 201 | af0b2761-3384-44f6-aada-13c8046f25a6 | 20206 | PASS | - | - | - | - | - |
| 15 | student.20260712T141248557.fej5552@example.com | student_20260712t141248557_df489 | 400 | 60c1f12d-1ac3-4fb8-944f-5fd6fd34bf2c | 18582 | FAIL | AUTH_FAILED | Unable to create account. Please try again. | tests\screenshots\20260712T141324159_signup_fail_student_15.png | C:\Users\Shreyanshu\MHA\tests\artifacts\signup-signup.adaptive-Sig-625f1-ncy-until-first-degradation-chromium | tests/artifacts/videos |
| 16 | student.20260712T141248557.nnm1504@example.com | student_20260712t141248557_vz822 | 201 | 298239c6-4e39-4521-9c6b-488eaccda170 | 20174 | PASS | - | - | - | - | - |
| 17 | student.20260712T141248557.uit0911@example.com | student_20260712t141248557_wr071 | 400 | 97a8858a-22fd-4fdb-87be-e31973b82921 | 19651 | FAIL | AUTH_FAILED | Unable to create account. Please try again. | tests\screenshots\20260712T141325251_signup_fail_student_17.png | C:\Users\Shreyanshu\MHA\tests\artifacts\signup-signup.adaptive-Sig-625f1-ncy-until-first-degradation-chromium | tests/artifacts/videos |
| 18 | student.20260712T141248557.elg1543@example.com | student_20260712t141248557_er339 | 400 | 5f4a53cd-dbd4-4d17-9c94-39b9469a5eda | 19249 | FAIL | AUTH_FAILED | Unable to create account. Please try again. | tests\screenshots\20260712T141324854_signup_fail_student_18.png | C:\Users\Shreyanshu\MHA\tests\artifacts\signup-signup.adaptive-Sig-625f1-ncy-until-first-degradation-chromium | tests/artifacts/videos |
| 19 | student.20260712T141248557.enu1222@example.com | student_20260712t141248557_st004 | 201 | 1d8836f5-e699-4fa4-b6f4-7306606df94d | 20161 | PASS | - | - | - | - | - |
| 20 | student.20260712T141248557.zcf1473@example.com | student_20260712t141248557_mq735 | 400 | ea45440b-5dcb-40c5-ab00-8f903da58ad5 | 19639 | FAIL | AUTH_FAILED | Unable to create account. Please try again. | tests\screenshots\20260712T141325254_signup_fail_student_20.png | C:\Users\Shreyanshu\MHA\tests\artifacts\signup-signup.adaptive-Sig-625f1-ncy-until-first-degradation-chromium | tests/artifacts/videos |

#### HTTP statuses

- `201`
- `400`

#### Request IDs

- #1: `3ec77abc-dcde-4ab3-8ee6-d6f54d7262af`
- #2: `8076acc8-e272-40b5-858c-ded1ec786f98`
- #3: `1a56d3da-1582-4999-bbc4-c8ab48ea011b`
- #4: `f178abf7-f40d-4c76-9208-e857cb9a1283`
- #5: `98cde86b-0432-4410-916b-47d212c29e2b`
- #6: `dd8604a0-f93e-40d7-b310-ada1cf5d8509`
- #7: `f890851e-87a5-4e11-8bc8-2954fa908db6`
- #8: `94a8537a-4f72-45e3-a9c7-a46e783f3105`
- #9: `21e026e7-2ba7-479a-bab2-f5ae17a8ab6d`
- #10: `e843fb11-575b-47a5-bb89-6efbcd941499`
- #11: `f6256c89-393b-4815-b228-7a786ff497a3`
- #12: `78a5a1ee-f333-4568-804e-6f5cbbee6a90`
- #13: `bdcb1c0b-9d2f-449c-bfa9-f69645e48c59`
- #14: `af0b2761-3384-44f6-aada-13c8046f25a6`
- #15: `60c1f12d-1ac3-4fb8-944f-5fd6fd34bf2c`
- #16: `298239c6-4e39-4521-9c6b-488eaccda170`
- #17: `97a8858a-22fd-4fdb-87be-e31973b82921`
- #18: `5f4a53cd-dbd4-4d17-9c94-39b9469a5eda`
- #19: `1d8836f5-e699-4fa4-b6f4-7306606df94d`
- #20: `ea45440b-5dcb-40c5-ab00-8f903da58ad5`

#### Failed user console excerpts

**#11 student.20260712T141248557.meu6767@example.com**

- `[MHA_SIGNUP] {"timestamp":"2026-07-12T14:13:10.090Z","service":"frontend","route":"/api/v1/auth/signup","event":"SIGNUP_UI_START","stage":"UI_START","request_id":"f6256c89-393b-4815-b228-7a786ff497a3","email_mask":"s***@example.com","email_hash":"c1280e6a14912e20dac377ca539913139282385430cba8bfa2243`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T14:13:10.096Z","service":"frontend","route":"/api/v1/auth/signup","event":"SIGNUP_UI_VALIDATION_OK","stage":"VALIDATION","request_id":"f6256c89-393b-4815-b228-7a786ff497a3","email_mask":"s***@example.com","email_hash":"c1280e6a14912e20dac377ca539913139282385430c`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T14:13:10.097Z","service":"frontend","route":"/api/v1/auth/signup","event":"SIGNUP_API_REQUEST","stage":"API_REQUEST_SENT","request_id":"f6256c89-393b-4815-b228-7a786ff497a3"}`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T14:13:25.208Z","service":"frontend","route":"/api/v1/auth/signup","event":"SIGNUP_API_ERROR","stage":"API_RESPONSE_RECEIVED","request_id":"f6256c89-393b-4815-b228-7a786ff497a3","duration_ms":15112,"http_status":400,"exception_type":"AxiosError","error_message":"`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T14:13:25.209Z","service":"frontend","route":"/api/v1/auth/signup","event":"SIGNUP_UI_FAIL","stage":"UI_FAIL","request_id":"f6256c89-393b-4815-b228-7a786ff497a3","email_mask":"s***@example.com","email_hash":"c1280e6a14912e20dac377ca539913139282385430cba8bfa2243fe`

**#12 student.20260712T141248557.qmo1481@example.com**

- `[MHA_SIGNUP] {"timestamp":"2026-07-12T14:13:13.092Z","service":"frontend","route":"/api/v1/auth/signup","event":"SIGNUP_UI_START","stage":"UI_START","request_id":"78a5a1ee-f333-4568-804e-6f5cbbee6a90","email_mask":"s***@example.com","email_hash":"8ee2e568d59d5afa6bfa2448f25d52b66bd36a2c7847252cf89bf`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T14:13:13.097Z","service":"frontend","route":"/api/v1/auth/signup","event":"SIGNUP_UI_VALIDATION_OK","stage":"VALIDATION","request_id":"78a5a1ee-f333-4568-804e-6f5cbbee6a90","email_mask":"s***@example.com","email_hash":"8ee2e568d59d5afa6bfa2448f25d52b66bd36a2c784`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T14:13:13.098Z","service":"frontend","route":"/api/v1/auth/signup","event":"SIGNUP_API_REQUEST","stage":"API_REQUEST_SENT","request_id":"78a5a1ee-f333-4568-804e-6f5cbbee6a90"}`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T14:13:25.247Z","service":"frontend","route":"/api/v1/auth/signup","event":"SIGNUP_API_ERROR","stage":"API_RESPONSE_RECEIVED","request_id":"78a5a1ee-f333-4568-804e-6f5cbbee6a90","duration_ms":12150,"http_status":400,"exception_type":"AxiosError","error_message":"`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T14:13:25.248Z","service":"frontend","route":"/api/v1/auth/signup","event":"SIGNUP_UI_FAIL","stage":"UI_FAIL","request_id":"78a5a1ee-f333-4568-804e-6f5cbbee6a90","email_mask":"s***@example.com","email_hash":"8ee2e568d59d5afa6bfa2448f25d52b66bd36a2c7847252cf89bff3`

**#15 student.20260712T141248557.fej5552@example.com**

- `[MHA_SIGNUP] {"timestamp":"2026-07-12T14:13:11.981Z","service":"frontend","route":"/api/v1/auth/signup","event":"SIGNUP_UI_START","stage":"UI_START","request_id":"60c1f12d-1ac3-4fb8-944f-5fd6fd34bf2c","email_mask":"s***@example.com","email_hash":"2e912ddf22f073622cdf7bc1441e5aa5bf3163661e3b27599e5f4`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T14:13:11.987Z","service":"frontend","route":"/api/v1/auth/signup","event":"SIGNUP_UI_VALIDATION_OK","stage":"VALIDATION","request_id":"60c1f12d-1ac3-4fb8-944f-5fd6fd34bf2c","email_mask":"s***@example.com","email_hash":"2e912ddf22f073622cdf7bc1441e5aa5bf3163661e3`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T14:13:11.987Z","service":"frontend","route":"/api/v1/auth/signup","event":"SIGNUP_API_REQUEST","stage":"API_REQUEST_SENT","request_id":"60c1f12d-1ac3-4fb8-944f-5fd6fd34bf2c"}`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T14:13:24.137Z","service":"frontend","route":"/api/v1/auth/signup","event":"SIGNUP_API_ERROR","stage":"API_RESPONSE_RECEIVED","request_id":"60c1f12d-1ac3-4fb8-944f-5fd6fd34bf2c","duration_ms":12150,"http_status":400,"exception_type":"AxiosError","error_message":"`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T14:13:24.138Z","service":"frontend","route":"/api/v1/auth/signup","event":"SIGNUP_UI_FAIL","stage":"UI_FAIL","request_id":"60c1f12d-1ac3-4fb8-944f-5fd6fd34bf2c","email_mask":"s***@example.com","email_hash":"2e912ddf22f073622cdf7bc1441e5aa5bf3163661e3b27599e5f4a2`

**#17 student.20260712T141248557.uit0911@example.com**

- `[MHA_SIGNUP] {"timestamp":"2026-07-12T14:13:10.887Z","service":"frontend","route":"/api/v1/auth/signup","event":"SIGNUP_UI_START","stage":"UI_START","request_id":"97a8858a-22fd-4fdb-87be-e31973b82921","email_mask":"s***@example.com","email_hash":"786ee32ac567e79049eacbc122941eeed58a2de89307244963d69`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T14:13:10.894Z","service":"frontend","route":"/api/v1/auth/signup","event":"SIGNUP_UI_VALIDATION_OK","stage":"VALIDATION","request_id":"97a8858a-22fd-4fdb-87be-e31973b82921","email_mask":"s***@example.com","email_hash":"786ee32ac567e79049eacbc122941eeed58a2de8930`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T14:13:10.894Z","service":"frontend","route":"/api/v1/auth/signup","event":"SIGNUP_API_REQUEST","stage":"API_REQUEST_SENT","request_id":"97a8858a-22fd-4fdb-87be-e31973b82921"}`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T14:13:25.208Z","service":"frontend","route":"/api/v1/auth/signup","event":"SIGNUP_API_ERROR","stage":"API_RESPONSE_RECEIVED","request_id":"97a8858a-22fd-4fdb-87be-e31973b82921","duration_ms":14315,"http_status":400,"exception_type":"AxiosError","error_message":"`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T14:13:25.209Z","service":"frontend","route":"/api/v1/auth/signup","event":"SIGNUP_UI_FAIL","stage":"UI_FAIL","request_id":"97a8858a-22fd-4fdb-87be-e31973b82921","email_mask":"s***@example.com","email_hash":"786ee32ac567e79049eacbc122941eeed58a2de89307244963d6957`

**#18 student.20260712T141248557.elg1543@example.com**

- `[MHA_SIGNUP] {"timestamp":"2026-07-12T14:13:11.838Z","service":"frontend","route":"/api/v1/auth/signup","event":"SIGNUP_UI_START","stage":"UI_START","request_id":"5f4a53cd-dbd4-4d17-9c94-39b9469a5eda","email_mask":"s***@example.com","email_hash":"f04c163d69db2e46b2e5be95c6b0c5b40dca8e60a5408bd0b1bfe`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T14:13:11.842Z","service":"frontend","route":"/api/v1/auth/signup","event":"SIGNUP_UI_VALIDATION_OK","stage":"VALIDATION","request_id":"5f4a53cd-dbd4-4d17-9c94-39b9469a5eda","email_mask":"s***@example.com","email_hash":"f04c163d69db2e46b2e5be95c6b0c5b40dca8e60a54`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T14:13:11.843Z","service":"frontend","route":"/api/v1/auth/signup","event":"SIGNUP_API_REQUEST","stage":"API_REQUEST_SENT","request_id":"5f4a53cd-dbd4-4d17-9c94-39b9469a5eda"}`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T14:13:24.832Z","service":"frontend","route":"/api/v1/auth/signup","event":"SIGNUP_API_ERROR","stage":"API_RESPONSE_RECEIVED","request_id":"5f4a53cd-dbd4-4d17-9c94-39b9469a5eda","duration_ms":12990,"http_status":400,"exception_type":"AxiosError","error_message":"`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T14:13:24.833Z","service":"frontend","route":"/api/v1/auth/signup","event":"SIGNUP_UI_FAIL","stage":"UI_FAIL","request_id":"5f4a53cd-dbd4-4d17-9c94-39b9469a5eda","email_mask":"s***@example.com","email_hash":"f04c163d69db2e46b2e5be95c6b0c5b40dca8e60a5408bd0b1bfeb2`

**#20 student.20260712T141248557.zcf1473@example.com**

- `[MHA_SIGNUP] {"timestamp":"2026-07-12T14:13:11.114Z","service":"frontend","route":"/api/v1/auth/signup","event":"SIGNUP_UI_START","stage":"UI_START","request_id":"ea45440b-5dcb-40c5-ab00-8f903da58ad5","email_mask":"s***@example.com","email_hash":"88e60a02b978e71403812c46d6e7696a28dfa25f45f1472df8ce4`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T14:13:11.121Z","service":"frontend","route":"/api/v1/auth/signup","event":"SIGNUP_UI_VALIDATION_OK","stage":"VALIDATION","request_id":"ea45440b-5dcb-40c5-ab00-8f903da58ad5","email_mask":"s***@example.com","email_hash":"88e60a02b978e71403812c46d6e7696a28dfa25f45f`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T14:13:11.121Z","service":"frontend","route":"/api/v1/auth/signup","event":"SIGNUP_API_REQUEST","stage":"API_REQUEST_SENT","request_id":"ea45440b-5dcb-40c5-ab00-8f903da58ad5"}`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T14:13:25.208Z","service":"frontend","route":"/api/v1/auth/signup","event":"SIGNUP_API_ERROR","stage":"API_RESPONSE_RECEIVED","request_id":"ea45440b-5dcb-40c5-ab00-8f903da58ad5","duration_ms":14087,"http_status":400,"exception_type":"AxiosError","error_message":"`
- `[MHA_SIGNUP] {"timestamp":"2026-07-12T14:13:25.209Z","service":"frontend","route":"/api/v1/auth/signup","event":"SIGNUP_UI_FAIL","stage":"UI_FAIL","request_id":"ea45440b-5dcb-40c5-ab00-8f903da58ad5","email_mask":"s***@example.com","email_hash":"88e60a02b978e71403812c46d6e7696a28dfa25f45f1472df8ce40a`

#### Failed user network excerpts

**#11**

- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=400 failure=-

**#12**

- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=400 failure=-

**#15**

- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=400 failure=-

**#17**

- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=400 failure=-

**#18**

- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=400 failure=-

**#20**

- POST https://mha-4.onrender.com/api/v1/auth/signup status=n/a failure=-
- POST https://mha-4.onrender.com/api/v1/auth/signup status=400 failure=-

## Failed Request IDs (stopping wave)

- `f6256c89-393b-4815-b228-7a786ff497a3`
- `78a5a1ee-f333-4568-804e-6f5cbbee6a90`
- `60c1f12d-1ac3-4fb8-944f-5fd6fd34bf2c`
- `97a8858a-22fd-4fdb-87be-e31973b82921`
- `5f4a53cd-dbd4-4d17-9c94-39b9469a5eda`
- `ea45440b-5dcb-40c5-ab00-8f903da58ad5`

## Root Cause Grouping (stopping wave)

### AUTH_FAILED

- student.20260712T141248557.meu6767@example.com (f6256c89-393b-4815-b228-7a786ff497a3)
- student.20260712T141248557.qmo1481@example.com (78a5a1ee-f333-4568-804e-6f5cbbee6a90)
- student.20260712T141248557.fej5552@example.com (60c1f12d-1ac3-4fb8-944f-5fd6fd34bf2c)
- student.20260712T141248557.uit0911@example.com (97a8858a-22fd-4fdb-87be-e31973b82921)
- student.20260712T141248557.elg1543@example.com (5f4a53cd-dbd4-4d17-9c94-39b9469a5eda)
- student.20260712T141248557.zcf1473@example.com (ea45440b-5dcb-40c5-ab00-8f903da58ad5)

### PROFILE_FAILED

_None._

### HTTP_ERROR

_None._

### NETWORK_ERROR

_None._

### TIMEOUT

_None._

### UNKNOWN

_None._

## Recommendation

Likely cause label: **Supabase**.

Full machine-readable evidence (including complete console/network logs): `tests/reports/Concurrency_Threshold_Report.json`.
