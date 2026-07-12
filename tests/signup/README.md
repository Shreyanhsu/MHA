# Signup suite (Stage 2)

## Specs

| File | Purpose |
|------|---------|
| `signup.single.spec.ts` | One unique student signup |
| `signup.concurrent5.spec.ts` | 5 isolated browsers signup together |
| `signup.adaptive.spec.ts` | Ramp 10→15→20… until first degradation |

## Adaptive concurrency

```bash
# Defaults: start=10 step=5 max=50 avgThreshold=12000ms
npm run test:signup:adaptive

# PowerShell overrides
$env:TEST_ENV="production"
$env:CONCURRENCY_START="10"
$env:CONCURRENCY_STEP="5"
$env:CONCURRENCY_MAX="50"
$env:AVG_SIGNUP_DURATION_MS="12000"
npm run test:signup:adaptive
```

Reports:

- `Concurrency_Threshold_Report.md` (repo root + `tests/reports/`)
- `tests/reports/Concurrency_Threshold_Report.json`

## Helpers

| File | Purpose |
|------|---------|
| `helpers/performSignup.ts` | Shared signup attempt + API capture |
| `helpers/failureClassifier.ts` | AUTH / PROFILE / HTTP / TIMEOUT / NETWORK |
| `helpers/reportGenerator.ts` | `Signup_Test_Report.json` + `.md` |

## Run (from repo root)

```bash
# Ensure frontend + backend are up (or set BASE_URL / API_URL for production)
npm run test:signup:single
npm run test:signup:concurrent5

# Reports
npm run test:signup:report
# Custom summary also written to:
#   tests/reports/Signup_Test_Report.json
#   tests/reports/Signup_Test_Report.md
```

Open a failure trace:

```bash
npx playwright show-trace tests/traces/signup_concurrent5_student_1.zip
```
