# MindWell: AI-Based Mental Health Support (PRD v1.2)

Privacy-first, non-clinical mental-wellbeing companion for adults (18+) in India.

## Architecture
- `apps/web`: Next.js (App Router) + React + TypeScript PWA (`http://localhost:3000`)
- `apps/api`: Express + TypeScript REST API (`/api/v1`, `http://localhost:4000`) with AES-256-GCM field encryption, sliding-window rate limiting, and fail-closed safety moderation
- `packages/contracts`: Shared Zod schemas, TypeScript types, and standard error envelopes
- `packages/content`: Clinician-reviewed basic remedies, multi-mode exercise timer presets (Breathing, Yoga, Grounding), guides, and verified India helplines (`14416`, `1-800-891-4416`, `112`, `1098`)
- `packages/domain`: Deterministic 0–100% Wellbeing Balance calculator, two-stage recommender engine, safety/crisis detector, and PII redactor
- `packages/providers`: Typed AI/moderation/notification provider adapters with circuit breaker & deterministic rules fallback
- `infra/sql/001_initial_schema.sql`: PostgreSQL schema with Row-Level Security (RLS) policies

## Quick Start
```bash
npm install
npm run build
npm test
npm run dev
```
- Web PWA: `http://localhost:3000`
- API Server: `http://localhost:4000`
- Local Onboarding OTP: `123456` (use an email containing `kavita` or `admin` to access `/admin` Clinical CMS)
