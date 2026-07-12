# Playwright Testing Guide — Mental Health Assessment Platform

This repository includes a reusable **Playwright E2E framework** under `tests/`.

**Stage 2** adds a **Signup Testing Suite** (`tests/signup/`) for single and 5-user concurrent classroom reproduction.

---

## 1. Install

From the **repository root** (`MHA/`):

```bash
npm install
npx playwright install
```

Install specific browsers if needed:

```bash
npx playwright install chromium firefox msedge
```

---

## 2. Environment configuration

| File | Purpose |
|------|---------|
| `tests/config/.env.development` | Local Vite + FastAPI defaults |
| `tests/config/.env.production` | Vercel + Render placeholders |
| `tests/config/.env.local` | Optional local overrides (**gitignored**) |
| `tests/config/.env.local.example` | Template for `.env.local` |

Select environment:

```bash
# Development (default)
set TEST_ENV=development

# Production
set TEST_ENV=production
```

Key variables:

| Variable | Description |
|----------|-------------|
| `BASE_URL` | Frontend origin (e.g. `http://localhost:5173`) |
| `API_URL` | Backend API base (e.g. `http://localhost:8000/api/v1`) |
| `HEADLESS` | `true` / `false` |
| `HEADED` | If `true`, forces headed mode |
| `TEST_TIMEOUT_MS` | Per-test timeout |
| `CONCURRENT_USERS` | Reserved for Stage 2 classroom scenarios |
| `PLAYWRIGHT_WORKERS` | Parallel worker count |

---

## 3. How to run

```bash
# All projects (chromium, firefox, msedge)
npm run test:e2e

# Headed
npm run test:e2e:headed

# Interactive UI mode
npm run test:e2e:ui

# Single browser
npm run test:e2e:chromium
npm run test:e2e:firefox
npm run test:e2e:edge

# Codegen (record selectors)
npm run test:e2e:codegen -- http://localhost:5173
```

With env:

```bash
# PowerShell
$env:TEST_ENV="development"; $env:HEADED="true"; npm run test:e2e:chromium
```

> Signup specs live under `tests/signup/`. Prefer the dedicated npm scripts below.

### Signup suite commands

```bash
# Single student
npm run test:signup:single
npm run test:signup:single:headed

# Concurrent classroom (5 isolated browsers, Chromium only)
npm run test:signup:concurrent5
npm run test:signup:concurrent5:headed

# Playwright HTML report
npm run test:signup:report

# Custom signup summary (written after each suite run)
# tests/reports/Signup_Test_Report.json
# tests/reports/Signup_Test_Report.md

# Trace from a failed concurrent student
npx playwright show-trace tests/traces/signup_concurrent5_student_1.zip
```

---

## 4. Folder structure

```
playwright.config.ts
tsconfig.playwright.json
tests/
  config/          # env loader, types, .env.*
  fixtures/        # extended test fixtures (POMs + collectors)
  pages/           # Page Object Model
  utils/           # generators, collectors, screenshots, artifacts
  data/            # future static datasets
  reports/         # HTML / JSON / JUnit output
  screenshots/     # manual + failure screenshots
  traces/          # reserved for trace exports
  artifacts/       # videos, logs, Playwright outputDir
  signup/          # reserved for Stage 2 signup specs
  login/           # reserved for login specs
```

---

## 5. Page Object Model

| Class | Route | File |
|-------|-------|------|
| `HomePage` | `/landing` | `tests/pages/HomePage.ts` |
| `DashboardPage` | `/` | `tests/pages/HomePage.ts` |
| `SignupPage` | `/signup` | `tests/pages/SignupPage.ts` |
| `LoginPage` | `/login` | `tests/pages/LoginPage.ts` |
| `AssessmentPage` | `/questionnaire` | `tests/pages/AssessmentPage.ts` |

Import from fixtures in specs (Stage 2+):

```ts
import { test, expect } from "../fixtures";

test("example", async ({ signupPage }) => {
  await signupPage.open();
});
```

**Rule:** Keep selectors only inside Page Objects — never duplicate in specs.

---

## 6. Utilities

| Utility | Module |
|---------|--------|
| Random student / email / password / username | `tests/utils/studentGenerator.ts` |
| Timestamps | `tests/utils/timestamp.ts` |
| Request ID | `tests/utils/requestId.ts` |
| Console log collector | `tests/utils/consoleCollector.ts` |
| Network log collector | `tests/utils/networkCollector.ts` |
| Screenshots | `tests/utils/screenshot.ts` |
| Artifact attach helpers | `tests/utils/artifacts.ts` |

---

## 7. Reporting

Configured in `playwright.config.ts`:

| Reporter | Output |
|----------|--------|
| HTML | `tests/reports/html/` |
| JSON | `tests/reports/results.json` |
| JUnit | `tests/reports/junit.xml` |
| List | terminal |

Open HTML report:

```bash
npm run test:e2e:report
# or
npx playwright show-report tests/reports/html
```

---

## 8. Artifacts on failure

| Artifact | Behaviour |
|----------|-----------|
| Screenshot | `screenshot: only-on-failure` + fixture `takeFailureScreenshot` |
| Trace | `trace: retain-on-failure` |
| Video | `video: retain-on-failure` |
| Console logs | JSON attached via `consoleLogs` fixture |
| Network logs | JSON attached via `networkLogs` fixture |

Playwright output directory: `tests/artifacts/`.

View a trace:

```bash
npx playwright show-trace path/to/trace.zip
```

---

## 9. How to add a new test (Stage 2+)

1. Prefer a suite folder (`tests/signup/`, `tests/login/`, …).
2. Create `*.spec.ts`.
3. Import `{ test, expect }` from `../fixtures` (or `../../fixtures`).
4. Use Page Objects from fixtures — do not hardcode selectors.
5. Use generators from `tests/utils` for unique emails.
6. Run a single file:

```bash
npx playwright test tests/signup/example.spec.ts --project=chromium
```

---

## 10. Browsers

Projects in `playwright.config.ts`:

- `chromium`
- `firefox`
- `msedge` (channel: `msedge`)

Headless vs headed: `HEADLESS` / `HEADED` env vars or `--headed` CLI flag.

---

## 11. What not to commit

See root `.gitignore` — do **not** commit:

- `tests/reports/**` generated files (keep `.gitkeep`)
- `tests/screenshots/**` PNGs
- `tests/traces/**` / `tests/artifacts/**` run output
- `tests/config/.env.local`
- `node_modules/`, `test-results/`, `playwright-report/`

Do commit framework source, config templates, and `TESTING_GUIDE.md`.
