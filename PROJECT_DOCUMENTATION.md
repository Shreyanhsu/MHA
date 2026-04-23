# Mental Health Assessment (MHA) Platform - Complete Documentation

## 📋 Table of Contents

1. [Project Overview](#project-overview)
2. [Tech Stack](#tech-stack)
3. [Features](#features)
4. [System Architecture](#system-architecture)
5. [Scoring System](#scoring-system)
6. [Emotion Detection System](#emotion-detection-system)
7. [Database Schema](#database-schema)
8. [API Endpoints](#api-endpoints)
9. [Deployment Setup](#deployment-setup)
10. [Environment Variables](#environment-variables)
11. [Known Limitations](#known-limitations)
12. [Future Improvements](#future-improvements)

---

## 1. Project Overview

### Purpose

The Mental Health Assessment (MHA) Platform is a comprehensive web application designed to evaluate and track the mental health and academic stress levels of college students. The system provides:

- **Dynamic questionnaire** with 45 scientifically-designed questions across 9 categories
- **Hybrid scoring system** combining answer-based analysis with optional webcam emotion detection
- **Real-time results** with personalized insights and risk assessment
- **Admin dashboard** for question management and user analytics
- **Assessment history tracking** for longitudinal mental health monitoring

### Target Audience

- **Primary Users:** College students seeking mental health self-assessment
- **Secondary Users:** Counselors and administrators monitoring student wellbeing
- **Admin Users:** Platform administrators managing questions and viewing analytics

---

## 2. Tech Stack

### Frontend

- **Framework:** React 19.2.0
- **Build Tool:** Vite 7.2.4
- **Language:** TypeScript 5.9.3
- **Routing:** React Router DOM 7.11.0
- **Styling:** Tailwind CSS 3.4.17
- **HTTP Client:** Axios 1.13.2
- **Charts:** Recharts 3.8.1
- **Notifications:** React Hot Toast 2.6.0
- **Emotion Detection:** @vladmandic/human 3.3.6 (optional)

### Backend

- **Framework:** FastAPI 0.115.0
- **Server:** Uvicorn 0.32.0 / Gunicorn 21.2.0
- **Language:** Python 3.11.9
- **Validation:** Pydantic 2.10.0
- **Environment:** python-dotenv 1.0.1

### Database & Authentication

- **Database:** Supabase (PostgreSQL)
- **Auth:** Supabase Auth (JWT-based)
- **Storage:** Supabase Storage (for future file uploads)

### AI/ML Components

- **Scoring Engine:** Custom category-based aggregation algorithm
- **Emotion Detection:** @vladmandic/human (TensorFlow.js-based facial analysis)
- **Reverse Scoring:** Automatic score inversion for negatively-worded questions

---

## 3. Features

### 3.1 User Features

#### Authentication
- **Signup:** Email/password registration with profile creation
- **Login:** Secure JWT-based authentication
- **Password Reset:** Email-based password recovery
- **Session Persistence:** Automatic token refresh and session management

#### Assessment Flow
- **Dynamic Questions:** 45 questions loaded from database
- **Category Display:** Visual category badges on each question
- **Progress Tracking:** Real-time progress bar
- **Mixed Question Types:**
  - Likert scale (42 questions): 5-point scale from "Strongly Disagree" to "Strongly Agree"
  - Open-ended (3 questions): Free-text responses for qualitative feedback
- **Reverse Scoring:** Automatic handling of 18 reverse-scored questions
- **Validation:** Required answers before proceeding

#### Results Dashboard
- **Overall Score:** Normalized score (0-100) with pressure level (Low/Moderate/High)
- **Category Breakdown:** 4 high-level categories with individual scores
  - Anxiety & Mental Health
  - Mood & Academic Stress
  - Social Support
  - Lifestyle & Wellbeing
- **Emotion Summary:** Intensity levels (High/Moderate/Low) for each emotion
- **Personalized Insights:** Actionable recommendations based on scores
- **Visual Charts:**
  - Category bar chart
  - Category radar chart
  - Emotion intensity chart
- **Assessment History:** Carousel view of past assessments

#### Profile Management
- **Personal Information:** View and edit profile details
- **Assessment History:** Track progress over time
- **Score Trends:** Visual representation of score changes

### 3.2 Admin Features

#### Dashboard
- **Overview Stats:**
  - Total users
  - Total assessments
  - Average score
  - High-risk users count
- **Quick Actions:** Navigate to key admin sections

#### User Management
- **User List:** Paginated view with search functionality
- **User Details:** View individual user profiles and assessment history
- **Assessment Stats:** Per-user assessment count and latest scores

#### Question Management
- **CRUD Operations:**
  - Create new questions
  - Edit existing questions
  - Soft-delete (deactivate) questions
- **Category Management:** Assign questions to 9 categories
- **Question Types:** Support for Likert and open-text questions
- **Reverse Scoring:** Toggle reverse scoring flag
- **Option Management:** Add/edit/delete answer options via API
- **Filtering:** Filter questions by category
- **Visual Indicators:** Color-coded category badges, reverse-scored tags

#### Analytics
- **Assessments Over Time:** Monthly trends with average scores
- **Category Scores:** Aggregate scores across all assessments
- **Pressure Distribution:** Breakdown of Low/Moderate/High risk levels
- **Emotion Analytics:** Frequency and trends of detected emotions

#### High-Risk Alerts
- **Risk Identification:** List of users with high pressure levels
- **Contact Information:** Email and name for outreach
- **Latest Assessment:** Score and date of most recent assessment

---

## 4. System Architecture

### 4.1 Overall Flow

```
User Registration/Login
        ↓
[Supabase Auth] → JWT Token
        ↓
User Dashboard (Homepage)
        ↓
Start Assessment
        ↓
[Backend] Create Assessment Record
        ↓
Load Questions (45 questions from DB)
        ↓
User Answers Questions
   ↓                    ↓
Likert Answers    Open-Text Answers
        ↓                    ↓
Submit Assessment
        ↓
[Backend] Process Answers
   ↓                    ↓
Score Calculation   Text Storage
        ↓
Reverse Scoring Applied
        ↓
Category Aggregation
        ↓
Emotion Derivation
        ↓
Risk Level Determination
        ↓
Generate Insights
        ↓
Cache Results (computed_results JSONB)
        ↓
Return Results to Frontend
        ↓
Display Results Dashboard
```

### 4.2 Data Flow

#### Question Loading
```
Frontend → GET /assessments/questions
         → Backend queries DB for active questions
         → Returns questions with options
         → Frontend renders question cards
```

#### Assessment Submission
```
Frontend → POST /assessments/{id}/submit
         → Backend validates answers
         → Applies reverse scoring
         → Calculates category scores
         → Derives emotions
         → Determines risk level
         → Generates insights
         → Caches results
         → Returns summary
```

#### Results Retrieval
```
Frontend → GET /assessments/{id}/results
         → Backend checks cache (computed_results)
         → If cached: return immediately
         → If not: recompute from answers
         → Return full results with charts data
```

### 4.3 Caching Strategy

**Purpose:** Minimize computation and database queries

**Implementation:**
- **Cache Location:** `assessments.computed_results` (JSONB column)
- **Cache Key:** `last_computed_at` timestamp
- **Cache Invalidation:** Never (results are immutable once submitted)
- **Fallback:** Recompute from `assessment_answers` if cache missing

**Benefits:**
- Instant results retrieval (no recomputation)
- Consistent results across multiple views
- Reduced database load

---

## 5. Scoring System

### 5.1 Answer → Numeric Mapping

**Likert Scale Questions:**
```
"Strongly Disagree" → 1
"Disagree"          → 2
"Neutral"           → 3
"Agree"             → 4
"Strongly Agree"    → 5
```

**Reverse-Scored Questions:**
```
Raw Score → Final Score
    1     →     5
    2     →     4
    3     →     3
    4     →     2
    5     →     1
```

**Formula:** `final_score = (max_score + 1) - raw_score`

**Example Reverse-Scored Questions:**
- "I feel emotionally stable most of the time."
- "I feel lonely even when I am around others."
- "I have friends or family I can talk to when stressed."

### 5.2 Category Aggregation

**Step 1: Map DB Categories to High-Level Categories**

| Database Category        | High-Level Category | Emotion Label |
|--------------------------|---------------------|---------------|
| mental_health            | anxiety             | anxious       |
| mental_health_reaction   | anxiety             | anxious       |
| behavioral               | anxiety             | anxious       |
| academic_pressure        | mood                | low_mood      |
| academic_performance     | mood                | low_mood      |
| social_support           | social              | isolated      |
| open_ended               | social              | isolated      |
| lifestyle                | lifestyle           | overwhelmed   |
| protective_factors       | lifestyle           | overwhelmed   |

**Step 2: Calculate Category Averages**

```python
for answer in mcq_answers:
    category = CATEGORY_MAP[answer.category]
    category_scores[category].append(answer.final_score)

for category in HIGH_LEVEL_CATEGORIES:
    avg_score = sum(scores) / len(scores)
    category_scores[category] = round(avg_score, 2)
```

**Result:**
```json
{
  "anxiety": 3.5,
  "mood": 2.1,
  "social": 1.8,
  "lifestyle": 2.0
}
```

### 5.3 Emotion Derivation

**Intensity Mapping:**
```python
if score >= 3.0:
    intensity = "high"
elif score >= 2.0:
    intensity = "moderate"
else:
    intensity = "low"
```

**Emotion Summary:**
```json
{
  "anxious": {
    "intensity": "high",
    "score": 3.5,
    "category": "anxiety",
    "label": "Anxiety & Mental Health"
  },
  "low_mood": {
    "intensity": "moderate",
    "score": 2.1,
    "category": "mood",
    "label": "Mood & Academic Stress"
  },
  "isolated": {
    "intensity": "low",
    "score": 1.8,
    "category": "social",
    "label": "Social Support"
  },
  "overwhelmed": {
    "intensity": "moderate",
    "score": 2.0,
    "category": "lifestyle",
    "label": "Lifestyle & Wellbeing"
  }
}
```

### 5.4 Risk Level Determination

```python
avg_score = sum(category_scores.values()) / 4

if normalized_score >= 70 or avg_score >= 4:
    risk_level = "High"
elif normalized_score >= 40 or avg_score >= 3:
    risk_level = "Moderate"
else:
    risk_level = "Low"
```

### 5.5 Insight Generation

**Algorithm:**
1. Identify highest-scoring category
2. Generate category-specific insight
3. Add emotion-specific insights for elevated emotions
4. Add risk warning if score >= 70
5. Add positive reinforcement if all scores low

**Example Insights:**
```
[
  "Your responses indicate significant concerns in Anxiety & Mental Health.",
  "You are showing signs of anxiety that may benefit from relaxation techniques or professional guidance.",
  "Academic and performance pressure appears elevated. Consider time-management strategies and regular breaks.",
  "We strongly recommend speaking with a counselor or mental health professional."
]
```

---

## 6. Emotion Detection System

### 6.1 Hybrid Approach

**Primary: Answer-Based Scoring (Always Active)**
- **Reliability:** High (based on validated questionnaire)
- **Accuracy:** Dependent on honest self-reporting
- **Coverage:** All 4 emotion categories
- **Confidence:** 0.75

**Secondary: Webcam Emotion Detection (Optional)**
- **Reliability:** Low (experimental)
- **Accuracy:** Limited by lighting, angle, facial expressions
- **Coverage:** Basic emotions (happy, sad, angry, neutral, etc.)
- **Confidence:** Variable (0.3-0.8)
- **Status:** Currently disabled (`ENABLE_WEBCAM_EMOTION = false`)

### 6.2 Why Webcam is Not Primary

**Technical Limitations:**
1. **Environmental Factors:** Lighting, camera quality, angle affect accuracy
2. **Expression Variability:** People don't always express emotions facially
3. **Cultural Differences:** Facial expressions vary across cultures
4. **Privacy Concerns:** Users may be uncomfortable with webcam access
5. **Model Limitations:** Pre-trained models not optimized for mental health assessment

**Ethical Considerations:**
1. **Consent:** Requires explicit user permission
2. **Data Privacy:** Facial data is sensitive
3. **Bias:** Models may have demographic biases
4. **Transparency:** Users should understand how data is used

**Design Decision:**
- Webcam emotion detection is **supplementary** only
- Answer-based scoring is the **authoritative** source
- Webcam data (if enabled) is used for validation, not primary scoring
- System functions fully without webcam

### 6.3 Webcam Implementation (When Enabled)

**Technology:** @vladmandic/human (TensorFlow.js)

**Models Used:**
- `blazeface.json` (539KB) - Face detection
- `emotion.json` (820KB) - Emotion classification

**Detection Flow:**
```
Start Assessment
    ↓
Request Webcam Permission
    ↓
Initialize Human Model
    ↓
Capture Frame Every 5 Seconds
    ↓
Detect Face → Extract Emotions
    ↓
Store Emotion Snapshots
    ↓
Submit Assessment
    ↓
Aggregate Emotion Data
    ↓
Compare with Answer-Based Emotions
```

**Aggregation:**
```python
# Count emotion frequency
emotion_counts = Counter([snap.emotion_label for snap in snapshots])

# Find dominant emotion
dominant = emotion_counts.most_common(1)[0][0]

# Calculate confidence
confidence = emotion_counts[dominant] / len(snapshots)
```

---

## 7. Database Schema

### 7.1 Tables Overview

```
auth.users (Supabase managed)
    ↓
profiles (user details)
    ↓
assessments (assessment records)
    ↓ ↓ ↓
    │ │ └→ emotion_sessions
    │ │        ↓
    │ │    emotion_snapshots
    │ │
    │ └→ assessment_text_answers
    │
    └→ assessment_answers
           ↓
       question_options
           ↓
       questions
```

### 7.2 Table Definitions

#### **profiles**
```sql
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id),
  full_name TEXT NOT NULL,
  date_of_birth DATE,
  college_name TEXT,
  course_name TEXT,
  course_year INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Purpose:** Store user profile information

#### **questions**
```sql
CREATE TABLE questions (
  id INTEGER PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  question_text TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN (
    'mental_health', 'academic_performance', 'academic_pressure',
    'mental_health_reaction', 'social_support', 'lifestyle',
    'protective_factors', 'behavioral', 'open_ended'
  )),
  question_type TEXT NOT NULL CHECK (question_type IN ('likert', 'open_text')),
  max_score INTEGER CHECK (max_score >= 1 AND max_score <= 5),
  is_reverse_scored BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Purpose:** Store all assessment questions

**Key Fields:**
- `category`: One of 9 predefined categories
- `question_type`: 'likert' or 'open_text'
- `is_reverse_scored`: Flag for reverse scoring
- `is_active`: Soft-delete flag

#### **question_options**
```sql
CREATE TABLE question_options (
  id INTEGER PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  question_id INTEGER NOT NULL REFERENCES questions(id),
  option_text TEXT NOT NULL,
  option_value INTEGER NOT NULL CHECK (option_value >= 1 AND option_value <= 5)
);
```

**Purpose:** Store answer options for Likert questions

**Default Options:**
```
1: "Strongly Disagree"
2: "Disagree"
3: "Neutral"
4: "Agree"
5: "Strongly Agree"
```

#### **assessments**
```sql
CREATE TABLE assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id),
  started_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  total_score INTEGER,
  normalized_score NUMERIC,
  pressure_level TEXT CHECK (pressure_level IN ('low', 'moderate', 'high')),
  computed_results JSONB,
  last_computed_at TIMESTAMPTZ,
  answers JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Purpose:** Store assessment records and cached results

**Key Fields:**
- `computed_results`: Cached scoring results (JSONB)
- `last_computed_at`: Cache timestamp
- `answers`: Raw answer payload (JSONB)

#### **assessment_answers**
```sql
CREATE TABLE assessment_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID NOT NULL REFERENCES assessments(id),
  question_id INTEGER NOT NULL REFERENCES questions(id),
  selected_option_id INTEGER NOT NULL REFERENCES question_options(id),
  raw_score INTEGER NOT NULL CHECK (raw_score >= 1 AND raw_score <= 5),
  final_score INTEGER NOT NULL CHECK (final_score >= 1 AND final_score <= 5),
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Purpose:** Store Likert question answers

**Key Fields:**
- `raw_score`: Original option value
- `final_score`: After reverse scoring (if applicable)

#### **assessment_text_answers**
```sql
CREATE TABLE assessment_text_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID NOT NULL REFERENCES assessments(id),
  question_id INTEGER NOT NULL REFERENCES questions(id),
  answer_text TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Purpose:** Store open-ended question answers

#### **emotion_sessions**
```sql
CREATE TABLE emotion_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id UUID NOT NULL REFERENCES assessments(id),
  started_at TIMESTAMPTZ DEFAULT NOW(),
  ended_at TIMESTAMPTZ
);
```

**Purpose:** Track webcam emotion detection sessions

#### **emotion_snapshots**
```sql
CREATE TABLE emotion_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  emotion_session_id UUID NOT NULL REFERENCES emotion_sessions(id),
  emotion_label TEXT NOT NULL,
  confidence NUMERIC CHECK (confidence >= 0 AND confidence <= 1),
  captured_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Purpose:** Store individual emotion detections from webcam

---

## 8. API Endpoints

### 8.1 Authentication (`/api/v1/auth`)

#### **POST /api/v1/auth/signup**
**Purpose:** Register new user  
**Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!",
  "full_name": "John Doe",
  "date_of_birth": "2000-01-01",
  "college_name": "Example University",
  "course_name": "Computer Science",
  "course_year": 3
}
```
**Response:**
```json
{
  "user": { "id": "...", "email": "..." },
  "session": { "access_token": "...", "refresh_token": "..." }
}
```

#### **POST /api/v1/auth/login**
**Purpose:** Authenticate user  
**Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123!"
}
```
**Response:**
```json
{
  "user": { "id": "...", "email": "..." },
  "session": { "access_token": "...", "refresh_token": "..." }
}
```

#### **POST /api/v1/auth/logout**
**Purpose:** End user session  
**Headers:** `Authorization: Bearer <token>`  
**Response:** `{ "message": "Logged out successfully" }`

#### **GET /api/v1/auth/me**
**Purpose:** Get current user profile  
**Headers:** `Authorization: Bearer <token>`  
**Response:**
```json
{
  "id": "...",
  "email": "user@example.com",
  "full_name": "John Doe",
  "college_name": "Example University",
  "course_name": "Computer Science",
  "course_year": 3
}
```

### 8.2 Assessments (`/assessments`)

#### **GET /assessments/questions**
**Purpose:** Fetch all active questions  
**Headers:** `Authorization: Bearer <token>`  
**Response:**
```json
[
  {
    "id": 1,
    "question_text": "I feel stressed due to academic responsibilities.",
    "category": "mental_health",
    "question_type": "likert",
    "max_score": 5,
    "is_reverse_scored": false,
    "options": [
      { "id": 1, "text": "Strongly Disagree", "value": 1 },
      { "id": 2, "text": "Disagree", "value": 2 },
      { "id": 3, "text": "Neutral", "value": 3 },
      { "id": 4, "text": "Agree", "value": 4 },
      { "id": 5, "text": "Strongly Agree", "value": 5 }
    ]
  }
]
```

#### **POST /assessments/start**
**Purpose:** Create new assessment  
**Headers:** `Authorization: Bearer <token>`  
**Response:**
```json
{
  "assessment_id": "uuid",
  "started_at": "2024-01-01T00:00:00Z"
}
```

#### **POST /assessments/{assessment_id}/submit**
**Purpose:** Submit assessment answers  
**Headers:** `Authorization: Bearer <token>`  
**Body:**
```json
{
  "answers": [
    { "question_id": 1, "selected_option_id": 4 },
    { "question_id": 2, "selected_option_id": 3 },
    { "question_id": 45, "answer_text": "I feel stressed about exams." }
  ]
}
```
**Response:**
```json
{
  "assessment_id": "uuid",
  "total_score": 120,
  "normalized_score": 65.5,
  "pressure_level": "moderate",
  "completed_at": "2024-01-01T00:30:00Z",
  "emotion_summary": { ... }
}
```

#### **GET /assessments/{assessment_id}/results**
**Purpose:** Get assessment results  
**Headers:** `Authorization: Bearer <token>`  
**Response:**
```json
{
  "assessment_id": "uuid",
  "completed_at": "2024-01-01T00:30:00Z",
  "total_score": 120,
  "normalized_score": 65.5,
  "pressure_level": "moderate",
  "category_scores": {
    "anxiety": 3.5,
    "mood": 2.1,
    "social": 1.8,
    "lifestyle": 2.0
  },
  "emotion_summary": {
    "anxious": { "intensity": "high", "score": 3.5, ... },
    "low_mood": { "intensity": "moderate", "score": 2.1, ... },
    "isolated": { "intensity": "low", "score": 1.8, ... },
    "overwhelmed": { "intensity": "moderate", "score": 2.0, ... }
  },
  "insights": [
    "Your responses indicate significant concerns in Anxiety & Mental Health.",
    "You are showing signs of anxiety that may benefit from relaxation techniques."
  ],
  "mcq_answers": [ ... ],
  "text_answers": [ ... ]
}
```

#### **GET /assessments/history**
**Purpose:** Get user's assessment history  
**Headers:** `Authorization: Bearer <token>`  
**Response:**
```json
[
  {
    "id": "uuid",
    "started_at": "2024-01-01T00:00:00Z",
    "completed_at": "2024-01-01T00:30:00Z",
    "normalized_score": 65.5,
    "pressure_level": "moderate"
  }
]
```

### 8.3 Dashboard (`/dashboard`)

#### **GET /dashboard/stats**
**Purpose:** Get user dashboard statistics  
**Headers:** `Authorization: Bearer <token>`  
**Response:**
```json
{
  "total_assessments": 5,
  "latest_score": 65.5,
  "latest_pressure_level": "moderate",
  "average_score": 60.2,
  "trend": "improving"
}
```

### 8.4 Admin (`/admin`)

**Note:** All admin endpoints require `Authorization: Bearer <admin-token>` and user email must be in `ADMIN_EMAILS` environment variable.

#### **GET /admin/verify**
**Purpose:** Verify admin access  
**Response:** `{ "is_admin": true, "email": "admin@example.com" }`

#### **GET /admin/stats**
**Purpose:** Get admin dashboard statistics  
**Response:**
```json
{
  "total_users": 150,
  "total_assessments": 450,
  "avg_score": 58.3,
  "high_risk_users": 12
}
```

#### **GET /admin/users**
**Purpose:** List all users  
**Query Params:** `?search=john&page=1&page_size=20`  
**Response:**
```json
{
  "users": [ ... ],
  "total": 150,
  "page": 1,
  "page_size": 20
}
```

#### **GET /admin/questions**
**Purpose:** List all questions with options  
**Response:**
```json
{
  "questions": [
    {
      "id": 1,
      "question_text": "...",
      "category": "mental_health",
      "question_type": "likert",
      "max_score": 5,
      "is_reverse_scored": false,
      "is_active": true,
      "options": [ ... ]
    }
  ]
}
```

#### **POST /admin/questions**
**Purpose:** Create new question  
**Body:**
```json
{
  "question_text": "I feel confident in my abilities.",
  "category": "mental_health",
  "question_type": "likert",
  "max_score": 5,
  "is_reverse_scored": false
}
```

#### **PUT /admin/questions/{question_id}**
**Purpose:** Update question  
**Body:** `{ "question_text": "Updated text", "category": "lifestyle" }`

#### **DELETE /admin/questions/{question_id}**
**Purpose:** Soft-delete question (sets `is_active = false`)

#### **POST /admin/questions/{question_id}/options**
**Purpose:** Add option to question  
**Body:** `{ "option_text": "Sometimes", "option_value": 3 }`

#### **PUT /admin/questions/{question_id}/options/{option_id}**
**Purpose:** Update option  
**Body:** `{ "option_text": "Rarely" }`

#### **DELETE /admin/questions/{question_id}/options/{option_id}**
**Purpose:** Delete option

#### **GET /admin/analytics**
**Purpose:** Get analytics data for charts  
**Response:**
```json
{
  "assessments_over_time": [ ... ],
  "category_scores": [ ... ],
  "pressure_distribution": [ ... ]
}
```

#### **GET /admin/high-risk**
**Purpose:** Get list of high-risk users  
**Response:**
```json
{
  "high_risk_users": [
    {
      "user_id": "uuid",
      "full_name": "John Doe",
      "email": "john@example.com",
      "normalized_score": 85.5,
      "pressure_level": "high",
      "last_assessment_date": "2024-01-01T00:30:00Z"
    }
  ],
  "total": 12
}
```

---

## 9. Deployment Setup

### 9.1 Frontend Deployment (Vercel)

#### **Prerequisites**
- Vercel account
- GitHub repository connected to Vercel

#### **Build Configuration**

**Build Command:**
```bash
npm run build
```

**Output Directory:**
```
dist
```

**Install Command:**
```bash
npm install
```

#### **Environment Variables**

Set in Vercel Dashboard → Settings → Environment Variables:

```
VITE_API_BASE_URL=https://your-backend.onrender.com/api/v1
VITE_BACKEND_BASE_URL=https://your-backend.onrender.com
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

#### **Routing Configuration**

File: `frontend/vercel.json`
```json
{
  "routes": [
    {
      "src": "^/(assets/.*|models/.*|.*\\.(js|css|png|jpg|jpeg|svg|ico|json|bin))$",
      "dest": "/$1"
    },
    {
      "src": "/(.*)",
      "dest": "/index.html"
    }
  ]
}
```

**Purpose:** Ensure SPA routing works correctly (all routes serve `index.html`)

#### **Deployment Steps**

1. Push code to GitHub
2. Import repository in Vercel
3. Set environment variables
4. Deploy
5. Verify deployment at `https://your-app.vercel.app`

### 9.2 Backend Deployment (Render / Railway / Heroku)

#### **Prerequisites**
- Render/Railway/Heroku account
- GitHub repository

#### **Build Configuration**

**Start Command:**
```bash
gunicorn main:app --workers 4 --worker-class uvicorn.workers.UvicornWorker --bind 0.0.0.0:$PORT
```

**Build Command:**
```bash
pip install -r requirements.txt
```

**Python Version:**
```
python-3.11.9
```

#### **Environment Variables**

Set in platform dashboard:

```
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
SUPABASE_ANON_KEY=your-anon-key
ALLOWED_ORIGINS=https://your-app.vercel.app,https://www.your-app.vercel.app
ADMIN_EMAILS=admin@example.com,admin2@example.com
```

#### **Files Required**

**`Procfile`** (for Heroku):
```
web: gunicorn main:app --workers 4 --worker-class uvicorn.workers.UvicornWorker --bind 0.0.0.0:$PORT
```

**`runtime.txt`**:
```
python-3.11.9
```

**`requirements.txt`**:
```
fastapi==0.115.0
uvicorn[standard]==0.32.0
python-dotenv==1.0.1
supabase==2.10.0
pydantic==2.10.0
gunicorn==21.2.0
email-validator==2.1.0.post1
```

#### **Deployment Steps**

1. Push code to GitHub
2. Create new web service in Render/Railway
3. Connect GitHub repository
4. Set environment variables
5. Set start command
6. Deploy
7. Verify deployment at `https://your-backend.onrender.com/health`

### 9.3 Database Setup (Supabase)

#### **Create Project**
1. Go to [supabase.com](https://supabase.com)
2. Create new project
3. Note down:
   - Project URL
   - Anon key
   - Service role key

#### **Run Migrations**

Execute in Supabase SQL Editor:

1. **Create Tables:** Use schema from `backend/Database_Schema.txt`
2. **Seed Questions:** Run `backend/migrations/001_update_categories_and_seed_questions.sql`
3. **Verify:** Run queries from `backend/migrations/VERIFICATION_QUERIES.sql`

#### **Enable Row Level Security (RLS)**

**For `profiles` table:**
```sql
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);
```

**For `assessments` table:**
```sql
ALTER TABLE assessments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own assessments"
  ON assessments FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own assessments"
  ON assessments FOR INSERT
  WITH CHECK (auth.uid() = user_id);
```

**For `questions` table:**
```sql
ALTER TABLE questions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active questions"
  ON questions FOR SELECT
  USING (is_active = true);
```

---

## 10. Environment Variables

### 10.1 Frontend Environment Variables

**File:** `frontend/.env` (create from `.env.example`)

```bash
# API Configuration
VITE_API_BASE_URL=https://your-backend.onrender.com/api/v1
VITE_BACKEND_BASE_URL=https://your-backend.onrender.com

# Supabase Configuration
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

**Usage:**
- `VITE_API_BASE_URL`: Base URL for `/api/v1/*` endpoints (auth, profile)
- `VITE_BACKEND_BASE_URL`: Base URL for `/assessments/*` and `/admin/*` endpoints
- `VITE_SUPABASE_URL`: Supabase project URL
- `VITE_SUPABASE_ANON_KEY`: Supabase anonymous key (public, safe to expose)

### 10.2 Backend Environment Variables

**File:** `backend/.env` (create from `.env.example`)

```bash
# Supabase Configuration
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
SUPABASE_ANON_KEY=your-anon-key-here

# CORS Configuration
ALLOWED_ORIGINS=https://your-app.vercel.app,https://www.your-app.vercel.app

# Admin Configuration
ADMIN_EMAILS=admin@example.com,admin2@example.com
```

**Usage:**
- `SUPABASE_URL`: Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY`: Service role key (NEVER expose to frontend)
- `SUPABASE_ANON_KEY`: Anonymous key (used for client-side auth)
- `ALLOWED_ORIGINS`: Comma-separated list of allowed frontend origins
- `ADMIN_EMAILS`: Comma-separated list of admin user emails

**Security Notes:**
- **NEVER** commit `.env` files to Git
- **NEVER** expose `SUPABASE_SERVICE_ROLE_KEY` to frontend
- Use different keys for development and production
- Rotate keys if compromised

---

## 11. Known Limitations

### 11.1 Webcam Emotion Detection
- **Accuracy:** Limited by lighting, camera quality, facial expressions
- **Reliability:** Not suitable as primary scoring method
- **Privacy:** Requires explicit user consent
- **Performance:** May slow down on low-end devices
- **Status:** Currently disabled by default

### 11.2 Self-Reporting Bias
- **Honesty:** Results depend on honest user responses
- **Social Desirability:** Users may answer what they think is "correct"
- **Mood Influence:** Current mood may skew responses
- **Mitigation:** Use reverse-scored questions to detect inconsistencies

### 11.3 Question Limitations
- **Cultural Context:** Questions designed for college students
- **Language:** Currently English only
- **Scope:** Focuses on academic stress, not clinical diagnosis
- **Updates:** Requires admin intervention to modify questions

### 11.4 Performance
- **Initial Load:** Large Human.js model (1.4MB) if webcam enabled
- **Database Queries:** Multiple queries for results page (mitigated by caching)
- **Concurrent Users:** Limited by backend server capacity

### 11.5 Data Privacy
- **Storage:** All data stored in Supabase (third-party)
- **Retention:** No automatic data deletion policy
- **Export:** No user data export feature yet
- **Anonymization:** No anonymization for admin analytics

### 11.6 Accessibility
- **Screen Readers:** Limited testing with assistive technologies
- **Keyboard Navigation:** Not fully optimized
- **Color Contrast:** May not meet WCAG AAA standards
- **Mobile:** Optimized but not extensively tested on all devices

---

## 12. Future Improvements

### 12.1 Short-Term (1-3 months)

#### **Enhanced Admin UI**
- Inline option editing in admin panel
- Drag-and-drop question reordering
- Bulk question import/export (CSV/JSON)
- Question preview before publishing

#### **User Experience**
- Assessment progress saving (resume later)
- Email notifications for high-risk scores
- Downloadable PDF reports
- Shareable results (anonymized)

#### **Analytics**
- Per-question score distribution
- Longitudinal trend analysis
- Cohort comparisons (by college, course, year)
- Export analytics to CSV

#### **Accessibility**
- WCAG 2.1 AA compliance
- Full keyboard navigation
- Screen reader optimization
- High contrast mode

### 12.2 Mid-Term (3-6 months)

#### **Machine Learning**
- Train custom emotion detection model on mental health data
- Predictive analytics for risk assessment
- Anomaly detection for unusual response patterns
- Personalized question recommendations

#### **Multilingual Support**
- Spanish, Hindi, Mandarin translations
- RTL language support
- Culturally-adapted questions

#### **Mobile App**
- React Native mobile app
- Push notifications for reminders
- Offline assessment capability
- Biometric authentication

#### **Integrations**
- Google Calendar integration for scheduling
- Slack/Teams notifications for admins
- Zapier integration for workflows
- Export to Google Sheets

### 12.3 Long-Term (6-12 months)

#### **Advanced Features**
- **Chatbot Counselor:** AI-powered conversational support
- **Peer Support:** Anonymous peer-to-peer chat
- **Resource Library:** Articles, videos, coping strategies
- **Goal Tracking:** Set and track mental health goals
- **Mood Journaling:** Daily mood tracking with insights

#### **Clinical Integration**
- **Therapist Portal:** Allow counselors to view student results (with consent)
- **Appointment Booking:** Integrated scheduling with campus counseling
- **Crisis Intervention:** Automatic alerts for high-risk scores
- **Treatment Tracking:** Monitor progress during therapy

#### **Research Features**
- **Data Anonymization:** Export anonymized data for research
- **A/B Testing:** Test different question sets
- **Longitudinal Studies:** Track cohorts over years
- **Publication Support:** Generate research-ready datasets

#### **Scalability**
- **Microservices Architecture:** Split backend into services
- **CDN Integration:** Faster global asset delivery
- **Database Sharding:** Handle millions of users
- **Real-time Updates:** WebSocket-based live dashboards

---

## 13. Development Workflow

### 13.1 Local Development Setup

#### **Frontend**
```bash
cd frontend
npm install
cp .env.example .env
# Edit .env with local backend URL
npm run dev
# Access at http://localhost:5173
```

#### **Backend**
```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
# Edit .env with Supabase credentials
uvicorn main:app --reload
# Access at http://localhost:8000
```

### 13.2 Testing

#### **Frontend**
```bash
npm run build  # Check for TypeScript errors
npm run lint   # Check for linting errors
```

#### **Backend**
```bash
pytest tests/  # Run unit tests (if available)
```

### 13.3 Git Workflow

```bash
# Create feature branch
git checkout -b feature/your-feature-name

# Make changes and commit
git add .
git commit -m "feat: add new feature"

# Push to GitHub
git push origin feature/your-feature-name

# Create pull request on GitHub
```

---

## 14. Troubleshooting

### 14.1 Common Issues

#### **Frontend: "Missing API base URLs" error**
**Cause:** Environment variables not loaded  
**Solution:** Ensure `.env` file exists and contains all required variables

#### **Frontend: 401 Unauthorized errors**
**Cause:** Token expired or invalid  
**Solution:** Logout and login again to refresh token

#### **Backend: CORS errors**
**Cause:** Frontend origin not in `ALLOWED_ORIGINS`  
**Solution:** Add frontend URL to `ALLOWED_ORIGINS` environment variable

#### **Backend: "Assessment not found" error**
**Cause:** Assessment ID mismatch or user_id mismatch  
**Solution:** Verify assessment belongs to authenticated user

#### **Database: "Category constraint violation"**
**Cause:** Invalid category value  
**Solution:** Ensure category is one of 9 allowed values

#### **Build: TypeScript errors**
**Cause:** Type mismatches or missing types  
**Solution:** Run `npm run build` and fix reported errors

### 14.2 Debug Mode

#### **Frontend**
```bash
# Enable verbose logging
VITE_DEBUG=true npm run dev
```

#### **Backend**
```bash
# Enable debug logging
uvicorn main:app --reload --log-level debug
```

---

## 15. Contributing

### 15.1 Code Style

#### **Frontend**
- Use TypeScript for all new files
- Follow ESLint rules (`npm run lint`)
- Use functional components with hooks
- Prefer named exports over default exports

#### **Backend**
- Follow PEP 8 style guide
- Use type hints for all functions
- Document functions with docstrings
- Keep functions under 50 lines

### 15.2 Commit Messages

Follow [Conventional Commits](https://www.conventionalcommits.org/):

```
feat: add new feature
fix: fix bug
docs: update documentation
style: format code
refactor: refactor code
test: add tests
chore: update dependencies
```

---

## 16. License & Credits

### 16.1 License

This project is proprietary and confidential. All rights reserved.

### 16.2 Credits

**Technologies:**
- React, Vite, TypeScript
- FastAPI, Python
- Supabase, PostgreSQL
- TailwindCSS, Recharts
- @vladmandic/human (TensorFlow.js)

**Team:**
- [Your Name] - Full-Stack Developer

---

## 17. Contact & Support

**Technical Support:** support@example.com  
**Admin Access:** admin@example.com  
**Bug Reports:** GitHub Issues  
**Feature Requests:** GitHub Discussions  

---

**Last Updated:** April 23, 2026  
**Version:** 1.0.0  
**Status:** ✅ Production Ready
