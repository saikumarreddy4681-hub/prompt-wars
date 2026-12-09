# The Lost & Found Detective

> **"Every Lost Item Has a Way Home."**  
> AI-Powered Multi-Agent Lost & Found Management Platform  
> **University:** Aurora Deemed to be University • **Hackathon:** Prompt Wars 2026

## Team Members (Six Students — One AI-Powered Mission)

| Role | Name | Registration Number |
| :--- | :--- | :--- |
| **Team Leader** | Peddireddy Sai Kumar Reddy | `252U1R8075` |
| **Team Member** | Anesh | `252U1R6057` |
| **Team Member** | Saidinesh | `252U1R1013` |
| **Team Member** | Charan | `252U1R8079` |
| **Team Member** | Sivamani | `252U1R8076` |
| **Team Member** | Raghavendra | `252U1R8052` |

---

## 1. Hackathon Overview & Differentiation

Most campus Lost & Found portals are passive bulletin boards that force students to scroll through dozens of vague listings and manually coordinate handovers—often risking privacy leaks or false claims.

**The Lost & Found Detective** replaces manual guesswork with **five specialized, collaborating AI agents** coordinated by a **Central AI Orchestrator**:

1. **Agent 1 — Image Detective**: Analyses uploaded item photographs using Gemini Vision (`@google/generative-ai`)—extracting primary/secondary colors, category, shape, material, brand/text, and visual tags into structured JSON. Includes a clearly labelled deterministic metadata fallback when `GEMINI_API_KEY` is omitted.
2. **Agent 2 — Description Detective**: Parses natural-language item descriptions, extracts semantic keywords, and compares distinctive details across reports.
3. **Agent 3 — Location & Time Detective**: Evaluates campus zone proximity (using Haversine distance across campus coordinates + building cue matching) and temporal compatibility between lost and found timestamps.
4. **Agent 4 — Matching Detective**: Combines weighted signals (`Image 35%`, `Description 25%`, `Category 15%`, `Location 15%`, `Date/Time 10%` — all admin-configurable), assigns a `0–100` score and classification (`Strong potential match`, `Possible match`, `Weak match`, `Low priority`), and generates human-readable match explanations.
5. **Agent 5 — Verification & Recovery Agent**: Generates private ownership verification questions, evaluates claimant answers against hidden finder clues (without ever exposing private answers to the other user), flags inconsistencies, notifies users, and escalates to an Administrator for final human approval.

> **Responsible AI Rule**: Visual similarity or match confidence *never* proves ownership or auto-approves handover. Every recovery requires private ownership verification and human Administrator review.

---

## 2. Project Architecture Diagram

```mermaid
flowchart TD
    U[Student / Finder / Admin] -->|React + Vite + Tailwind UI| API[Express REST API + JWT + Rate Limiter]
    API --> DB[(MongoDB Atlas / Mongoose)]
    API -->|Photo Upload| STORE[Cloudinary or Local /uploads]
    API -->|Triggers| ORCH[Central AI Orchestrator]

    ORCH --> A1[Agent 1: Image Detective<br/>Gemini Vision / Fallback]
    ORCH --> A2[Agent 2: Description Detective<br/>Semantic NLP]
    ORCH --> A3[Agent 3: Location & Time Detective<br/>Spatial + Temporal]

    A1 --> A4[Agent 4: Matching Detective<br/>Weighted 0-100 Score & Explanation]
    A2 --> A4
    A3 --> A4

    A4 -->|Candidate >= Threshold| A5[Agent 5: Verification & Recovery Agent<br/>Private Questions & Consistency Check]
    A5 -->|In-App + Optional SMTP| NOTIF[Notification Service]
    A5 -->|Escalates| ADMIN[Administrator Review & Approval]
    ADMIN -->|Handover Complete| REC[RECOVERED]
    ORCH --> LOG[(AgentActivity Audit Log)]
```

---

## 3. Folder Structure

```text
lost-found-detective/
├── backend/
│   ├── config/          # DB connector (Atlas + Memory fallback), constants & campus zones
│   ├── controllers/     # Auth, Lost, Found, AI, Verification, Notification, Recovery, Admin
│   ├── middleware/      # JWT protect/authorize, Multer/Cloudinary upload, rate limits, error handler
│   ├── models/          # User, LostItem, FoundItem, Match, Verification, Notification, Recovery, AgentActivity, Category
│   ├── routes/          # Modular Express REST routers
│   ├── services/
│   │   ├── ai/          # Gemini Vision + transparent fallback image analysis
│   │   ├── agents/      # 5 specialized AI agents + Central AI Orchestrator
│   │   └── notifications/
│   ├── tests/           # End-to-end automated workflow integration tests
│   ├── utils/           # Hackathon demo seed data & runner
│   ├── .env.example
│   └── server.js
└── frontend/
    └── src/
        ├── components/  # AgentPipelineVisual, ProtectedRoute, StatusBadge
        ├── context/     # AuthContext with JWT & unread notification count
        ├── layouts/     # Responsive dark-navy DashboardLayout
        ├── pages/       # All 17 application pages
        ├── services/    # Axios client + asset URL resolver
        ├── App.jsx
        └── main.jsx
```

---

## 4. Local Setup & Run Commands

### Prerequisites
- Node.js v18+ (tested on Node v26.13.1)
- npm 9+
- Optional: MongoDB Atlas URI, Gemini API Key, Cloudinary credentials (works out-of-the-box locally with `USE_MEMORY_DB=true` and local `/uploads`!)

### Step 1: Configure Backend Environment
```bash
cd lost-found-detective/backend
cp .env.example .env
```
Edit `.env` if you want to connect MongoDB Atlas (`MONGODB_URI=...`), Gemini Vision (`GEMINI_API_KEY=...`), or Cloudinary. For instant local demo mode, leave `USE_MEMORY_DB=true`.

### Step 2: Install Dependencies
```bash
cd lost-found-detective/backend
npm install

cd ../frontend
npm install
```

### Step 2: Create Initial Administrator Account (Required for `/admin/login`)
Administrator accounts are provisioned securely via the backend script—never through public registration:
```bash
cd lost-found-detective/backend
npm run seed:admin
```
This reads `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` from `.env`, hashes the password with `bcrypt`, and creates the admin account in MongoDB (skipping duplicates).

### Step 3: Start Backend & Frontend
Terminal 1 (Backend on `http://localhost:5000`):
```bash
cd lost-found-detective/backend
npm run dev
```

Terminal 2 (Frontend on `http://localhost:5173`):
```bash
cd lost-found-detective/frontend
npm run dev
```

---

## 5. Demo Accounts & Judge Walkthrough

On startup (`SEED_DEMO_DATA=true`), the database seeds clearly labelled **demo accounts and demo records**:

| Role | Email | Password |
| :--- | :--- | :--- |
| **Demo Student (Owner)** | `alex.student@campus.edu` | `Student@123` |
| **Demo Finder** | `maya.finder@campus.edu` | `Student@123` |
| **Demo Administrator** | `detective.admin@campus.edu` | `Admin@123` |

### 3-Minute Hackathon Demo Script for Judges
1. **Landing Page (`/`)**: Highlight the headline *"Lost Something? Let AI Find It."*, live database counters, and the 5-Agent Architecture diagram.
2. **One-Click Demo Student Login (`/login`)**: Click **Demo Student**.
3. **Report a Lost Item (`/report-lost`)** or inspect existing **Black Nylon Tech Backpack** match (`/matches`):
   - Show how Agent 1, Agent 2, Agent 3, and Agent 4 combine into an explainable `0–100` confidence breakdown.
4. **Live Agent Execution Monitor (`/agents`)**: Show the `traceId`, each agent's structured input/output, execution timing in `ms`, and explicit `gemini` vs `fallback` mode transparency.
5. **Private Ownership Verification (`/verification/:matchId`)**: Answer the Agent 5 verification questions for the backpack. Show that private answers are never exposed to the finder.
6. **Administrator Review & Analytics (`/admin` & `/admin/analytics`)**: Sign in as **Demo Admin**, inspect claimant private answers in the review queue, click **Approve** → **Mark Recovered**, tune matching weights, and explore interactive Recharts analytics.

---

## 6. REST API Reference

| Group | Method & Endpoint | Description |
| :--- | :--- | :--- |
| **Auth** | `POST /api/auth/register` | Register student account (bcrypt + JWT + HttpOnly cookie) |
| | `POST /api/auth/login` | Authenticate student by Registration No or Email |
| | `POST /api/auth/admin/login` | Dedicated Administrator portal login (strict `admin` role check) |
| | `POST /api/auth/logout` | Clear HttpOnly session cookie |
| | `POST /api/auth/forgot-password` | Queue password reset instructions |
| | `GET /api/auth/me` | Current authenticated user |
| | `PUT /api/auth/profile` | Update user profile & contact preferences |
| **Lost** | `POST /api/lost` | Submit lost item + trigger 5-agent orchestrator |
| | `GET /api/lost` | List lost items (filters: `mine`, `category`, `status`, `search`) |
| | `GET /api/lost/:id` | Get lost report + candidate matches |
| | `PUT /api/lost/:id` / `DELETE /api/lost/:id` | Update / delete own report |
| **Found** | `POST /api/found` | Submit found item + auto-search lost reports |
| | `GET /api/found` / `GET /api/found/:id` | List / inspect found items (private clues masked) |
| | `PUT /api/found/:id` / `DELETE /api/found/:id` | Update / delete own found report |
| **AI** | `POST /api/ai/analyze-image` | Preview Agent 1 image analysis |
| | `POST /api/ai/find-matches` | Trigger AI matching scan |
| | `GET /api/ai/matches` / `GET /api/ai/matches/:id` | Fetch explainable match scores & agent traces |
| | `GET /api/ai/agents/activity` | Live agent execution log & latency stats |
| **Verify** | `POST /api/verification/:matchId/questions` | Generate private questions via Agent 5 |
| | `POST /api/verification/:matchId/submit` | Submit private answers & escalate to Admin Review |
| | `GET /api/verification/:matchId` | Fetch verification session (claimant/admin only) |
| **Notify** | `GET /api/notifications` | Fetch in-app notifications & unread count |
| | `PATCH /api/notifications/:id/read` | Mark single notification read |
| **Recovery** | `POST /api/recovery/request` | Initiate recovery workflow |
| | `PATCH /api/recovery/:id/status` | Admin approve/reject/mark recovered (or user cancel) |
| | `GET /api/recovery` | Track recovery timeline |
| **Admin** | `GET /api/admin/dashboard` / `GET /api/admin/analytics` | KPIs + interactive chart aggregations |
| | `GET /api/admin/students` / `PATCH /api/admin/users/:id` | Search students by Reg No & manage access |
| | `GET /api/admin/lost-reports` / `GET /api/admin/found-reports` | Paginated, searchable & filterable reports |
| | `GET /api/admin/matches` / `PATCH /api/admin/matches/:id` | Review & approve/reject AI match suggestions |
| | `GET /api/admin/verifications` / `PATCH /api/admin/verifications/:id` | Review private answers & approve/reject claims |
| | `GET /api/admin/recovery` / `PATCH /api/admin/recovery/:id` | Manage handover approvals & completions |
| | `GET /api/admin/agents/activity` | Admin-protected AI agent activity logs |
| | `GET/POST/DELETE /api/admin/categories` | Manage item categories |
| | `GET/PUT /api/admin/weights` | Configure Matching Engine weights |

---

## 7. Testing Instructions

Run the end-to-end backend integration suite (tests registration, login, lost & found submission, 5-agent orchestration, match scoring, private verification, privacy isolation, admin approval, notifications, and analytics):

```bash
cd lost-found-detective/backend
npm test
```

Build the frontend production bundle to verify zero TypeScript/Vite/Tailwind errors:

```bash
cd lost-found-detective/frontend
npm run build
```

---

## 8. Deployment Instructions

1. **Database**: Create a free M0 cluster on **MongoDB Atlas**, whitelist your backend host, and set `MONGODB_URI` & `USE_MEMORY_DB=false`.
2. **Backend (Render / Railway / Fly.io)**:
   - Root directory: `lost-found-detective/backend`
   - Start command: `npm start`
   - Set environment variables: `PORT`, `CLIENT_URL`, `MONGODB_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, `CLOUDINARY_*`.
3. **Frontend (Vercel / Netlify)**:
   - Root directory: `lost-found-detective/frontend`
   - Build command: `npm run build`, Output directory: `dist`
   - Set `VITE_API_URL=https://your-backend-domain/api` and `VITE_BACKEND_ORIGIN=https://your-backend-domain`.
