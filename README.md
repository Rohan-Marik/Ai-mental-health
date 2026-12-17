MindWell — AI-Based Mental Wellbeing Support

MindWell is a privacy-first, non-clinical mental-wellbeing companion designed for adults (18+) in India. It combines 60-second self-reported check-ins, a deterministic 0–100% Wellbeing Balance Percentage, clinician-reviewed everyday basic remedies, multi-mode guided exercise timers (breathing, gentle yoga, and grounding), a safety-bounded Guided Wellbeing Assistant, an encrypted Private Journal, and persistent one-tap access to verified Indian helplines.

Product Boundary (Non-Clinical): MindWell is a self-guided wellbeing and educational tool. It does not diagnose mental health conditions, provide psychotherapy, prescribe medications or supplements, replace a licensed clinician, or provide 24/7 crisis monitoring.

Live Deployment
Frontend (Web PWA): https://ai-mental-health-2-sedk.onrender.com/
Backend API: https://ai-mental-health-isca.onrender.com
API Health Check: https://ai-mental-health-isca.onrender.com/api/v1/health
1. Problem Statement

Everyday stress, anxiety-like feelings, burnout, sleep disruption, and emotional strain often go unrecognised or unaddressed in India due to social stigma, cost barriers, uncertainty around where to start, and limited access to mental-health professionals. Existing digital alternatives suffer from critical gaps:

Unsafe or Overconfident General-Purpose Chatbots: Unconstrained LLMs can hallucinate remedies, offer inappropriate clinical claims, or fail to escalate safely during acute distress.
Passive Content Libraries: Static wellness apps provide generic articles without immediate, structured feedback on a user's current state or built-in guided practice timers.
Lack of Privacy & Data Agency: Many wellbeing tools rely on opaque data collection, ad tracking, or streak/retention dark patterns—eroding trust, particularly around sensitive emotional reflections.
Disconnected Crisis Support: First-time help seekers often do not know which verified Indian helplines to call, what to expect on the call, or how to reach help without creating an account first.
2. Approach

MindWell addresses these gaps through a deterministic-first, safety-bounded, privacy-by-design architecture where core scoring, recommendations, timers, and safety gates work reliably even without an external AI provider.

2.1 Core Product & Safety Principles
Strict Adult-First Gate (18+, DPDP Act 2023): Onboarding confirms adult eligibility (age >= 18 and explicit confirmation) and captures granular, unbundled consents (essential_service required; ai_reflection, push_reminders, and privacy_safe_telemetry optional and unchecked by default). Visitors under 18 are blocked before any personal data is stored and routed to public Child Helpline (1098) and Tele-MANAS (14416) information.
Public Help Now Without Login: Verified Indian support contacts—Tele-MANAS (14416 / 1-800-891-4416), ERSS (112), and Child Helpline (1098 public notice)—remain accessible on /help-now without registration or check-in completion.
No Dark Patterns: No advertising, behavioural ad tracking, streak counters, or leaderboards.
2.2 Deterministic Wellbeing Balance Scoring (packages/domain)

Upon submitting an optional 1–5 check-in (Mood, Stress, Energy, Sleep Quality — any dimension can be skipped), MindWell computes a deterministic 0–100% Wellbeing Balance Percentage completely offline:

Positive dimensions (Mood, Energy, Sleep Quality): 
score_pct
=
round
(
value
−
1
4
×
100
)
score_pct=round(
4
value−1
	​

×100)
Inverted dimension (Stress): 
calm_pct
=
round
(
5
−
stress_value
4
×
100
)
calm_pct=round(
4
5−stress_value
	​

×100)
Overall Percentage: Arithmetic mean of answered dimensions (or null if all are skipped), mapped to neutral, non-alarmist tiers:
0–34%: Low Balance / High Strain
35–69%: Moderate Balance
70–100%: Steady Balance
2.3 Two-Stage Explainable Recommendation Engine (packages/domain, packages/content)

Rather than letting an LLM invent self-care advice, recommendations are generated deterministically from a clinician-reviewed catalogue (SEED_RESOURCES and SEED_TIMER_PRESETS):

Stage 1 (Eligibility Filter): Keeps only published, non-expired (review_due_at > now) items matching the user's language (en fallback) and excluding muted categories.
Stage 2 (Threshold Ranking): Scores and explains up to 3 basic remedies (e.g., Cool Water Sip & 60-Second Shoulder Drop, 20-20-20 Eye Break & Gentle Neck Release, Morning Sunlight & Daylight Refresh, Warm Wind-Down & Screen Dimming Routine) and guided exercise timers across Breathing (Box 4-4-4-4, 4-7-8 Calm, Coherent 5-5), Yoga (3-min / 5-min Desk Yoga, 10-min Evening Unwind), and Grounding (5-4-3-2-1 Sensory Grounding, 1-min Mindful Pause).
2.4 Guarded Guided Wellbeing Assistant (packages/providers, packages/domain)
PII Redaction: redactPII strips emails, Indian phone numbers, and 12-digit ID patterns before prompts leave the server.
Pre- and Post-Moderation (SafeModerationProvider + evaluateUserSafety + isAssistantOutputSafe): Detects self-harm/crisis signals, immediate danger, prompt injection, diagnosis requests, and medication requests. Crisis or immediate-danger triggers immediately halt standard chat/timer suggestions and present the Help Now escalation card (14416 / 112).
Provider Abstraction & Fail-Closed Fallback: Uses @google/genai (gemini-4-hydrogen by default) when GEMINI_API_KEY is configured, with optional OpenAI Responses/Moderation fallback (OPENAI_API_KEY), protected by a circuit breaker (trips after 3 consecutive errors) and backed by a built-in deterministic mental-health knowledge fallback that works fully offline.
2.5 Security & Privacy Implementation (apps/api, infra/sql)
Encryption at Rest: Check-in notes, private journal bodies, AI reflections, and chat turns are encrypted with AES-256-GCM (apps/api/src/crypto.ts) before persistence in apps/api/data/store.json.
Stateless Auth & Rate Limiting: HMAC-SHA256 signed bearer tokens (12h TTL), Helmet security headers, strict CORS origin, and an in-memory sliding-window rate limiter (60 requests/min).
Data Rights: Users can inspect consent history, export personal records as JSON (POST /api/v1/me/export), delete individual check-ins/journals/chats, or execute full account erasure (DELETE /api/v1/me) with an anonymised deletion receipt.
Production Database Blueprint: infra/sql/001_initial_schema.sql provides the PostgreSQL + Row-Level Security (RLS) schema targeting India region (ap-south-1).
3. Monorepo & Application Structure
text
mental_Health/
├── apps/
│   ├── web/                 # Next.js 15 (App Router) + React 19 + TypeScript PWA (port 3000)
│   │                        # Routes: /, /help-now, /onboarding, /home, /checkin,
│   │                        #         /support, /insights, /journal, /settings, /admin
│   └── api/                 # Express + TypeScript REST API (/api/v1, port 4000)
├── packages/
│   ├── contracts/           # Shared Zod schemas, TypeScript types & error envelopes
│   ├── content/             # Clinician-reviewed remedies, guides, timer presets & India helplines
│   ├── domain/              # Wellbeing % calculator, 2-stage recommender, safety & PII redactor
│   └── providers/           # Gemini / OpenAI adapters, moderation, circuit breaker & rules fallback
├── infra/
│   └── sql/
│       └── 001_initial_schema.sql  # PostgreSQL schema with RLS policies
├── scripts/
│   └── dev.mjs              # Concurrent dev launcher for apps/api and apps/web
├── .env.example             # Sample environment configuration
├── package.json             # npm workspaces root scripts
└── PRD.md                   # Full Product Requirements Document
4. Setup Steps
Prerequisites
Node.js >= 20.0.0 (Node 20.12+ / 22+ recommended for built-in process.loadEnvFile support)
npm (included with Node.js; workspace-aware)
Step 1: Navigate to the Project Directory
bash
cd mental_Health
Step 2: Configure Environment Variables (Optional for Offline Mode)

MindWell runs out of the box using its deterministic rules engine without external API keys. To enable live AI replies via Gemini or OpenAI, copy .env.example to .env in mental_Health/:

bash
# Windows PowerShell
Copy-Item .env.example .env
# macOS / Linux
cp .env.example .env

Available environment variables:

Variable	Default	Description
GEMINI_API_KEY	(unset)	Enables live Guided Wellbeing Assistant responses via @google/genai
GEMINI_MODEL	gemini-4-hydrogen	Overrides the Gemini model name
OPENAI_API_KEY	(unset)	Optional OpenAI fallback for chat & /v1/moderations
MINDWELL_APP_SECRET	Local dev seed	Secret seed used for AES-256-GCM encryption & token signing (change in production)
PORT	4000	Express API port
WEB_ORIGIN	http://localhost:3000	Allowed CORS origin for apps/api
NEXT_PUBLIC_API_URL	http://localhost:4000	API base URL used by apps/web
Step 3: Install Dependencies

From mental_Health/:

bash
npm install
Step 4: Build All Workspace Packages

Build contracts, content, domain, providers, api, and web in dependency order:

bash
npm run build
Step 5: Verify Typechecks & Automated Tests
bash
npm run typecheck
npm test
npm test runs the unit tests in packages/domain (percentage formula, recommender filtering/ranking, safety & PII redaction) and end-to-end API tests in apps/api.
Step 6: Start the Development Servers

Run both the API server and Next.js PWA together:

bash
npm run dev

Or run them in separate terminals:

bash
npm run dev:api   # Starts Express API on http://localhost:4000
npm run dev:web   # Starts Next.js PWA on http://localhost:3000
Step 7: Open & Explore the App
Web PWA: http://localhost:3000
API Health Check: http://localhost:4000/api/v1/health
Public Helplines (No Auth Required): http://localhost:3000/help-now
Onboarding (18+ Gate): http://localhost:3000/onboarding (direct 3-step adult age, gender, and DPDP consent flow; no email required)
Clinical CMS Preview (/admin): Available to sessions with reviewer or admin role (e.g., via /api/v1/auth/otp/verify using local dev OTP 123456 with an email containing kavita or admin).
Production / Render Environment Configuration
Frontend (apps/web):
env
NEXT_PUBLIC_API_URL=https://ai-mental-health-isca.onrender.com
Backend (apps/api):
env
WEB_ORIGIN=https://ai-mental-health-2-sedk.onrender.com
MINDWELL_APP_SECRET=<strong-random-secret>
GEMINI_API_KEY=<optional-gemini-api-key>
(Note: Keep WEB_ORIGIN without a trailing slash so it matches the browser Origin header for CORS.)
