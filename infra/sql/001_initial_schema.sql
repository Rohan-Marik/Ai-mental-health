-- MindWell v1.2 — PostgreSQL + Row-Level Security (RLS) Schema
-- Hosting target: India region (ap-south-1 Mumbai), KMS AES-256 at rest.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE user_profiles (
  user_id UUID PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  locale TEXT NOT NULL DEFAULT 'en',
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  is_adult_verified BOOLEAN NOT NULL DEFAULT FALSE CHECK (is_adult_verified = TRUE),
  show_percentages BOOLEAN NOT NULL DEFAULT TRUE,
  show_insights BOOLEAN NOT NULL DEFAULT TRUE,
  hide_timer_seconds BOOLEAN NOT NULL DEFAULT FALSE,
  reduced_motion BOOLEAN NOT NULL DEFAULT FALSE,
  reminders_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  quiet_hours_start TEXT NOT NULL DEFAULT '22:00',
  quiet_hours_end TEXT NOT NULL DEFAULT '07:00',
  account_status TEXT NOT NULL DEFAULT 'active' CHECK (account_status IN ('active', 'pending_erasure', 'erased'))
);

CREATE TABLE consent_records (
  consent_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES user_profiles(user_id) ON DELETE CASCADE,
  purpose TEXT NOT NULL CHECK (purpose IN ('essential_service', 'ai_reflection', 'push_reminders', 'privacy_safe_telemetry')),
  notice_version TEXT NOT NULL,
  granted BOOLEAN NOT NULL,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  withdrawn_at TIMESTAMPTZ
);

CREATE TABLE checkins (
  checkin_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES user_profiles(user_id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  mood INT CHECK (mood BETWEEN 1 AND 5),
  stress INT CHECK (stress BETWEEN 1 AND 5),
  energy INT CHECK (energy BETWEEN 1 AND 5),
  sleep INT CHECK (sleep BETWEEN 1 AND 5),
  overall_pct INT CHECK (overall_pct BETWEEN 0 AND 100),
  dimension_pcts JSONB NOT NULL,
  tags TEXT[] NOT NULL DEFAULT '{}',
  encrypted_note BYTEA
);
CREATE INDEX idx_checkins_user_created ON checkins (user_id, created_at DESC);

CREATE TABLE journal_entries (
  entry_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES user_profiles(user_id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'Private Reflection',
  encrypted_body BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ai_opt_in_at TIMESTAMPTZ
);

CREATE TABLE chat_sessions (
  session_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES user_profiles(user_id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + INTERVAL '24 hours')
);

CREATE TABLE chat_turns (
  turn_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES chat_sessions(session_id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES user_profiles(user_id) ON DELETE CASCADE,
  turn_index INT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system_safety')),
  encrypted_content BYTEA NOT NULL,
  action_chips JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE timer_session_logs (
  log_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES user_profiles(user_id) ON DELETE CASCADE,
  preset_id TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('breathing', 'yoga', 'grounding')),
  duration_sec INT NOT NULL CHECK (duration_sec >= 0),
  completed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE resources_and_remedies (
  content_id TEXT PRIMARY KEY,
  content_type TEXT NOT NULL CHECK (content_type IN ('basic_remedy', 'article', 'guide')),
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  steps JSONB NOT NULL DEFAULT '[]',
  caution_note TEXT,
  language TEXT NOT NULL DEFAULT 'en',
  body TEXT,
  reviewer_id TEXT NOT NULL,
  reviewed_at TIMESTAMPTZ NOT NULL,
  review_due_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('draft', 'in_review', 'published', 'expired'))
);

CREATE TABLE exercise_timer_presets (
  preset_id TEXT PRIMARY KEY,
  mode TEXT NOT NULL CHECK (mode IN ('breathing', 'yoga', 'grounding')),
  title TEXT NOT NULL,
  default_duration_sec INT NOT NULL,
  phases JSONB NOT NULL,
  caution_note TEXT NOT NULL,
  reviewer_id TEXT NOT NULL,
  reviewed_at TIMESTAMPTZ NOT NULL,
  review_due_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('draft', 'in_review', 'published', 'expired'))
);

CREATE TABLE helplines (
  helpline_id TEXT PRIMARY KEY,
  country_code TEXT NOT NULL,
  service_name TEXT NOT NULL,
  numbers TEXT[] NOT NULL,
  purpose TEXT NOT NULL,
  source_url TEXT NOT NULL,
  verified_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE safety_events (
  event_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID,
  trigger_category TEXT NOT NULL,
  policy_version TEXT NOT NULL,
  action_taken TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE deletion_jobs (
  job_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  requested_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  live_purged_at TIMESTAMPTZ,
  backup_expiry_at TIMESTAMPTZ NOT NULL DEFAULT (now() + INTERVAL '30 days'),
  status TEXT NOT NULL CHECK (status IN ('queued', 'live_purged', 'completed'))
);

-- ---------------------------------------------------------------------------
-- Row-Level Security (RLS) Policies — Owner-Scoped
-- ---------------------------------------------------------------------------
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE consent_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE checkins ENABLE ROW LEVEL SECURITY;
ALTER TABLE journal_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_turns ENABLE ROW LEVEL SECURITY;
ALTER TABLE timer_session_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY user_profiles_owner ON user_profiles USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY consent_records_owner ON consent_records USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY checkins_owner ON checkins USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY journal_entries_owner ON journal_entries USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY chat_sessions_owner ON chat_sessions USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY chat_turns_owner ON chat_turns USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY timer_session_logs_owner ON timer_session_logs USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Public read for published, unexpired content
ALTER TABLE resources_and_remedies ENABLE ROW LEVEL SECURITY;
CREATE POLICY published_resources_read ON resources_and_remedies
  FOR SELECT USING (status = 'published' AND review_due_at > now());

ALTER TABLE exercise_timer_presets ENABLE ROW LEVEL SECURITY;
CREATE POLICY published_timers_read ON exercise_timer_presets
  FOR SELECT USING (status = 'published' AND review_due_at > now());
