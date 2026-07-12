# PROJECT CODE WALKTHROUGH DOCUMENT

## 1. Project Name

**MHA (Mental Health Assessment)** - Student Mental Health Assessment Platform

## 2. Short Project Overview

A full-stack web application for assessing student mental health through structured questionnaires. The platform uses a research-driven assessment system with Likert-scale and open-ended questions across multiple categories (anxiety, mood, social support, lifestyle). It features answer-based scoring with optional webcam emotion detection, cached results for performance, longitudinal tracking, and a comprehensive admin dashboard for managing users, questions, and analytics. Built with FastAPI (backend), React/TypeScript (frontend), and Supabase (database/auth).

---

# A. PROJECT STRUCTURE

## Top-level project structure

* `backend/` → FastAPI Python backend with routers, services, database client
* `frontend/` → React/TypeScript frontend with Vite build system
* `ML_Assets/` → Machine learning model files (if present)
* `backend/main.py` → FastAPI app entry point, CORS middleware, route mounting
* `frontend/src/main.tsx` → React entry point, AuthProvider wrapping
* `frontend/src/App.tsx` → React Router setup, route definitions, admin vs main app shell
* `backend/.env` → Backend environment variables (Supabase credentials, admin emails)
* `frontend/.env` → Frontend environment variables (API base URLs)
* `backend/requirements.txt` → Python dependencies (fastapi, supabase, etc.)
* `frontend/package.json` → Node.js dependencies (react, axios, recharts, @vladmandic/human)

## Backend structure

* `backend/main.py` → App initialization, CORS, middleware, router mounting
* `backend/routers/` → API route definitions
  * `auth.py` → /auth/signup, /auth/login, /auth/me
  * `assessments.py` → /assessments/questions, /assessments/start, /assessments/{id}/submit, /assessments/{id}/results, /assessments/history
  * `dashboard.py` → /user/dashboard (combined profile + history endpoint)
  * `admin.py` → /admin/stats, /admin/users, /admin/assessments, /admin/questions, /admin/emotions, /admin/high-risk, /admin/analytics, /admin/verify
  * `user.py` → User profile endpoints
  * `emotion.py` → Emotion-related endpoints
  * `api.py` → Base router placeholder
* `backend/services/` → Business logic layer
  * `auth_service.py` → Signup, login, password reset, get_current_user
  * `assessment_service.py` → Question fetching, assessment submission, results retrieval with caching
  * `scoring.py` → PRIMARY scoring system: compute_results() with category aggregation, emotion derivation, risk level, insights
  * `emotion_service.py` → Emotion session management, snapshot insertion, aggregation
  * `emotion_derivation.py` → Legacy emotion derivation from category scores
* `backend/core/` → Core utilities and dependencies
  * `config.py` → Settings class with Supabase URL/keys
  * `auth_dependencies.py` → require_auth dependency for JWT validation
  * `admin_dependencies.py` → require_admin dependency (checks ADMIN_EMAILS env var)
  * `security.py` → Security utilities (get_bearer_token)
* `backend/database/` → Database client
  * `supabase_client.py` → get_supabase_anon(), get_supabase_admin() client factories
* `backend/schemas/` → Pydantic models for request/response validation
* `backend/middleware/` → Custom middleware (performance monitoring)
* `backend/migrations/` → Database migration SQL files

## Frontend structure

* `frontend/src/main.tsx` → React entry, AuthProvider + ErrorBoundary wrapping
* `frontend/src/App.tsx` → Route definitions, admin shell vs main app shell, lazy loading
* `frontend/src/pages/` → Page components
  * `Home.tsx` → Landing page
  * `Homepage.tsx` → Main dashboard after login
  * `Questionnaire.tsx` → Assessment questionnaire with pagination
  * `ProcessingResult.tsx` → Processing/loading page after submission
  * `Results.tsx` → Assessment results display with charts and insights
  * `Profile.tsx` → User profile with assessment history
  * `auth/Login.tsx` → Login form with demo mode
  * `auth/Signup.tsx` → Signup form with student details
  * `auth/ResetPassword.tsx` → Password reset
  * `admin/` → Admin pages (Dashboard, Users, Assessments, Analytics, Questions, Emotions, RiskAlerts, Reports, Settings)
* `frontend/src/components/` → Reusable components
  * `Auth/` → ProtectedRoute, PublicRoute, AdminRoute guards
  * `Questionnaire/` → ProgressBar, QuestionCard
  * `Results/` → ScoreGauge, Charts (lazy-loaded)
  * `Profile/` → ProfileInfoCard, AssessmentSummary, AssessmentChart, AssessmentHistoryCarousel
  * `Admin/` → AdminLayout (dark theme sidebar + navbar)
  * `Common/` → Container, Button, Loader, ErrorBoundary, SkeletonLoader
  * `Navigation/` → Navbar
* `frontend/src/hooks/` → Custom React hooks
  * `useAssessment.ts` → Assessment state management, question navigation, submission
  * `useWebcamEmotion.ts` → Webcam emotion detection hook (optional, feature flag controlled)
  * `useLocalStorage.ts` → Local storage utility
* `frontend/src/services/` → API client services
  * `auth.service.ts` → signup(), login(), getCurrentUser()
  * `assessment.service.ts` → fetchAssessmentQuestions(), startAssessment(), submitAssessment(), getAssessmentResults(), getAssessmentHistory()
  * `profile.service.ts` → getProfile()
  * `admin.service.ts` → Admin API client with typed interfaces
  * `humanEmotion.ts` → @vladmandic/human singleton instance
  * `emotionAdapter.ts` → Emotion data adapter for frontend
* `frontend/src/context/` → React Context
  * `AuthContext.tsx` → Authentication state, login/logout, token management
* `frontend/src/lib/` → Core utilities
  * `api.ts` → Axios instances with auth interceptors (api, assessmentApi)
* `frontend/src/types/` → TypeScript type definitions
* `frontend/src/emotion/` → Emotion-related modules
  * `webcamEmotionSource.ts` → Module-level emotion controller

---

# B. MAIN APP ENTRY + STARTUP FLOW

## Main app entry file

### Backend: `backend/main.py`

**What happens there:**
- Loads environment variables via `load_dotenv()` (must be first)
- Creates FastAPI app instance
- Adds PerformanceMiddleware for monitoring
- Configures CORS middleware using `ALLOWED_ORIGINS` env var
- Mounts 4 routers: api_router, assessments_router, dashboard_router, admin_router
- Defines health check endpoint at `/health`

**App initialization logic:**
```python
app = FastAPI(title="MHA Backend")
app.add_middleware(PerformanceMiddleware)
app.add_middleware(CORSMiddleware, allow_origins=ALLOWED_ORIGINS, ...)
app.include_router(api_router)
app.include_router(assessments_router)
app.include_router(dashboard_router)
app.include_router(admin_router)
```

### Frontend: `frontend/src/main.tsx`

**What happens there:**
- Creates React root on `#root` element
- Wraps app with ErrorBoundary for error handling
- Wraps app with AuthProvider for authentication context
- Renders App component

**App initialization logic:**
```typescript
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <AuthProvider>
        <App />
      </AuthProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
```

### Frontend routing: `frontend/src/App.tsx`

**What happens there:**
- Uses React Router with BrowserRouter
- Detects admin routes via `useLocation()` to conditionally render admin shell
- Main app shell: Navbar + route content
- Admin shell: AdminLayout with sidebar + navbar + lazy-loaded pages
- Defines all public and protected routes with route guards

## How the project starts

### Backend startup flow:
1. Python loads `backend/main.py`
2. `load_dotenv()` loads environment variables from `.env`
3. FastAPI app instance created
4. Middleware registered (Performance, CORS)
5. Routers mounted at prefixes (/auth, /assessments, /user, /admin)
6. Supabase client initialized on-demand via `get_supabase_anon()` / `get_supabase_admin()`
7. Server starts (typically via `uvicorn main:app` or `python -m uvicorn main:app`)

### Frontend startup flow:
1. Vite dev server loads `frontend/src/main.tsx`
2. React renders App component wrapped in AuthProvider
3. AuthContext checks localStorage for `access_token`
4. If token exists, calls `getCurrentUser()` to validate and set user state
5. App.tsx renders based on current route
6. For admin routes, lazy loads admin components

### Environment/config files used:
- **Backend**: `backend/.env` → SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, ADMIN_EMAILS, ALLOWED_ORIGINS
- **Frontend**: `frontend/.env` → VITE_API_BASE_URL, VITE_BACKEND_BASE_URL

### Database/supabase connection initialization:
- **Backend**: Lazy initialization via `backend/database/supabase_client.py`
  - `get_supabase_anon()` → Uses SUPABASE_URL + SUPABASE_ANON_KEY for public operations
  - `get_supabase_admin()` → Uses SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY for admin operations
- **Frontend**: No direct Supabase client; communicates via FastAPI backend

## High-level startup flow

1. **Backend starts**: FastAPI app initializes, middleware registered, routers mounted
2. **Frontend loads**: React app renders, AuthProvider checks for existing token
3. **User visits app**: If no token, redirected to `/landing` or `/login`
4. **User logs in**: Frontend calls `/auth/login`, receives JWT, stores in localStorage
5. **AuthContext sets user**: Token validated via `/auth/me`, user state set
6. **User navigates to dashboard**: ProtectedRoute checks auth, renders Homepage
7. **User starts assessment**: Calls `/assessments/start`, creates session, fetches questions
8. **Questionnaire renders**: useAssessment hook manages state, navigation, submission
9. **Assessment submitted**: Answers stored, scoring computed, results cached
10. **Results displayed**: Frontend fetches from `/assessments/{id}/results`, renders charts

---

# C. WHERE EACH MAJOR FEATURE LIVES

## 1. Login / Signup

### Frontend files/components:
* `frontend/src/pages/auth/Login.tsx` → Login form with email/password, demo mode support
* `frontend/src/pages/auth/Signup.tsx` → Signup form with student details (name, DOB, college, course, year)
* `frontend/src/context/AuthContext.tsx` → Authentication state management, login/logout functions
* `frontend/src/services/auth.service.ts` → API client functions: signup(), login(), getCurrentUser()

### Backend/API files:
* `backend/routers/auth.py` → Route handlers: POST /auth/signup, POST /auth/login, GET /auth/me
* `backend/services/auth_service.py` → Business logic: AuthService.signup(), AuthService.login(), AuthService.get_current_user()
* `backend/schemas/auth.py` → Pydantic models: SignupRequest, LoginRequest, SignupResponse, LoginResponse

### Main functions/routes:
* **Frontend**: `login()` in AuthContext, `signup()` in auth.service.ts
* **Backend**: `AuthService.signup()`, `AuthService.login()`, `AuthService.get_current_user()`
* **Routes**: POST /auth/signup, POST /auth/login, GET /auth/me

### How password/auth is handled:
- **Password storage**: Handled by Supabase Auth (not stored in application DB)
- **Signup**: Calls `supabase.auth.sign_up()` with email/password, then creates/updates profile in `profiles` table using admin client
- **Login**: Calls `supabase.auth.sign_in_with_password()`, returns access_token and refresh_token
- **Token validation**: `require_auth` dependency extracts Bearer token, calls `AuthService.get_current_user(token)` which validates via Supabase
- **Token storage**: Frontend stores `access_token` in localStorage, attaches to all API requests via axios interceptors
- **Demo mode**: Frontend-only demo login (demo@student.mha / demo1234) that bypasses backend auth

### Interview explanation:
Authentication uses Supabase Auth for user management. Signup creates a Supabase auth user and a corresponding profile record with student details. Login validates credentials via Supabase and returns JWT tokens. The frontend stores the access token in localStorage and attaches it to all API requests via axios interceptors. Protected routes use the `require_auth` dependency to validate tokens on each request. Demo mode provides a frontend-only bypass for testing without backend auth.

---

## 2. Session / Authentication / Authorization

### Files:
* **Backend**: `backend/core/auth_dependencies.py` → require_auth dependency
* **Backend**: `backend/core/admin_dependencies.py` → require_admin dependency
* **Backend**: `backend/core/security.py` → get_bearer_token utility
* **Backend**: `backend/services/auth_service.py` → AuthService.get_current_user()
* **Frontend**: `frontend/src/context/AuthContext.tsx` → Auth state, login/logout
* **Frontend**: `frontend/src/lib/api.ts` → Axios interceptors for token attachment
* **Frontend**: `frontend/src/components/Auth/ProtectedRoute.tsx` → Route guard
* **Frontend**: `frontend/src/components/Auth/AdminRoute.tsx` → Admin route guard

### Functions / middleware / hooks / dependencies:
* **Backend**: `require_auth(token)` → FastAPI dependency, validates JWT via Supabase
* **Backend**: `require_admin(user)` → FastAPI dependency, checks user email against ADMIN_EMAILS env var
* **Backend**: `get_bearer_token()` → Extracts Bearer token from Authorization header
* **Frontend**: `useAuth()` → React hook providing auth state and login/logout functions
* **Frontend**: `attachAuth()` → Axios interceptor that adds Bearer token to requests
* **Frontend**: `handle401()` → Axios interceptor that clears token on 401 and redirects to login

### How auth check works:
1. **Frontend**: On app load, AuthContext checks localStorage for `access_token`
2. **Frontend**: If token exists, calls `/auth/me` to validate and fetch user info
3. **Frontend**: ProtectedRoute component checks `isAuthenticated` from AuthContext, redirects if false
4. **Backend**: Protected endpoints use `Depends(require_auth)` to enforce auth
5. **Backend**: require_auth extracts Bearer token, calls Supabase to validate, returns user dict
6. **Backend**: Admin endpoints use `Depends(require_admin)` which first runs require_auth, then checks email against ADMIN_EMAILS env var
7. **Frontend**: Axios interceptors automatically attach token to all API requests
8. **Frontend**: On 401 response, interceptor clears token and redirects to login

### Interview explanation:
Authentication uses JWT tokens issued by Supabase. The frontend stores the token in localStorage and attaches it to all requests via axios interceptors. Backend protected endpoints use the `require_auth` FastAPI dependency to validate tokens via Supabase before processing requests. Admin endpoints add an additional `require_admin` dependency that checks the user's email against a whitelist in the ADMIN_EMAILS environment variable. The AuthContext manages auth state on the frontend, and ProtectedRoute components guard routes based on authentication status.

---

## 3. Questionnaire / Main User Flow / Core Feature Flow

### Frontend files/components:
* `frontend/src/pages/Questionnaire.tsx` → Main questionnaire page with pagination
* `frontend/src/hooks/useAssessment.ts` → Assessment state management hook
* `frontend/src/components/Questionnaire/QuestionCard.tsx` → Individual question display
* `frontend/src/components/Questionnaire/ProgressBar.tsx` → Progress indicator
* `frontend/src/pages/Homepage.tsx` → Dashboard with "Start Assessment" button
* `frontend/src/pages/ProcessingResult.tsx` → Loading page after submission

### Backend/API files:
* `backend/routers/assessments.py` → Assessment endpoints
* `backend/services/assessment_service.py` → Assessment business logic
* `backend/services/scoring.py` → Scoring computation logic

### Functions/routes:
* **Frontend**: `useAssessment()` hook → start(), selectOption(), setTextAnswer(), next(), previous(), submit()
* **Frontend**: `fetchAssessmentQuestions()`, `startAssessment()`, `submitAssessment()`, `getAssessmentResults()`
* **Backend**: GET /assessments/questions → Returns active questions with options
* **Backend**: POST /assessments/start → Creates assessment session, returns assessment_id
* **Backend**: POST /assessments/{id}/submit → Stores answers, computes scores, returns results
* **Backend**: GET /assessments/{id}/results → Returns cached or computed results
* **Backend**: GET /assessments/history → Returns user's assessment history

### Step-by-step logic:
1. **User clicks "Start Assessment"** on Homepage.tsx
2. **Frontend calls `useAssessment().start()`** which:
   - Fetches questions via `fetchAssessmentQuestions()` → GET /assessments/questions
   - Checks for active assessment via `getActiveAssessment()` → GET /assessments/active
   - If no active assessment, calls `startAssessment()` → POST /assessments/start
   - Sets assessmentId, loads questions, resets answers
3. **Navigate to /questionnaire** → Questionnaire.tsx renders
4. **QuestionCard displays current question** with options (Likert) or textarea (open-ended)
5. **User selects option or types answer** → stored in answers state via selectOption() or setTextAnswer()
6. **User clicks "Next"** → currentIndex increments, next question renders
7. **User clicks "Submit" on last question** → submit() called:
   - Validates all questions answered
   - Calls `submitAssessment(assessmentId, payload)` → POST /assessments/{id}/submit
   - Backend stores answers in assessment_answers and assessment_text_answers tables
   - Backend computes scores via scoring.py compute_results()
   - Backend caches results in assessments.computed_results JSONB
   - Returns assessment_id and results
8. **Frontend redirects to /processing-result** → Shows loading animation
9. **Frontend redirects to /results/{assessmentId}** → Results.tsx displays results

### Interview explanation:
The assessment flow starts on the Homepage where users click "Start Assessment". The useAssessment hook fetches active questions and creates an assessment session via the backend. Users navigate through questions one at a time, selecting options for Likert-scale questions or typing responses for open-ended questions. Answers are stored in local state until submission. On submit, all answers are sent to the backend where they're stored in the database, scored using the scoring.py module, and cached for performance. The user is then redirected to view their results with charts and insights.

---

## 4. Emotion Capture / ML / Analytics / Core Processing Logic

### Files:
* **PRIMARY**: `backend/services/scoring.py` → compute_results() function (answer-based scoring)
* **SECONDARY**: `backend/services/emotion_service.py` → Emotion session management, snapshot insertion, aggregation
* **LEGACY**: `backend/services/emotion_derivation.py` → build_emotion_analysis() (older emotion derivation)
* **OPTIONAL**: `frontend/src/services/humanEmotion.ts` → @vladmandic/human singleton for webcam emotion
* **OPTIONAL**: `frontend/src/hooks/useWebcamEmotion.ts` → Webcam emotion detection hook
* **OPTIONAL**: `frontend/src/emotion/webcamEmotionSource.ts` → Emotion adapter controller

### Functions/classes:
* **PRIMARY**: `compute_results(mcq_answers, normalized_score, pressure_level, total_score)` → Main scoring entry point
* **PRIMARY**: `_compute_category_scores(mcq_answers)` → Aggregates answers into 4 category averages
* **PRIMARY**: `_derive_emotion_summary(category_scores)` → Derives emotion states with intensity levels
* **PRIMARY**: `_derive_primary_emotion(category_scores)` → Determines dominant emotion
* **PRIMARY**: `_determine_risk_level(category_scores, normalized_score)` → Calculates risk level
* **PRIMARY**: `_generate_insights(category_scores, emotion_summary, normalized_score)` → Generates insight strings
* **SECONDARY**: `EmotionService.get_or_create_emotion_session()` → Creates/retrieves emotion session
* **SECONDARY**: `EmotionService.insert_snapshots()` → Stores webcam emotion snapshots
* **SECONDARY**: `EmotionService.aggregate_cv_emotions()` → Aggregates facial emotions by session
* **OPTIONAL**: `initHuman()` → Initializes @vladmandic/human with emotion-only config
* **OPTIONAL**: `detectEmotion()` → Runs emotion detection on video frame

### How the logic works:
**Primary Answer-Based Scoring (scoring.py):**
1. Maps DB categories (mental_health, academic_pressure, etc.) to 4 high-level categories (anxiety, mood, social, lifestyle)
2. Aggregates MCQ answers by category, calculates average scores (1-5 scale)
3. Derives emotion states (anxious, low_mood, isolated, overwhelmed) with intensity levels (high/moderate/low) based on category scores
4. Determines primary emotion based on highest-scoring category thresholds
5. Calculates risk level (High/Moderate/Low) based on category averages and normalized score
6. Generates actionable insights based on top category, emotion state, and risk level
7. Returns structured result with category_scores, emotion_summary, primary_emotion, risk_level, confidence, insights

**Optional Webcam Emotion (currently disabled via feature flag):**
1. useWebcamEmotion hook starts webcam when assessment begins
2. @vladmandic/human detects facial emotions every 5 seconds
3. Emotion snapshots stored in emotion_snapshots table via EmotionService
4. On assessment submit, emotions aggregated by session
5. Facial data used as secondary confidence signal (not primary scoring)

### Input → processing → output flow:
**Input:** MCQ answers with question_id, final_score, category
**Processing:**
1. Category mapping → 4 high-level categories
2. Score aggregation → category averages
3. Emotion derivation → emotion states with intensity
4. Risk calculation → High/Moderate/Low
5. Insight generation → actionable recommendations
**Output:** 
```python
{
    "category_scores": {"anxiety": 3.5, "mood": 2.1, "social": 1.8, "lifestyle": 2.0},
    "category_labels": {"anxiety": "Anxiety & Mental Health", ...},
    "emotion_summary": {"anxious": {"intensity": "high", "score": 3.5, ...}, ...},
    "primary_emotion": "anxious",
    "risk_level": "High",
    "confidence": 0.75,
    "insights": ["...", "..."],
    "scoring_version": 1
}
```

### Interview explanation:
The core scoring logic in scoring.py is answer-based and doesn't require webcam data. It aggregates MCQ answers into 4 high-level categories (anxiety, mood, social, lifestyle), derives emotion states with intensity levels, determines the primary emotion, calculates risk level, and generates actionable insights. Results are cached in the assessments table's computed_results JSONB column for performance. Webcam emotion detection using @vladmandic/human is optional and currently disabled via a feature flag; when enabled, it provides secondary confidence signals but doesn't drive the primary scoring.

---

## 5. Database / CSV / Storage Save Logic

### Files:
* **Backend**: `backend/database/supabase_client.py` → Supabase client factories
* **Backend**: `backend/services/assessment_service.py` → Assessment data insertion/retrieval
* **Backend**: `backend/services/emotion_service.py` → Emotion data insertion
* **Backend**: `backend/Database_Schema.txt` → Database schema documentation
* **Backend**: `backend/migrations/` → SQL migration files

### DB tables / models / storage files:
**Supabase/PostgreSQL tables:**
- `profiles` → User profile data (id, full_name, date_of_birth, college_name, course_name, course_year)
- `questions` → Assessment questions (id, question_text, category, question_type, max_score, is_reverse_scored, is_active)
- `question_options` → MCQ options (id, question_id, option_text, option_value)
- `assessments` → Assessment sessions (id, user_id, started_at, completed_at, total_score, normalized_score, pressure_level, computed_results JSONB, last_computed_at, answers JSONB)
- `assessment_answers` → MCQ answers (id, assessment_id, question_id, selected_option_id, raw_score, final_score)
- `assessment_text_answers` → Open-ended answers (id, assessment_id, question_id, answer_text)
- `emotion_sessions` → Emotion capture sessions (id, assessment_id, started_at, ended_at)
- `emotion_snapshots` → Webcam emotion snapshots (id, emotion_session_id, emotion_label, confidence, captured_at)

### Insert/update/read logic:
**Assessment submission (assessment_service.py submit_assessment):**
1. Fetches questions and options for validation
2. Processes each answer (Likert: applies reverse scoring if needed; open-ended: validates text)
3. Clears previous answers for idempotency (DELETE from assessment_answers/assessment_text_answers)
4. Inserts MCQ answers into assessment_answers table
5. Inserts text answers into assessment_text_answers table
6. Computes normalized score and pressure level
7. Calls scoring.py compute_results() for category scores and emotion analysis
8. Updates assessments table with completed_at, total_score, normalized_score, pressure_level, computed_results (JSONB cache), last_computed_at, answers (JSONB)

**Results retrieval (assessment_service.py get_assessment_results):**
1. Fetches assessment record by ID and user_id
2. Checks for cached computed_results → returns if present
3. If not cached, calls _compute_and_cache() to recompute from answers
4. Fetches MCQ answers enriched with question text and option text
5. Fetches text answers enriched with question text
6. Returns combined results with cached or computed analysis

**Emotion data (emotion_service.py):**
1. get_or_create_emotion_session() → Creates or retrieves active session for assessment
2. insert_snapshots() → Inserts emotion snapshots with ISO-formatted timestamps
3. aggregate_cv_emotions() → Aggregates snapshots by session, returns average confidence per emotion

### What data is stored at each stage:
- **Signup**: auth.users (Supabase), profiles table (student details)
- **Assessment start**: assessments table (user_id, started_at)
- **Question fetch**: questions + question_options (read-only)
- **Answer submission**: assessment_answers (MCQ), assessment_text_answers (open-ended)
- **Scoring**: assessments.computed_results (JSONB cache), assessments.last_computed_at
- **Emotion capture**: emotion_sessions, emotion_snapshots (if webcam enabled)

### Interview explanation:
All data is stored in Supabase PostgreSQL. User authentication is handled by Supabase Auth, with additional profile data in the profiles table. Assessment questions and options are stored in questions and question_options tables. When users submit assessments, answers are stored in assessment_answers (MCQ) and assessment_text_answers (open-ended) tables. The assessments table tracks session metadata and caches computed results in a JSONB column for performance. Emotion data from webcam capture is stored in emotion_sessions and emotion_snapshots tables. All database operations use the Supabase Python client with either anon or service role credentials depending on the operation.

---

## 6. Dashboard / Results / Report View

### Frontend files/components:
* `frontend/src/pages/Homepage.tsx` → Main dashboard with assessment start and history link
* `frontend/src/pages/Results.tsx` → Detailed results page with charts, insights, recommendations
* `frontend/src/pages/Profile.tsx` → User profile with assessment history and charts
* `frontend/src/components/Results/ScoreGauge.tsx` → Visual score gauge component
* `frontend/src/components/Results/Charts.tsx` → Category charts, emotion charts (lazy-loaded)
* `frontend/src/components/Profile/AssessmentSummary.tsx` → Assessment count summary
* `frontend/src/components/Profile/AssessmentChart.tsx` → Historical score chart
* `frontend/src/components/Profile/AssessmentHistoryCarousel.tsx` → History carousel

### Backend/API files:
* `backend/routers/dashboard.py` → GET /user/dashboard (combined profile + history)
* `backend/routers/assessments.py` → GET /assessments/{id}/results, GET /assessments/history
* `backend/services/assessment_service.py` → get_assessment_results(), get_assessment_history()

### Functions/routes:
* **Frontend**: `getAssessmentResults(assessmentId)` → Fetches results for display
* **Frontend**: `getAssessmentHistory()` → Fetches user's assessment history
* **Backend**: GET /user/dashboard → Returns profile, recent assessments, total count, latest emotion summary
* **Backend**: GET /assessments/{id}/results → Returns assessment results with cached or computed analysis
* **Backend**: GET /assessments/history → Returns all completed assessments for user

### How results are fetched and displayed:
**Results page (Results.tsx):**
1. On mount, fetches results via getAssessmentResults(assessmentId)
2. Backend returns: assessment metadata, MCQ answers (with question/option text), text answers, category_scores, emotion_summary, insights
3. Frontend derives category data from category_scores or falls back to raw mcq_answers
4. Frontend derives emotion levels from emotion_summary
5. Displays:
   - Summary cards: Mental Health Score, Pressure Level, Questions Answered
   - ScoreGauge: Visual gauge of overall score
   - Charts (lazy-loaded): Category bar charts, emotion intensity charts
   - Category Insights: Per-category breakdown with progress bars
   - Emotional State Analysis: Primary emotion, risk level, confidence
   - Personalised Recommendations: Dynamic recommendations based on scores
   - Open-ended Responses: User's text answers

**Profile page (Profile.tsx):**
1. Fetches profile data and assessment history in parallel
2. Displays account information (name, email, college, course, etc.)
3. Displays assessment summary (total count)
4. Displays assessment chart (historical scores over time)
5. Displays assessment history carousel (clickable history cards)

### Interview explanation:
The dashboard consists of the Homepage for starting assessments and the Profile page for viewing history. Results are displayed on the Results page which fetches data from /assessments/{id}/results. The backend returns cached computed results if available, or recomputes them from stored answers. The frontend displays summary cards, a visual score gauge, category charts, emotion analysis, personalized recommendations, and open-ended responses. Historical data is shown on the Profile page with a chart tracking scores over time and a carousel of past assessments.

---

## 7. PDF / Report / Download / Export Logic

### Files:
* **Not found in codebase** → No PDF generation, report download, or CSV export functionality implemented

### How report/export works:
**Not found in codebase** - The project does not currently have PDF generation, report download, or CSV export features. Admin dashboard mentions CSV export via client-side blob download and PDF via window.print() in documentation, but these are not implemented in the actual codebase.

---

## 8. Admin / Management Features

### Files:
* **Backend**: `backend/routers/admin.py` → All admin endpoints
* **Backend**: `backend/core/admin_dependencies.py` → require_admin dependency
* **Frontend**: `frontend/src/services/admin.service.ts` → Admin API client
* **Frontend**: `frontend/src/components/Auth/AdminRoute.tsx` → Admin route guard
* **Frontend**: `frontend/src/components/Admin/AdminLayout.tsx` → Admin layout with sidebar
* **Frontend**: `frontend/src/pages/admin/` → Admin pages (Dashboard, Users, Assessments, Analytics, Questions, Emotions, RiskAlerts, Reports, Settings)

### Routes/components:
* **Backend**: GET /admin/stats → Dashboard overview (total users, assessments, avg score, high-risk count)
* **Backend**: GET /admin/users → List users with pagination and search
* **Backend**: GET /admin/users/{id} → User detail with assessments
* **Backend**: GET /admin/assessments → List assessments with filters
* **Backend**: GET /admin/assessments/{id} → Assessment detail with answers
* **Backend**: GET /admin/questions → List all questions with options
* **Backend**: POST /admin/questions → Create question
* **Backend**: PUT /admin/questions/{id} → Update question
* **Backend**: DELETE /admin/questions/{id} → Soft-delete question (set is_active=false)
* **Backend**: POST /admin/questions/{id}/options → Add option to question
* **Backend**: PUT /admin/questions/{id}/options/{option_id} → Update option
* **Backend**: DELETE /admin/questions/{id}/options/{option_id} → Delete option
* **Backend**: GET /admin/emotions → Emotion analytics (frequency, trends)
* **Backend**: GET /admin/high-risk → List high-risk users
* **Backend**: GET /admin/analytics → Aggregated analytics data (assessments over time, category scores, pressure distribution)
* **Backend**: GET /admin/verify → Verify admin access
* **Frontend**: AdminDashboard, AdminUsers, AdminAssessments, AdminAnalytics, AdminQuestions, AdminEmotions, AdminRiskAlerts, AdminReports, AdminSettings pages

### What admin can do:
- View platform statistics (users, assessments, average scores, high-risk count)
- Manage users (list, search, view details with assessment history)
- View all assessments (list with filters, view details with answers)
- Manage questions (CRUD operations on questions and options)
- View emotion analytics (frequency, trends, dominant emotions)
- View high-risk users (users with high pressure_level assessments)
- View analytics charts (assessments over time, category scores, pressure distribution)
- Verify admin access

### Interview explanation:
The admin dashboard provides comprehensive management capabilities. Admin access is controlled by the ADMIN_EMAILS environment variable checked via the require_admin dependency. Admins can view platform statistics, manage users with search and pagination, view all assessments with filters, perform CRUD operations on questions and options, analyze emotion data, identify high-risk users, and view aggregated analytics. The admin interface uses a dark theme separate from the main app and all admin pages are lazy-loaded for performance.

---

# D. FEATURE-TO-FILE QUICK MAP

| Feature | Main File(s) | Main Function / Route / Component | What it does |
|---------|--------------|-----------------------------------|--------------|
| App entry | backend/main.py, frontend/src/main.tsx | FastAPI app, React root | Backend app initialization, frontend React rendering |
| Login | frontend/src/pages/auth/Login.tsx, backend/routers/auth.py | login(), POST /auth/login | User login with email/password, demo mode support |
| Signup | frontend/src/pages/auth/Signup.tsx, backend/routers/auth.py | signup(), POST /auth/signup | User registration with student details |
| Auth/session | frontend/src/context/AuthContext.tsx, backend/core/auth_dependencies.py | require_auth, useAuth() | JWT token validation, auth state management |
| Main questionnaire | frontend/src/pages/Questionnaire.tsx, frontend/src/hooks/useAssessment.ts | useAssessment(), QuestionCard | Assessment flow with pagination and answer capture |
| Core processing / scoring / ML | backend/services/scoring.py | compute_results() | Answer-based scoring, category aggregation, emotion derivation |
| Save to DB / CSV | backend/services/assessment_service.py, backend/database/supabase_client.py | submit_assessment(), get_supabase_admin() | Answer storage, result caching in Supabase PostgreSQL |
| Dashboard | frontend/src/pages/Homepage.tsx, frontend/src/pages/Profile.tsx | Homepage, Profile | Main dashboard, assessment history, profile management |
| Report / PDF / download | Not found in codebase | N/A | No PDF generation or download features implemented |
| Admin panel | backend/routers/admin.py, frontend/src/pages/admin/AdminDashboard.tsx | require_admin, AdminLayout | User management, question management, analytics, high-risk alerts |

---

# E. DATA FLOW

1. **User logs in / signs up** → Frontend calls POST /auth/login or POST /auth/signup → Supabase Auth validates credentials → Returns JWT access_token → Frontend stores token in localStorage
2. **Frontend calls auth API / Supabase auth** → AuthContext validates token via GET /auth/me → Backend validates via Supabase → Returns user info → AuthContext sets user state
3. **User starts assessment / submits input** → User clicks "Start Assessment" on Homepage → Frontend calls useAssessment().start() → Fetches questions via GET /assessments/questions → Creates session via POST /assessments/start
4. **Backend creates assessment/session record** → Inserts row in assessments table with user_id and started_at → Returns assessment_id
5. **Questions/data are fetched from DB** → GET /assessments/questions queries questions table joined with question_options → Returns active questions with options
6. **User submits answers / content / parameters** → User navigates through questionnaire, answers stored in local state → On submit, POST /assessments/{id}/submit with answers payload
7. **Core processing/scoring/ML logic runs** → Backend validates answers, stores in assessment_answers/assessment_text_answers → Computes scores via scoring.py compute_results() → Caches results in assessments.computed_results JSONB
8. **Results are saved to DB/CSV/cache/history** → Assessment record updated with completed_at, total_score, normalized_score, pressure_level, computed_results cache → Answers stored in separate tables
9. **Dashboard/results API fetches processed results** → GET /assessments/{id}/results checks computed_results cache → If cached, returns immediately → If not, recomputes via _compute_and_cache() → Returns enriched results with question/option text
10. **Frontend displays charts, summaries, and historical trends** → Results.tsx renders summary cards, ScoreGauge, Charts (lazy-loaded), category insights, emotion analysis, recommendations → Profile.tsx displays historical chart and assessment carousel

---

# F. INTERVIEW WALKTHROUGH SCRIPT

## 1. 30-second version

This is a full-stack mental health assessment platform with a FastAPI backend and React frontend. The main entry points are backend/main.py for the API server and frontend/src/main.tsx for the React app. Authentication uses Supabase Auth with JWT tokens stored in localStorage. The core feature is the assessment questionnaire in Questionnaire.tsx managed by the useAssessment hook, which calls backend endpoints in assessments.py. Scoring logic is in backend/services/scoring.py with answer-based computation and caching in the assessments table. Results are displayed in Results.tsx with charts, and there's a comprehensive admin dashboard in admin.py for managing users, questions, and analytics.

## 2. 1-minute version

The project starts with backend/main.py which initializes the FastAPI app, adds CORS middleware, and mounts routers for auth, assessments, dashboard, and admin. The frontend entry is frontend/src/main.tsx which wraps the App in AuthProvider for authentication state. Authentication uses Supabase Auth - signup and login are in auth.py and auth_service.py, with tokens validated via the require_auth dependency. The main assessment flow is in Questionnaire.tsx using the useAssessment hook which fetches questions from /assessments/questions and creates sessions via /assessments/start. When users submit answers, the backend stores them in assessment_answers and assessment_text_answers tables, then computes scores using scoring.py's compute_results function which aggregates answers into category scores, derives emotions, determines risk levels, and generates insights. Results are cached in the assessments.computed_results JSONB column for performance. The Results.tsx page displays these with charts and recommendations. There's also a Profile.tsx for viewing assessment history and a full admin dashboard in admin.py with require_admin dependency checking the ADMIN_EMAILS environment variable.

## 3. "If interviewer asks where X is implemented" quick answers

**Where is login implemented?**
Frontend: frontend/src/pages/auth/Login.tsx with useAuth() hook. Backend: backend/routers/auth.py POST /auth/login endpoint calling AuthService.login() in auth_service.py.

**Where is the main workflow implemented?**
Frontend: frontend/src/pages/Questionnaire.tsx with useAssessment hook in frontend/src/hooks/useAssessment.ts. Backend: backend/routers/assessments.py with AssessmentService in backend/services/assessment_service.py.

**Where is the data stored?**
Supabase PostgreSQL database. Tables: profiles, questions, question_options, assessments, assessment_answers, assessment_text_answers, emotion_sessions, emotion_snapshots. Client accessed via backend/database/supabase_client.py.

**Where is the scoring/processing/ML logic?**
PRIMARY: backend/services/scoring.py - compute_results() function for answer-based scoring. SECONDARY: backend/services/emotion_service.py for webcam emotion data (optional). LEGACY: backend/services/emotion_derivation.py for older emotion derivation.

**Where is dashboard/report logic?**
Frontend: frontend/src/pages/Homepage.tsx (main dashboard), frontend/src/pages/Results.tsx (results display), frontend/src/pages/Profile.tsx (history). Backend: backend/routers/dashboard.py GET /user/dashboard, backend/routers/assessments.py GET /assessments/{id}/results.

**Where is authentication handled?**
Frontend: frontend/src/context/AuthContext.tsx for state, frontend/src/lib/api.ts for token attachment. Backend: backend/core/auth_dependencies.py require_auth dependency, backend/services/auth_service.py for Supabase auth integration.

**Where is deployment/config setup?**
Backend: backend/.env with SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, ADMIN_EMAILS, ALLOWED_ORIGINS. Frontend: frontend/.env with VITE_API_BASE_URL, VITE_BACKEND_BASE_URL. Backend: backend/Procfile for Heroku deployment, backend/runtime.txt for Python version.

---

# G. LIKELY TECHNICAL QUESTIONS FROM THIS CODEBASE

## Q: Walk me through the login flow.
**A:** User enters email/password in Login.tsx, which calls the login() function from AuthContext. This calls the login API function in auth.service.ts, which makes a POST request to /auth/login. The backend's AuthService.login() calls Supabase's sign_in_with_password() with the credentials. If successful, Supabase returns an access_token and refresh_token. The frontend stores the access_token in localStorage and sets it in the axios interceptor. The AuthContext then calls getCurrentUser() via /auth/me to validate the token and fetch user info, setting the user state. Subsequent requests automatically include the Bearer token via axios interceptors.

## Q: How is authentication handled?
**A:** Authentication uses Supabase Auth for user management. On login, Supabase issues a JWT access_token which the frontend stores in localStorage. All API requests include this token via the Authorization header using axios interceptors in lib/api.ts. On the backend, protected endpoints use the require_auth FastAPI dependency, which extracts the Bearer token and validates it via Supabase's get_user() method. Admin endpoints add an additional require_admin dependency that checks the user's email against the ADMIN_EMAILS environment variable whitelist.

## Q: Where do you store the assessment results?
**A:** Assessment results are stored in multiple Supabase PostgreSQL tables. The assessments table stores session metadata (user_id, started_at, completed_at, total_score, normalized_score, pressure_level) and caches computed results in a computed_results JSONB column. Individual answers are stored in assessment_answers for MCQ responses (question_id, selected_option_id, raw_score, final_score) and assessment_text_answers for open-ended responses (question_id, answer_text). This separation allows for detailed answer tracking while maintaining performance through result caching.

## Q: How does the dashboard get its data?
**A:** The main dashboard (Homepage.tsx) doesn't fetch data directly - it's a landing page with navigation. The Profile.tsx page fetches data via two parallel calls: getProfile() and getAssessmentHistory(). The backend provides a combined endpoint at GET /user/dashboard in dashboard.py that returns profile information, recent assessments, total assessment count, and the latest emotion summary in a single request for performance. Historical data is fetched from the assessments table filtered by user_id and ordered by completed_at.

## Q: How is the scoring / ML / analytics logic implemented?
**A:** The primary scoring logic is in backend/services/scoring.py with the compute_results() function. It's answer-based and doesn't require ML or webcam data. The function aggregates MCQ answers into 4 high-level categories (anxiety, mood, social, lifestyle), derives emotion states with intensity levels, determines the primary emotion based on category thresholds, calculates risk level, and generates actionable insights. Results are cached in the assessments.computed_results JSONB column. Webcam emotion detection using @vladmandic/human is optional and provides secondary confidence signals but doesn't drive primary scoring.

## Q: How do frontend and backend communicate?
**A:** Frontend and backend communicate via REST API using axios. The frontend has two axios instances defined in lib/api.ts: api for core endpoints and assessmentApi for assessment-specific endpoints. Both use interceptors to automatically attach the Bearer token from localStorage to all requests. The backend is a FastAPI application with routers organized by feature (auth, assessments, dashboard, admin). CORS is configured via environment variables to allow frontend origins.

## Q: Why did you structure the project this way?
**A:** The project follows a typical full-stack separation with a clear API layer. The backend is organized with routers for API endpoints, services for business logic, and core utilities for cross-cutting concerns like auth. This separation makes the codebase maintainable and testable. The frontend uses React with hooks for state management and components for UI reuse. Lazy loading for admin pages improves performance. The scoring logic is isolated in a separate service to allow for easy modification and testing independent of the API layer.

## Q: How do you prevent unauthorized access?
**A:** Unauthorized access is prevented at multiple layers. On the frontend, ProtectedRoute components check authentication status before rendering protected pages. On the backend, the require_auth dependency validates JWT tokens on every protected endpoint. Admin endpoints add an additional require_admin dependency that checks the user's email against a whitelist in the ADMIN_EMAILS environment variable. The backend also uses Supabase's Row Level Security (RLS) policies on the database for additional data access control.

## Q: How is historical data shown?
**A:** Historical data is shown on the Profile.tsx page. The getAssessmentHistory() function calls GET /assessments/history which queries the assessments table for all completed assessments for the authenticated user, ordered by completed_at in descending order. The frontend displays this data in an AssessmentChart component that shows score trends over time and an AssessmentHistoryCarousel that shows clickable cards for each historical assessment.

## Q: What happens when the user submits the form?
**A:** When the user submits the assessment, the submit() function in useAssessment validates that all questions are answered, then calls submitAssessment() with the answers payload. The backend's submit_assessment() function validates the answers against questions and options, clears any previous answers for idempotency, inserts new answers into assessment_answers and assessment_text_answers tables, computes the normalized score and pressure level, calls scoring.py's compute_results() for category analysis, caches the results in assessments.computed_results JSONB, and returns the assessment_id and results. The frontend then redirects to the results page.

## Q: What would break if this file is removed?
**A:** If backend/main.py is removed, the entire backend API would fail to start. If frontend/src/main.tsx is removed, the React app wouldn't render. If backend/services/scoring.py is removed, assessment submission would fail because compute_results() wouldn't be available. If frontend/src/context/AuthContext.tsx is removed, authentication state wouldn't be managed, breaking all protected routes. If backend/database/supabase_client.py is removed, all database operations would fail.

## Q: Why did you choose this DB/storage structure?
**A:** Supabase was chosen because it provides PostgreSQL database with built-in authentication, reducing the need to implement auth from scratch. The separation of assessments, answers, and text answers into separate tables allows for efficient querying and maintains data normalization. The computed_results JSONB column provides performance benefits by caching expensive scoring computations while still allowing for recomputation if needed. The emotion_sessions and emotion_snapshots tables support optional webcam emotion capture without affecting the core assessment flow.

## Q: How does deployment work?
**A:** The backend is configured for deployment with a Procfile specifying the start command (uvicorn main:app) and runtime.txt specifying the Python version. Environment variables are loaded from .env files. The frontend uses Vite for development and production builds. The frontend .env file specifies API base URLs. CORS is configured via the ALLOWED_ORIGINS environment variable to allow the frontend domain. The project appears ready for deployment on platforms like Heroku, Vercel, or Railway.

## Q: How do you handle errors in the assessment flow?
**A:** The assessment flow uses try-catch blocks at multiple levels. The useAssessment hook has error state that's set if API calls fail. The Questionnaire page displays error messages to users. The backend has comprehensive logging in assessment_service.py to track submission and scoring steps. The frontend has an ErrorBoundary component to catch React rendering errors. API errors are logged to console in assessment.service.ts for debugging.

## Q: What is the purpose of the computed_results cache?
**A:** The computed_results JSONB column in the assessments table caches the output of scoring.py's compute_results() function. This avoids recomputing category scores, emotion analysis, and insights on every results page load. When GET /assessments/{id}/results is called, it first checks for cached results and returns them immediately if present. If not cached, it recomputes and caches the results. This significantly improves performance for the results page.

## Q: How does the optional webcam emotion feature work?
**A:** The webcam emotion feature uses @vladmandic/human library for client-side emotion detection. It's controlled by a feature flag ENABLE_WEBCAM_EMOTION in useAssessment.ts. When enabled, the useWebcamEmotion hook starts the webcam and detects emotions every 5 seconds. Emotion snapshots are sent to the backend and stored in emotion_snapshots table. On assessment submit, these are aggregated and used as a secondary confidence signal. The feature is currently disabled and doesn't affect the primary answer-based scoring.

## Q: How do you ensure data consistency in assessment submission?
**A:** Assessment submission uses idempotency by clearing previous answers before inserting new ones. The submit_assessment() function deletes existing answers from assessment_answers and assessment_text_answers tables for the given assessment_id before inserting new answers. This prevents duplicate submissions and ensures clean state. Transactions are not explicitly used, but the sequential operations with error handling maintain consistency.

## Q: What happens if the scoring logic changes?
**A:** The scoring logic is versioned with a scoring_version field in the computed results. If the scoring algorithm changes, the version can be incremented. The get_assessment_results() function checks the cached version and can trigger recomputation if the version doesn't match. This allows for scoring algorithm updates without breaking historical data. The scoring.py file is isolated, making it easy to modify without affecting other parts of the system.

---

# H. IMPORTANT NOTES / RISKS / GAPS

## Partially implemented features:
- **Webcam emotion detection**: Fully implemented but currently disabled via ENABLE_WEBCAM_EMOTION = false in useAssessment.ts. The feature works but is not active in production.
- **PDF/CSV export**: Mentioned in admin documentation but not implemented in the actual codebase. No PDF generation or CSV download functionality exists.

## Code smells or architectural weaknesses:
- **Demo mode**: Demo login is frontend-only (demo@student.mha / demo1234) and bypasses backend authentication entirely. This could be a security risk if not properly gated.
- **Idempotency via DELETE**: Assessment submission clears previous answers using DELETE before INSERT. This works but could be improved with proper database transactions or upsert operations.
- **Mixed emotion derivation**: There are two emotion derivation systems - the primary scoring.py and the legacy emotion_derivation.py. This creates confusion and maintenance burden.
- **No explicit transactions**: Database operations don't use explicit transactions, which could lead to partial state in error scenarios.

## Potential confusion during code walkthrough:
- **Two scoring systems**: The presence of both scoring.py (primary) and emotion_derivation.py (legacy) may confuse interviewers. Clarify that scoring.py is the current system.
- **Admin auth**: Admin authorization uses environment variable whitelist (ADMIN_EMAILS) rather than a database role, which may seem unusual.
- **Feature flags**: The webcam emotion feature is controlled by a feature flag in code rather than configuration, which may not be immediately obvious.

## Documentation vs code mismatches:
- **Admin CSV/PDF export**: Documentation mentions CSV export via client-side blob and PDF via window.print(), but these features are not implemented in the codebase.
- **Webcam emotion status**: Some documentation may refer to webcam emotion as active, but it's currently disabled via feature flag.

## Deployment considerations:
- **Environment variables**: The project relies heavily on environment variables (.env files) which must be properly configured in production.
- **CORS configuration**: ALLOWED_ORIGINS must be set correctly for the frontend domain in production.
- **Supabase credentials**: Both anon and service role keys are required; service role key must be kept secure.
- **Admin access**: Admin emails must be configured via ADMIN_EMAILS environment variable before deployment.

## Performance considerations:
- **Result caching**: The computed_results JSONB cache significantly improves performance but must be invalidated if scoring logic changes.
- **Lazy loading**: Admin pages are lazy-loaded for performance, but this may cause initial loading delays.
- **N+1 queries**: Some admin endpoints may perform multiple queries (e.g., fetching user emails individually) which could be optimized with batch operations.

## Security considerations:
- **Service role key**: The backend uses the Supabase service role key for admin operations. This key must never be exposed to the frontend.
- **Token storage**: JWT tokens are stored in localStorage, which is vulnerable to XSS attacks. Consider httpOnly cookies for production.
- **Demo mode**: The demo login bypasses authentication entirely and should be disabled in production.
