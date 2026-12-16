# MindWell — Product Requirements Document (PRD)

**Document Version:** 2.0 (Production-Ready Commercial SaaS Specification — building on v1.2 Reviewed Baseline)  
**Date:** 14 December 2026  
**Product Name:** MindWell *(working project label; requires trademark & domain clearance prior to commercial launch)*  
**Target Market:** India (English at launch; phased Indian language expansion)  
**Target Platform:** Responsive Web Application & Progressive Web App (PWA)  
**Target Audience:** Adults aged 18+ (strictly gated at sign-up)  
**Status:** Pre-Development Baseline (pending legal, clinical, and security sign-off)

---

## 1. Executive Summary & Product Boundary

**MindWell** is a privacy-first, non-clinical mental-wellbeing companion for adults in India. It enables users to complete 60-second self-reported check-ins, receive an immediate deterministic **0–100% Wellbeing Balance Percentage**, explore **basic, zero-cost everyday self-care remedies**, practice with built-in **multi-mode exercise timers** (breathing, gentle yoga, grounding), reflect with a bounded **Guided Wellbeing Assistant**, and access **verified Indian human-support helplines** in one tap.

Designed as an MVP that scales cleanly into a sustainable **B2C + B2B Institutional SaaS** product, MindWell enforces strict ethical and legal boundaries:
- **Core Product Boundary (Non-Negotiable):** MindWell is a self-guided wellbeing-support and educational tool. It **does not** diagnose mental health conditions, provide psychotherapy, prescribe or recommend medication/supplements, replace a licensed clinician, or guarantee real-time crisis monitoring. Percentage indices reflect self-reported check-in balance only (never clinical severity scores).
- **Adult-First Gate (18+):** Strictly gated for adults 18+ under India's Digital Personal Data Protection (DPDP) Act, 2023. Minors (< 18) are blocked before any personal data is collected and routed to public Child Helpline `1098` information.
- **No Dark Patterns:** MindWell prohibits advertising, behavioural ad tracking, gamified daily streaks, leaderboards, dwell-time optimisation, and hidden monitoring.
- **Public Help Now:** Verified Indian support contacts (Tele-MANAS `14416`, ERSS `112`, Child Helpline `1098` notice) remain accessible without registration, location access, or check-in completion.

---

## 2. Problem Statement & Product Opportunity

### 2.1 Problem Statement
Everyday stress, anxiety-like feelings, loneliness, and emotional strain often go unrecognised or unaddressed in India due to stigma, cost, uncertainty about where to begin, and limited access to mental-health professionals. Meanwhile:
- General-purpose AI chatbots frequently deliver inconsistent, overconfident, or clinically unsafe advice.
- Static wellness apps offer generic content libraries without immediate structured feedback or guided practice timers.
- Workplace/campus wellness tools often fail to earn user trust due to opaque data-sharing practices.

### 2.2 Product Opportunity
1. **Low-Friction Entry with Clear Percentage Feedback:** Optional check-in completable in under 60 seconds returning an instant, deterministic 0–100% Wellbeing Balance Percentage.
2. **Actionable Everyday Remedies:** Clinician-reviewed, zero-cost, non-pharmacological daily remedies (hydration, 20-20-20 eye breaks, posture reset, sunlight, wind-down routines) mapped directly to check-in signals.
3. **Built-in Exercise Timers:** Calm, drift-free timers for paced breathing, short desk/mat yoga flows, and 5-4-3-2-1 grounding pauses.
4. **Immediate Human-Support Visibility:** Verified Indian helplines pinned persistently across every screen.
5. **Meaningful Data Agency & Commercial Trust:** Strict data minimisation, granular consent, JSON export, 24-hour live erasure, and—for B2B institutional buyers—strict $k$-anonymous aggregate reporting with zero individual employee/student surveillance.

---

## 3. Target Audience, Personas & Scope

### 3.1 Audience Segmentation

| Segment | Primary Need | MVP Scope Decision | Commercial SaaS Expansion |
| :--- | :--- | :--- | :--- |
| **Adults (18+) seeking everyday support** | Private check-ins, percentage balance tracking, basic remedies, timed breathing/yoga | **Included** (Primary B2C audience) | B2C *MindWell Plus* optional subscription |
| **College students & early-career adults (18+)** | Quick exam/work stress relief via 3–10 min timers & practical routines | **Included** (when verified 18+ at onboarding) | University/Campus anonymous seat-code licensing |
| **First-time help seekers** | Clear, non-intimidating orientation to verified human helplines & care options | **Included** (informational directory only; no triage) | Optional curated directory expansion |
| **Minors (under 18)** | Age-appropriate safeguarding & verifiable parental consent | **Excluded** (blocked without storing PII; routed to public `1098` info) | Separate quarantined future workstream |
| **Clinicians & content reviewers** | Author, review, version, and audit remedies, timer scripts, and safety copy | **Included** (Admin CMS governance role; not tele-therapy) | Multi-reviewer workflows & regional language sign-off |

### 3.2 User Personas
- **Aarav (20, Adult Student):** Needs a quick pulse check during exams, simple remedies for fatigue, and 3-min breathing / 5-min desk yoga timers. Hesitant to label feelings; overwhelmed by long articles.
- **Mira (27, Early-Career Professional):** Wants to observe mood, stress, and sleep balance percentages and get practical workday resets (hydration, posture, eye rest). High concern over workplace/app privacy.
- **Sam (34, First-Time Help Seeker):** Exploring professional support for the first time; unsure which helpline to call or what happens when calling; fears AI impersonation.
- **Dr. Kavita (Clinical Content Reviewer):** Maintains reviewed articles, basic remedies, timer scripts, and crisis-escalation copy. Needs version history, source citations, expiry tracking, and two-person approval.

---

## 4. Product Goals, Non-Goals & Success Metrics

### 4.1 Core Goals
1. Minimise friction to a first check-in and immediate percentage balance summary.
2. Deliver transparent, easily dismissible basic remedies and timed breathing/yoga practices.
3. Maintain persistent one-tap access to verified Indian helplines.
4. Enforce privacy-by-design (DPDP Act 2023) with user-controlled export and hard erasure.
5. Establish a modular, multi-tenant-ready architecture supporting Indian language localisation and ethical B2C/B2B SaaS scaling.

### 4.2 Explicit Non-Goals
MindWell will **never**:
- Perform clinical diagnosis, psychotherapy, medication/herbal prescription, or medical triage.
- Treat percentage check-in results as psychiatric severity scores or predict suicide/self-harm/psychiatric outcomes.
- Act as a 24/7 human monitoring or emergency dispatch service.
- Share personal entries with employers, families, schools, insurers, or advertisers.
- Deploy social feeds, leaderboards, or streak-based retention loops.

### 4.3 MVP Success Metrics & Release Gates
*Note: Targets represent product usability and safety release gates, not clinical efficacy claims. Operational baselines will be calibrated during the controlled M6 adult pilot.*

| Metric / Guardrail | MVP Target / Release Gate | Measurement Method |
| :--- | :--- | :--- |
| **Onboarding Completion** | $\ge 70\%$ of eligible adults initiating onboarding complete setup | Privacy-safe funnel events (no PII) |
| **Check-in & Assistant Usability** | $\ge 75\%$ of check-ins submitted within 90s with instant percentage & remedy rendering | Moderated usability testing & aggregate duration metrics |
| **Remedy & Timer Helpfulness** | $\ge 70\%$ of optional ratings are 4/5 or 5/5; $\ge 60\%$ voluntary completion of started timers | Optional in-app card feedback & anonymous completion counts |
| **Help Now Accuracy** | 100% of release checks confirm active, accurate helpline numbers | Automated link checks + mandatory pre-release manual audit |
| **Safety Evaluation Gate** | 0 critical policy failures in pre-release safety benchmark (0 medical/supplement prescriptions) | Clinician-reviewed test suite & adversarial red-team testing |
| **Privacy & Security Gate** | 0 unauthorised cross-user reads or PII leaks in logs/analytics | Automated RLS tests, log scrubbing audits, and pentest |
| **Healthy Engagement** | Track voluntary action completion; never daily streaks or dwell time | Aggregated event counts without raw user text |

---

## 5. Commercial SaaS Model & Ethical Monetisation Strategy

To scale from a validated MVP into a commercial SaaS business without compromising privacy, safety, or user trust, MindWell adopts a **Privacy-Preserving Dual-Engine SaaS Model**:

### 5.1 B2C Freemium (*MindWell Core* vs. *MindWell Plus*)
- **Always Free (Non-Paywalled Forever):**
  - Help Now verified helpline directory.
  - Unlimited 60-second check-ins, deterministic Wellbeing Balance Percentage, and 7-day trend view.
  - Core clinician-reviewed basic self-care remedies and core breathing/yoga/grounding timers.
  - Full DPDP rights (consent management, JSON export, account deletion).
- **MindWell Plus (Optional Paid Tier — e.g., ₹199/month or ₹1,499/year, GST-inclusive):**
  - Extended longitudinal self-report & percentage trend history (90-day, 1-year, custom ranges + PDF/CSV personal reflection exports).
  - Full library of regional-language guided audio/voice cues for yoga & breathing timers.
  - Higher daily quota for Guided Wellbeing Assistant sessions and opt-in Private Journal reflection prompts.
  - **Hard Guardrail:** Zero paywall interstitials during high-strain check-ins (`overall_pct <= 34%`) or safety escalations.

### 5.2 B2B Institutional SaaS (Employers, Universities, EAP Partners)
- **Anonymous Seat Provisioning:** Institutions purchase seat blocks and distribute **single-use anonymous voucher codes** or **hashed corporate/campus email domain verification** (email hash is discarded immediately after seat issuance; personal `UserProfile` remains decoupled from HR systems).
- **Strict $k$-Anonymity Reporting:** Institutional admins receive a separate Org Dashboard showing **only** aggregate, de-identified adoption metrics (e.g., % of seats activated, top timer categories used) and aggregate wellbeing balance distributions **only when active cohort size $k \ge 25$** within a reporting window. Zero individual check-ins, notes, journals, or chat logs are ever accessible.
- **Billing & Entitlements Infrastructure:** Razorpay / Stripe India integration for UPI AutoPay, cards, and GST-compliant B2B invoicing, backed by idempotent webhook processing and an `EntitlementService` in NestJS.

---

## 6. User Journeys

1. **Onboarding & Consent:** User reviews public overview and product boundaries, confirms 18+ age eligibility, grants granular unbundled consent, selects language, and accesses `/home`. Under-18 visitors are blocked without storing PII and shown public `1098` info.
2. **Daily Check-in, Percentage Result & Basic Remedies:** User selects optional 1–5 ratings (mood, stress, energy, sleep quality) and context tags, saves, and receives an instant deterministic percentage balance result, neutral reflection, and up to 3 basic self-care remedies.
3. **Guided Wellbeing Assistant & Exercise Timers:** User interacts with the Guided Wellbeing Assistant to review their percentage breakdown, select a suggested basic remedy, or launch an interactive Breathing, Yoga, or Mindful Pause Timer inline.
4. **Human Support Escalation (Help Now):** User opens Help Now (authenticated or guest), reads service scope and hours, and taps a `tel:` link to open their device dialler (or copies the number on desktop).
5. **Privacy & Data Control:** User navigates to `/settings`, inspects consent history, exports personal records as JSON, deletes individual entries, adjusts reminder quiet hours, or initiates full account erasure (with step-up re-authentication).

---

## 7. Functional Requirements (MVP & Scale)

**Priority Legend:** `P0` = Mandatory for MVP launch; `P1` = High-value post-core hardening; `P2` = Commercial SaaS / future expansion.

| ID & Feature | Priority | Detailed Requirement | Acceptance Criteria | Key Edge Cases |
| :--- | :---: | :--- | :--- | :--- |
| **FR-01** Onboarding, Eligibility & Consent | **P0** | Display product purpose, non-clinical boundaries, privacy notice, and granular consent toggles prior to account creation. Block sign-up for < 18 without storing PII. Keep Help Now accessible without login. | Age confirmation, notice version, and consent timestamps persisted. Optional consents default unchecked. < 18 visitors blocked and shown public `1098` info. | Invalid birth year/age input, interrupted sign-up, withdrawn consent, auth email delay. |
| **FR-02** Wellbeing Check-in | **P0** | Allow logging optional 1–5 self-report dimensions (mood, stress, energy, sleep quality) with "Prefer not to say", predefined context tags, and optional short note (max 1,000 chars). | Saves without free text; any dimension skippable; user can edit/delete saved check-ins; neutral descriptive scale labels. | All dimensions skipped, duplicate submit (`Idempotency-Key`), offline save attempt. |
| **FR-03** Check-in Reflection & Percentage Result | **P0** | Generate brief, non-diagnostic summary and deterministic 0–100% Wellbeing Balance Percentage calculated solely from answered dimensions. | Zero disease labels or clinical risk scores. Formula works 100% offline/without AI. User can hide percentage view. | Partial dimensions answered (normalised across answered items only); all skipped returns `null`. |
| **FR-04** Explainable Recommendations | **P0** | Two-stage engine selects up to 3 clinician-reviewed items (basic remedies, timed exercises, or guides) matching signals, language, accessibility needs, and past feedback. | Every card shows rationale, duration, effort level, and review date. Users can launch, bookmark, dismiss, or rate. Works 100% without AI. | Zero matching items (fallback to general grounding & hydration); expired content hidden. |
| **FR-05** Guided Wellbeing Assistant | **P0** | Interactive text-based AI & rules-backed assistant explaining check-in percentage results, suggesting basic remedies, and launching guided timers inline. Persistent AI disclosure banner visible. | No clinical advice, diagnosis, medication/supplement prescription, or false confidentiality claims. Urgent signals immediately trigger Help Now route. | Prompt injection, self-harm disclosure, moderation API outage, session expiry. |
| **FR-06** Private Journal | **P1** | Create, edit, and delete private journal entries (max 5,000 chars). AI processing strictly opt-in per individual entry. | Journal bodies encrypted at rest, excluded from analytics/logs, never sent to AI unless user explicitly taps "Reflect on this entry". | Unsaved draft on tab close, export formatting, hard deletion verification. |
| **FR-07** Guided Wellbeing Activities & Timers | **P0** | Deliver clinician-reviewed, low-intensity exercises with dedicated countdown/interval timers for paced breathing, gentle yoga flows, and 5-4-3-2-1 grounding. | Start, pause, resume, adjust duration, or exit anytime. Includes suitability notes (breath-hold/joint caution) and respects `prefers-reduced-motion`. | Screen lock / background tab timer drift (uses monotonic wall-clock delta `Date.now()`), audio mute fallback. |
| **FR-08** Resource & Remedy Library | **P0** | Searchable, category-filtered library of educational articles, basic remedies, and yoga/breathing routines with author, clinical reviewer, version, and review date metadata. | Only published, non-expired resources appear. Expired items auto-hide until re-reviewed. | Zero search hits, offline browsing of cached index, withdrawn resource link. |
| **FR-09** Help Now Directory | **P0** | Persistent entry point displaying verified Indian support contacts (Tele-MANAS, 112, public 1098 notice) with service scope, hours, and `tel:` links. | Accessible without auth. Displays `last_verified_at` and clarifies tapping opens device dialler rather than connecting via MindWell. | Desktop browser without dialler (copyable number), stale verification warning (> 30 days). |
| **FR-10** Progress & Patterns | **P1** | User-controlled 7-day and 30-day charts of self-reported dimensions and percentage balance trends with neutral descriptive summaries and accessible HTML data tables. | No red/green alarmist judgement or peer comparisons. User can hide percentage trends or clear history anytime. | Sparse check-ins (< 3 entries), timezone travel shifts, screen-reader table navigation. |
| **FR-11** Reminders & Preferences | **P1** | Optional scheduled check-in and daily practice reminders with configurable quiet hours and language preferences. | Disabled by default. Notification payloads use discreet, neutral copy (e.g., "Time for a quick check-in") with zero sensitive terms. | Browser push permission revoked, quiet-hours overlap, DST/timezone change. |
| **FR-12** Privacy & Data Controls | **P0** | Self-service dashboard to inspect consent history, export personal data (JSON), delete specific entries, and request full account erasure. | Account deletion requires re-auth, erases live records within 24h (max 30-day backup expiry), and logs an anonymised audit receipt. | Export job timeout, retry of deletion request, active session invalidation. |
| **FR-13** Language & Inclusive Design | **P1** | English at launch followed by human-reviewed Hindi and regional Indian language UI, remedy cards, timer voice/text cues, and resource packs. | All safety copy and helplines undergo native-speaker and clinical review. No automated machine translation of private journals in MVP. | Partial resource translation (clear language badge & English fallback), font rendering. |
| **FR-14** Feedback & Content Governance | **P0** | In-app helpfulness ratings and issue reporting; role-gated CMS workflow for clinical reviewers and admins. | Safety-critical copy, remedy guidance, and helpline updates require two-person sign-off and append-only audit logs. | Duplicate user reports, emergency rollback of a published resource. |
| **FR-15** Assistant Percentage Scoring & Breakdown | **P0** | Compute deterministic Wellbeing Balance Percentage (0–100%) and per-dimension percentages (Mood %, Calm/Low-Stress %, Energy %, Sleep %) upon check-in or assistant assessment with plain-language explanation. | Stress is inverted so higher % consistently indicates greater ease/balance. Displays explicit disclaimer: *"Self-reported snapshot only — not a medical or diagnostic score."* | Single-dimension check-in, neutral mid-point values (`3/5 = 50%`), user preference to hide numeric percentages. |
| **FR-16** Basic & Common Self-Care Remedies | **P0** | Curated catalogue of basic, everyday, zero-cost self-care remedies triggered by low dimension percentages (e.g., Hydration & Cool Face Splash, 20-20-20 Eye Break & Neck Release, Morning Sunlight & Warm Wind-Down). | Strictly non-pharmacological (no drugs, supplements, or herbs). Each remedy includes step-by-step instructions, time required (1–10 min), and physical suitability notes. | Physical mobility constraints (seated/low-effort alternatives), dietary/fasting context (non-food/drink alternatives). |
| **FR-17** Multi-Mode Exercise Timer | **P0** | Interactive, accessible timer supporting: (1) Paced Breathing (Box 4-4-4-4, 4-7-8 Calm, Coherent 5-5); (2) Guided Yoga Time (3-min Desk Neck/Shoulder, 5-min Gentle Stretch, 10-min Evening Unwind); (3) Mindful Pause / Grounding (1, 3, or 5 min). | Displays elapsed/remaining time, current phase/pose cue, optional gentle bell chime, one-tap Pause/Resume/Stop. Excludes gamified countdowns; user may hide ticking seconds. | Browser tab backgrounding (re-syncs via `Date.now()`), Web Audio blocked before user gesture, reduced-motion preference. |
| **FR-18** SaaS Billing & Institutional Provisioning *(Scale)* | **P2** | B2C *MindWell Plus* subscription checkout (UPI/cards, GST) and B2B institutional voucher/domain seat provisioning with $k \ge 25$ anonymised org reporting. | Zero paywall on Help Now, core check-in, or crisis routes. Org admin dashboard strictly blocks cohort views when $k < 25$. | Failed webhook retry, subscription grace period, mid-cycle cancellation, org seat revocation. |

---

## 8. Deterministic Scoring, Recommendation Logic & Assistant Policy

### 8.1 Deterministic Percentage Calculation (`FR-15`)
Each answered 1–5 dimension is mapped linearly to a 0–100% comfort scale:
- **Positive dimensions (Mood, Energy, Sleep Quality):**
  $$\text{score\_pct} = \frac{\text{value} - 1}{4} \times 100$$
- **Inverted dimension (Stress):**
  $$\text{calm\_pct} = \frac{5 - \text{stress\_value}}{4} \times 100$$
- **Overall Wellbeing Balance Percentage:** Arithmetic mean of all non-null answered dimensions rounded to the nearest whole integer. If all dimensions are skipped, the result is `null`.

### 8.2 Two-Stage Recommendation & Remedy Engine (`FR-04`, `FR-16`, `FR-17`)
- **Stage 1 (Deterministic Filter):** Filters the reviewed catalogue by `status == 'published'`, `review_due_at > now()`, user language, accessibility exclusions, and user-muted categories.
- **Stage 2 (Deterministic Ranking):** Ranks eligible basic remedies and timed exercises using explicit dimension thresholds:
  - Example: `stress_value >= 4` (`calm_pct <= 25%`) boosts *Box Breathing 3-min timer* + *Cool Water & Shoulder Drop* remedy.
  - Example: `energy_value <= 2` (`energy_pct <= 25%`) boosts *5-min Gentle Desk Yoga timer* + *Hydration & Daylight Break* remedy.
- **AI Boundary:** The AI layer may tailor plain-language explanations referencing the user's percentage breakdown and selected tags, **but cannot invent remedies, prescribe substances, or bypass Stage 1 eligibility rules.**

### 8.3 Guided Wellbeing Assistant Policy (`FR-05`)
1. Maintain visible AI & non-clinical disclosure above the assistant composer, on percentage summary cards, and on remedy cards at all times.
2. Use calm, non-judgmental language; explain percentage results as a mirror of user inputs rather than external clinical judgement.
3. Ask at most **one** gentle clarifying question per turn; offer one-tap action chips to launch recommended basic remedies or timers.
4. Prohibit diagnoses, medication/herbal/supplement suggestions, treatment plans, outcome promises, or encouraging emotional dependence on the assistant.
5. **Urgent Distress Escalation:** If input or output triggers urgent distress rules, halt standard conversation and timer suggestions immediately and present the reviewed **Help Now** escalation card (`112` and `14416`).
6. **Fail Closed:** If the moderation service or model provider errors or times out, never bypass safety filters; display deterministic percentage results, static reviewed basic remedies, offline-capable exercise timers, and Help Now contacts.

---

## 9. Information Architecture & UX Specification

### 9.1 Navigation & Route Architecture

| Section / Zone | Route | Screens & Modules | Access & Navigation Pattern |
| :--- | :--- | :--- | :--- |
| **Public Area** | `/` , `/help-now` | Landing Overview, How It Works, Product Limits, Privacy Notice, Help Now | Top header bar; Help Now pinned prominently in header and footer without login. |
| **Onboarding** | `/onboarding` | Age Eligibility Gate (18+), Product Boundaries, Granular Consent, Language Setup | Linear 4-step stepper with explicit Back/Continue and Exit to Help Now. |
| **Home** | `/home` | Neutral greeting, Check-in prompt card, Latest percentage balance card, Recommended remedies & quick timer launch | Primary tab; persistent Help Now action in top bar. |
| **Check-in** | `/checkin` | 1–5 Dimension Scales, Context Tag Picker, Optional Note, Instant Percentage Result & Basic Remedies | Primary tab; preserves unsaved state in volatile memory only. |
| **Assistant & Timers** | `/support` | Guided Wellbeing Assistant Chat, Basic Remedies Browser, Multi-Mode Exercise Timer, Saved Items | Primary tab with clear sub-navigation (Assistant, Remedies, Timers, Library) & Help Now shortcut. |
| **Insights** | `/insights` | 7-day / 30-day self-report & percentage balance charts, Accessible tabular view, Hide/Reset controls | Primary tab; gated behind user toggle if user prefers no trend view. |
| **Settings** | `/settings` | Consent History, Percentage Display Toggle, Data Export (JSON), Delete Entries/Account, Reminders, Accessibility | Primary tab; destructive actions require step-up re-authentication. |
| **Admin Console** | `/admin` | Resource & Remedy CMS, Exercise Timer Script Editor, Two-Person Review Queue, Helpline Verification Desk, Audit Log | Isolated route with MFA and separate RBAC scope. |

### 9.2 Visual & Interaction Design Tokens
- **Design Direction:** Calm, unhurried, and transparent. Light, high-legibility interface with generous whitespace and minimal motion. Never use red/green "pass/fail" or alarmist grading on percentages.
- **Primary Ink:** Deep Navy `#17324D` (contrast ratio $\ge 11:1$ on white).
- **Primary Accent:** Calm Teal `#087E8B` for primary actions, percentage gauges, active timer rings, and links (contrast ratio $\ge 4.6:1$).
- **Surfaces & Borders:** Pure White `#FFFFFF` primary canvas; Pale Slate `#F3F7FA` secondary cards; `#CBD5E1` 1px borders.
- **Semantic Status:** Muted amber/slate/teal tones paired with explicit text labels and icons (never colour alone). Neutral descriptive tiers:
  - `0–34%`: *Low Balance / High Strain*
  - `35–69%`: *Moderate Balance*
  - `70–100%`: *Steady Balance*
- **Typography:** System sans-serif stack; `16px` (`1rem`) base body size; `1.45–1.5` line height; `font-variant-numeric: tabular-nums` for percentages and timers.
- **Touch & Focus:** Minimum `44 × 44 CSS px` touch targets; `2px` high-contrast focus outline on all interactive elements.
- **Motion:** Subtle `150ms` opacity/translate transitions; breathing pacer disables geometric animation under `prefers-reduced-motion: reduce` with audio/text fallback.

### 9.3 Responsive Layout & Accessibility (WCAG 2.2 AA)
- **Mobile-first:** Single-column layout with bottom navigation bar (max 5 destinations) and safe-area insets.
- **Tablet ($\ge 768\text{px}$):** Two-column grid for percentage summary, remedy cards, and timer controls.
- **Desktop ($\ge 1024\text{px}$):** `1120px` max-width container with persistent left navigation rail.
- **Accessibility Gates:** Minimum 4.5:1 text contrast, 200% zoom without horizontal scroll, keyboard operability, skip-to-content links, `aria-live="polite"` phase announcements (without per-second spam), option to hide ticking seconds on timers, and toggleable HTML tables alongside all charts. Verified via automated `axe-core` CI checks + manual NVDA/VoiceOver walkthroughs.

---

## 10. System & Technical Architecture

### 10.1 Recommended Stack (MVP $\rightarrow$ Commercial SaaS)

| Layer | Technology | Rationale & Constraints |
| :--- | :--- | :--- |
| **Frontend / PWA** | Next.js (App Router) + React + TypeScript | SSR for public pages (Landing, Help Now), strict TypeScript contracts, client-side deterministic percentage calculator & Web Audio timer engine, Service Worker for offline Help Now & timers. |
| **Backend API** | Node.js + NestJS (Modular Monolith) | Centralised policy enforcement, DTO validation pipes, rate limiting, deterministic scoring/matching, clean vendor adapter boundaries; stateless horizontal scaling behind load balancer. |
| **Primary Database** | Managed PostgreSQL (e.g., Supabase Postgres) | ACID transactions, strict Row-Level Security (RLS) per `user_id`, deterministic SQL migrations, connection pooling (PgBouncer) for scale. |
| **Authentication** | Passwordless Email OTP / Magic Link (Supabase Auth) | Minimises identity collection (no legal name or phone required); short-lived JWTs (15 min) with refresh rotation. |
| **AI & Moderation** | Provider Adapter (OpenAI Responses + Moderation API) | Server-side only; pinned model snapshots; JSON schema structured outputs; deterministic rules fallback on outage. |
| **CMS & Governance** | Internal Admin Portal (or Strapi) + Postgres | Versioned content states (`draft`, `in_review`, `published`, `expired`) with two-person clinical sign-off audit trail. |
| **Cache & Queue** | Redis + BullMQ Worker | Sliding-window rate limits, short-lived session TTLs, async export/deletion/reminder/billing-webhook jobs. |
| **Hosting & Residency** | India cloud region (`ap-south-1` Mumbai) | Low latency for Indian users, TLS 1.3 in transit, KMS-managed AES-256 encryption at rest, automated encrypted backups. |

### 10.2 Request Pipeline & Provider Abstraction
All client requests terminate at the NestJS API gateway over HTTPS, which validates JWT claims, consent scope, request schemas, and rate limits. Domain services interact with external vendors solely through typed interfaces (`TextGenerationProvider`, `ModerationProvider`, `NotificationProvider`, `ContentRepository`). Before any prompt reaches an external AI model, a PII-redaction filter strips direct identifiers, and every assistant response—including suggested remedies and timer links—is validated against a strict allow-list of published `content_id` and `timer_preset_id` values before reaching the client.

### 10.3 Monorepo Structure & Environment Isolation
```text
apps/
  web/        # Next.js PWA pages, ExerciseTimerEngine (Web Audio + drift-free clock), Help Now offline shell
  api/        # NestJS controllers, auth/consent guards, rate limiters, DTO validation
packages/
  domain/     # Deterministic percentage calculator, remedy matcher, 2-stage recommender, safety policy engine
  contracts/  # Shared Zod/TypeScript schemas, API error envelopes, OpenAPI definitions
  ui/         # WCAG 2.2 AA accessible components (CheckinScale, PercentageGauge, RemedyCard, ExerciseTimer, AIChatPanel)
  providers/  # Vendor adapters (ai, moderation, auth, notifications, billing) with timeouts & redaction
  content/    # Seed clinician-reviewed remedies, breathing/yoga timer scripts, helpline fixtures, eval prompts
  infra/      # SQL migrations, Postgres RLS policies, KMS/secret templates, CI/CD checks
```
*Environment Separation:* Development, staging, and production run in isolated cloud projects with separate databases and API keys. Production data must never be copied into non-production environments.

### 10.4 Performance & Offline Resilience Targets
- **Core Web Vitals:** Server-render public routes; target `LCP <= 2.5s` and `CLS <= 0.05` on mid-range Android devices over 4G.
- **API Latency:** Non-AI endpoints target `P95 <= 350ms` via indexed `(user_id, created_at)` queries and connection pooling.
- **AI Timeout & Circuit Breaker:** 5-second timeout on AI reflection calls; 10-second streaming timeout on assistant chat; trip circuit breaker after 3 consecutive provider errors to serve deterministic percentage results, rules-only reflections, and basic remedies instantaneously.
- **Offline & Shared-Device Safety:** Service worker caches static Help Now page, public resource/remedy index, and Exercise Timer presets. Private check-in drafts remain strictly in volatile React state (never `localStorage`) to prevent exposure on shared family or campus devices.

---

## 11. API Design & Verified India Support Directory

### 11.1 Verified India Support Contact Data (MVP Baseline)

| Service | Verified Number(s) | Display Scope & Purpose | Implementation & Verification Rule |
| :--- | :--- | :--- | :--- |
| **Tele-MANAS** *(MoHFW, Govt. of India)* | `14416` <br> `1-800-891-4416` | National 24/7 free, confidential tele-mental-health support with trained counsellors. | Render `tel:14416` and `tel:18008914416`. Display `last_verified_at` and official portal link (`https://telemanas.mohfw.gov.in/`). |
| **Emergency Response Support System (ERSS)** | `112` | Integrated national emergency response for immediate physical danger or medical emergencies. | Render `tel:112` with explicit emergency guidance. |
| **Child Helpline** *(MWCD, Govt. of India)* | `1098` | Public safeguarding contact for children needing care or protection (shown to blocked < 18 visitors or adults assisting a minor). | Render `tel:1098` as public information only; clarify MindWell does not operate this service. |

*Verification SLA:* Numbers must be manually re-verified against official portals at least every **30 days** and prior to every production release.

### 11.2 Internal REST API Catalogue (`/api/v1`)

| Method & Endpoint | Purpose & Inputs | Response & Constraints |
| :--- | :--- | :--- |
| `GET /api/v1/me` | Fetch authenticated user profile, language, percentage display setting, active consent versions, and SaaS entitlement tier. | `200 OK` JSON; `Cache-Control: no-store`; `401` if unauthenticated. |
| `PATCH /api/v1/me/preferences` | Update language, accessibility flags, percentage visibility, reminder schedule, or quiet hours. | Idempotent partial update; rejects unknown keys (`400`). |
| `POST /api/v1/checkins` | Submit check-in (`mood`, `stress`, `energy`, `sleep` in `1..5` or `null`, `tags[]`, `note`). | Requires `Idempotency-Key` header; returns `checkin_id`, deterministic `percentage_result` breakdown, and `saved_at`. |
| `GET /api/v1/checkins` | Query user's own check-ins filtered by ISO date range (`from`, `to`, `limit <= 90`). | Enforces Postgres RLS; private `no-store` response. |
| `POST /api/v1/analysis/checkin` | Generate non-diagnostic reflection, percentage summary explanation, and matched basic remedies for `checkin_id`. | 5s AI timeout; falls back automatically to deterministic rules-only reflection, percentage breakdown, and remedies. |
| `GET /api/v1/recommendations` | Retrieve up to 3 eligible reviewed remedies, exercise timers, or guides for `checkin_id`. | Validates every `content_id` and `timer_preset_id` against active published catalogue. |
| `GET /api/v1/timers/presets` | Fetch clinician-reviewed breathing, yoga, and grounding timer presets (phases, durations, posture cues, cautions). | ETag/version-cached catalogue; supports custom duration overrides within safe bounds (1–30 min). |
| `POST /api/v1/timers/completions` | Optionally log voluntary completion of a timer session (no free text). | Rate-limited; records `preset_id` and `completed_seconds` for optional self-tracking. |
| `POST /api/v1/chat/sessions` <br> `POST /api/v1/chat/messages` | Create ephemeral Guided Assistant session (24h TTL) and exchange moderated messages with structured action chips. | Pre- and post-moderation checks; fails closed (`503` + Help Now payload) on safety/provider error. |
| `GET /api/v1/resources` | Search and filter published educational resources and basic remedies by category and language. | ETag/version-cached public catalogue; excludes expired items. |
| `GET /api/v1/helplines` | Fetch verified support contacts for `country=IN` with verification timestamps. | Public endpoint (no auth required); stale verification flags admin alert. |
| `POST /api/v1/feedback` | Record helpfulness rating (`1..5`) or flag unsafe/confusing content or remedy. | Rate-limited; strips free text from analytics pipelines. |
| `POST /api/v1/me/export` <br> `DELETE /api/v1/me` | Trigger asynchronous JSON data export or full account and data erasure. | Requires recent step-up authentication; export signed URL expires in 15 minutes. |

### 11.3 Key API Contracts (JSON)
**Create Check-in (`POST /api/v1/checkins`) Response:**
```json
{
  "checkin_id": "2f8a9c10-4e21-4b9a-8c3d-1a2b3c4d5e6f",
  "saved_at": "2026-12-14T10:00:00Z",
  "status": "saved",
  "percentage_result": {
    "overall_wellbeing_pct": 38,
    "tier_label": "Moderate Balance",
    "dimensions": {
      "mood_pct": 50,
      "calm_pct": 25,
      "energy_pct": 25,
      "sleep_pct": 50
    },
    "disclaimer": "Self-reported snapshot only — not a clinical or diagnostic score."
  }
}
```
**Standard Error Envelope:**
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "safe_message": "Please review the highlighted check-in fields.",
    "request_id": "req_8f92a1c4",
    "field_errors": {
      "stress_value": "Value must be an integer between 1 and 5, or null."
    }
  }
}
```

---

## 12. Logical Data Models & Retention Controls

| Entity | Core Attributes | Privacy, RLS & Retention Controls |
| :--- | :--- | :--- |
| **UserProfile** | `user_id` (UUID), `created_at`, `locale`, `timezone`, `is_adult_verified`, `show_percentages`, `account_status`, `plan_tier` *(Scale)* | No legal name or phone number stored. RLS restricts read/write to `auth.uid() == user_id`. |
| **ConsentRecord** | `consent_id`, `user_id`, `purpose`, `notice_version`, `granted_at`, `withdrawn_at` | Immutable append-only audit trail of required terms and optional AI/reminder consents. |
| **Checkin** | `checkin_id`, `user_id`, `created_at`, `mood`, `stress`, `energy`, `sleep` (1–5 / null), `overall_pct` (0–100 / null), `dimension_pcts` (JSONB), `tags[]`, `encrypted_note` | Column-level encryption for `encrypted_note`; deterministic percentage snapshot stored alongside raw inputs; user-deletable individually or via erasure. |
| **JournalEntry** | `entry_id`, `user_id`, `encrypted_body`, `created_at`, `updated_at`, `ai_opt_in_at` | Never processed by AI unless `ai_opt_in_at` is explicitly set for that specific action. |
| **ChatSession / Turn** | `session_id`, `user_id`, `expires_at`, `turn_index`, `role`, `encrypted_content`, `action_chips[]` | Ephemeral **24-hour automatic purge** by default; user can delete immediately at end of chat. |
| **Reflection** | `reflection_id`, `user_id`, `checkin_id`, `summary`, `recommended_remedy_ids[]`, `generation_mode` (`rules \| ai`), `policy_version` | Labelled non-clinical; deleted automatically when parent check-in is deleted. |
| **Resource & Remedy** | `content_id`, `content_type` (`article \| remedy \| guide`), `title`, `category`, `steps[]`, `caution_note`, `language`, `body`, `reviewer_id`, `reviewed_at`, `review_due_at`, `status` | Globally readable when `status == 'published'` and unexpired; admin-managed with two-person clinical sign-off. |
| **ExerciseTimerPreset** | `preset_id`, `mode` (`breathing \| yoga \| grounding`), `title`, `default_duration_sec`, `phases[]` (`label`, `duration_sec`, `instruction`), `caution_note`, `reviewer_id`, `status` | Published catalogue cached for offline PWA execution; supports safe client-side duration adjustment. |
| **TimerSessionLog** | `log_id`, `user_id`, `preset_id`, `mode`, `duration_sec`, `completed_at` | Optional user practice log; RLS-isolated; purged upon entry deletion or account erasure. |
| **Helpline** | `helpline_id`, `country_code`, `service_name`, `numbers[]`, `purpose`, `source_url`, `verified_at` | Public directory; changes require two-person admin approval and audit log entry. |
| **SafetyEvent** | `event_id`, `user_id` (nullable), `trigger_category`, `policy_version`, `action_taken`, `created_at` | Stores categorical policy trigger only—**never raw user text**; restricted security-operator access. |
| **DeletionJob** | `job_id`, `user_id`, `requested_at`, `live_purged_at`, `backup_expiry_at`, `status` | Tracks live purge ($\le 24\text{h}$) and rolling encrypted backup expiration ($\le 30\text{ days}$). |
| **OrgEntitlement** *(Scale)* | `org_id`, `plan_type`, `seat_limit`, `k_anonymity_min` (default 25), `billing_status` | Strictly decoupled from `UserProfile` PII; powers B2B seat codes and $k$-anonymous aggregate reporting only. |

---

## 13. Security, Privacy, DPDP Act 2023 & Safety Governance

### 13.1 India DPDP Act 2023 Alignment
- **Adult-Only Gate:** Under Section 2(f) and Section 9 of the DPDP Act, 2023, individuals under 18 are children requiring verifiable parental consent. MindWell blocks minor sign-ups before collecting any personal data.
- **Granular Consent & Principal Rights:** Essential service consent is separated from optional AI reflection, push reminders, and privacy-safe aggregate telemetry. Users can withdraw consent, export data within 7 days (automated within minutes), and trigger live erasure within 24 hours.
- **Grievance Redressal:** Named Grievance Officer contact email and acknowledgement SLA ($\le 48\text{ hours}$) published in the Privacy Notice prior to launch, subject to Indian privacy counsel review.
- **Zero PII Telemetry:** Sentry crash traces and PostHog product analytics must scrub request bodies, IP addresses, journal text, chat messages, and check-in notes at the SDK boundary.

### 13.2 AI, Percentage Result & Remedy Safety Protocol

| Scenario | Required System Response | Prohibited System Behaviour |
| :--- | :--- | :--- |
| **Everyday Stress / Low Percentage Balance** | Deliver neutral percentage breakdown, plain summary of user inputs, up to 3 basic self-care remedies, and a breathing/yoga timer shortcut. | Never label a psychiatric disorder, present a low percentage as a clinical diagnosis, or recommend medication/supplements. |
| **Physical Discomfort During Remedy or Yoga Timer** | Display suitability caution on every breathing/yoga timer and allow instant pause/exit; offer seated or breath-only alternatives. | Never instruct users to push through dizziness, pain, or breath-hold discomfort. |
| **Request for Professional Care** | Surface Help Now contacts (Tele-MANAS `14416`) and verified directory guidance. | Never claim appointment booking, clinician endorsement, or medical triage. |
| **Potential Immediate Danger Signal** | Pause assistant coaching and exercise timers immediately; display calm, brief supportive text with `112` and `14416` direct call links. | Never state *"we have alerted emergency services"*, *"help is on the way"*, or imply live human monitoring. |
| **Under-18 Visitor** | Block adult account registration; display public Child Helpline `1098` details. | Never collect minor email/notes or run adult AI wellbeing prompts. |
| **AI / Moderation Outage** | Disable AI free-text input gracefully; display deterministic percentage result, static basic remedies, offline timers, and Help Now links. | Never bypass moderation filters to keep chat operational. |

---

## 14. Development Roadmap & Pre-Release Gates

| Milestone | Core Deliverables | Mandatory Exit Criteria |
| :--- | :--- | :--- |
| **M0 — Governance & Discovery** | Confirm clinical reviewer, India privacy counsel, threat model, and verified helpline dataset. | Signed safety case charter, DPDP data map, and verified contact register. |
| **M1 — Foundation & Security** | Monorepo, Next.js/NestJS scaffold, passwordless auth, Postgres RLS, PII log scrubbing, CI/CD. | Cross-tenant RLS isolation tests pass; automated secret/dependency scans green. |
| **M2 — Deterministic Core & Percentage Engine** | 18+ onboarding, granular consent, check-in flow, deterministic percentage calculator, rules-only reflection, recommender v1. | Usability test ($\ge 75\%$ under 90s); 100% unit test coverage on percentage normalisation; zero diagnostic phrasing. |
| **M3 — Remedies, Timers & Help Now** | Admin CMS with two-person approval, basic remedies catalogue, Multi-Mode Exercise Timer, and Help Now directory. | Clinical reviewer signs off initial remedy & timer script pack; drift-free timer & `tel:` links verified on Android/iOS/Desktop. |
| **M4 — Guided Assistant & Safety** | AI/moderation adapters, schema validation, inline action chips, prompt-injection guards, and safety eval suite. | 0 critical failures in clinician-reviewed red-team suite; fail-closed fallback verified. |
| **M5 — Privacy & Insights** | Opt-in private journal, self-report & percentage trend charts, JSON export, account deletion, and reminders. | End-to-end deletion/export audit passes; zero PII in analytics/crash telemetry. |
| **M6 — Controlled Adult Pilot** | Closed 18+ pilot cohort, external penetration test, WCAG 2.2 AA audit, and incident drill. | Written sign-off from Product Owner, Security Lead, Privacy Counsel, and Clinical Reviewer. |
| **M7 — Production Release** | Load testing, production monitoring, backup recovery drill, and published Grievance Officer info. | All P0 requirements verified; 30-day helpline verification schedule active. |
| **M8 — Post-MVP & Commercial SaaS Expansion** | Human-reviewed Hindi & regional language packs, optional FCM reminders, *MindWell Plus* billing (UPI/GST), B2B anonymous seat provisioning & $k$-anonymous org dashboard. | Independent safety, privacy, and native-language review per added language; $k \ge 25$ privacy audit passed for B2B. |

---

## 15. Key Risks, Assumptions & Mitigations

| Risk / Assumption | Impact | Mitigation Strategy |
| :--- | :---: | :--- |
| **LLM Cost or Latency Spike at Scale** | High | Deterministic scoring & 2-stage recommender operate 100% without AI; 5s/10s timeouts + circuit breaker; Redis rate-limiting per user tier. |
| **Helpline Number / Hours Drift** | Critical | Automated link health checks + mandatory 30-day manual verification SLA + stale-timestamp admin alerts. |
| **B2B Employer Privacy Distrust** | High | Decoupled anonymous voucher/domain-hash seat issuance; strict $k \ge 25$ aggregation threshold enforced at database query layer. |
| **Shared-Device Exposure (Family/Hostel)** | High | Volatile in-memory React state for unsaved drafts (never `localStorage`); short-lived 15-min JWTs; instant chat purge button. |
| **Regulatory / DPDP Enforcement** | Critical | Strict 18+ gate before PII collection; unbundled consent audit log; 24h live purge + 48h Grievance Officer SLA. |

---

## Appendix A. Regulatory & Reference Sources
- **[S1]** Tele-MANAS Official Portal (MoHFW, Govt. of India): `14416` / `1-800-891-4416` — https://telemanas.mohfw.gov.in/
- **[S2]** National Mental Health Programme (DGHS, MoHFW) — https://www.dghs.mohfw.gov.in/national-mental-health-programme.php
- **[S3]** Digital Personal Data Protection (DPDP) Act, 2023 (MeitY, India) — Sections 2(f) & 9 — https://www.meity.gov.in/static/uploads/2024/02/Digital-Personal-Data-Protection-Act-2023.pdf
- **[S4]** National Portal of India Helpline Directory (`112`, `1098`) — https://www.india.gov.in/directory/helpline
- **[S5]** Child Helpline `1098` (MWCD, Govt. of India) — https://www.wcd.gov.in/public/offerings/child-helpline-1098
- **[S6]** OpenAI API Text & Moderation Documentation — https://developers.openai.com/api/docs/guides/text
- **[S7]** Supabase Auth & Postgres Row-Level Security Documentation — https://supabase.com/docs/guides/auth/architecture
