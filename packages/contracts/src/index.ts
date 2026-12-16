import { z } from 'zod';

// ---------------------------------------------------------------------------
// Constants & Enums (PRD v1.2)
// ---------------------------------------------------------------------------

export const NON_CLINICAL_DISCLAIMER =
  'Self-reported snapshot only — not a clinical or diagnostic score.';

export const AI_DISCLOSURE_BANNER =
  'AI-assisted wellbeing support. Not a doctor, therapist, or emergency service. Does not diagnose or prescribe.';

export const CHECKIN_TAGS = [
  'study',
  'workload',
  'family',
  'sleep',
  'screen_fatigue',
  'finances',
  'social',
  'health',
  'uncertainty',
  'rested',
] as const;

export type CheckinTag = (typeof CHECKIN_TAGS)[number];

export const TierLabelSchema = z.enum([
  'Low Balance / High Strain',
  'Moderate Balance',
  'Steady Balance',
]);
export type TierLabel = z.infer<typeof TierLabelSchema>;

export const DimensionValueSchema = z.number().int().min(1).max(5).nullable();
export type DimensionValue = z.infer<typeof DimensionValueSchema>;

// ---------------------------------------------------------------------------
// Check-in & Percentage Result Contracts (FR-02, FR-03, FR-15, Appendix A1)
// ---------------------------------------------------------------------------

export const CreateCheckinRequestSchema = z.object({
  mood_value: DimensionValueSchema,
  stress_value: DimensionValueSchema,
  energy_value: DimensionValueSchema,
  sleep_value: DimensionValueSchema,
  tags: z.array(z.string().min(1).max(40)).max(10).default([]),
  optional_note: z.string().max(1000).nullable().optional().default(null),
  timezone: z.string().min(1).max(64).default('Asia/Kolkata'),
});
export type CreateCheckinRequest = z.infer<typeof CreateCheckinRequestSchema>;

export const DimensionPercentagesSchema = z.object({
  mood_pct: z.number().int().min(0).max(100).nullable(),
  calm_pct: z.number().int().min(0).max(100).nullable(),
  energy_pct: z.number().int().min(0).max(100).nullable(),
  sleep_pct: z.number().int().min(0).max(100).nullable(),
});
export type DimensionPercentages = z.infer<typeof DimensionPercentagesSchema>;

export const PercentageResultSchema = z.object({
  overall_wellbeing_pct: z.number().int().min(0).max(100).nullable(),
  tier_label: TierLabelSchema.nullable(),
  dimensions: DimensionPercentagesSchema,
  disclaimer: z.literal(NON_CLINICAL_DISCLAIMER),
});
export type PercentageResult = z.infer<typeof PercentageResultSchema>;

export const CheckinRecordSchema = z.object({
  checkin_id: z.string().uuid(),
  user_id: z.string().uuid(),
  created_at: z.string(),
  mood_value: DimensionValueSchema,
  stress_value: DimensionValueSchema,
  energy_value: DimensionValueSchema,
  sleep_value: DimensionValueSchema,
  tags: z.array(z.string()),
  optional_note: z.string().nullable(),
  timezone: z.string(),
  percentage_result: PercentageResultSchema,
});
export type CheckinRecord = z.infer<typeof CheckinRecordSchema>;

// ---------------------------------------------------------------------------
// Content, Remedies, Exercise Timers & Helplines (FR-04, FR-07, FR-08, FR-09, FR-16, FR-17)
// ---------------------------------------------------------------------------

export const ContentStatusSchema = z.enum(['draft', 'in_review', 'published', 'expired']);
export type ContentStatus = z.infer<typeof ContentStatusSchema>;

export const ContentTypeSchema = z.enum(['basic_remedy', 'exercise_timer', 'article', 'guide']);
export type ContentType = z.infer<typeof ContentTypeSchema>;

export const EffortLevelSchema = z.enum(['very_low', 'low', 'moderate']);
export type EffortLevel = z.infer<typeof EffortLevelSchema>;

export const TimerModeSchema = z.enum(['breathing', 'yoga', 'grounding']);
export type TimerMode = z.infer<typeof TimerModeSchema>;

export const TimerPhaseSchema = z.object({
  label: z.string(),
  seconds: z.number().int().positive(),
  instruction: z.string().optional(),
});
export type TimerPhase = z.infer<typeof TimerPhaseSchema>;

export const ResourceItemSchema = z.object({
  content_id: z.string(),
  type: ContentTypeSchema,
  title: z.string(),
  category: z.string(),
  language: z.string().default('en'),
  summary: z.string(),
  steps: z.array(z.string()).default([]),
  body: z.string().optional(),
  duration_minutes: z.number().int().min(1).max(30),
  effort: EffortLevelSchema,
  caution_note: z.string().optional(),
  mobility_alternative: z.string().optional(),
  non_food_alternative: z.string().optional(),
  author: z.string(),
  reviewer_id: z.string(),
  version: z.string(),
  reviewed_at: z.string(),
  review_due_at: z.string(),
  status: ContentStatusSchema,
  trigger_tags: z.array(z.string()).default([]),
});
export type ResourceItem = z.infer<typeof ResourceItemSchema>;

export const ExerciseTimerPresetSchema = z.object({
  preset_id: z.string(),
  mode: TimerModeSchema,
  title: z.string(),
  subtitle: z.string(),
  default_duration_sec: z.number().int().min(60).max(1800),
  phases: z.array(TimerPhaseSchema).min(1),
  caution_note: z.string(),
  mobility_alternative: z.string().optional(),
  effort: EffortLevelSchema,
  language: z.string().default('en'),
  reviewer_id: z.string(),
  reviewed_at: z.string(),
  review_due_at: z.string(),
  status: ContentStatusSchema,
});
export type ExerciseTimerPreset = z.infer<typeof ExerciseTimerPresetSchema>;

export const RecommendationItemSchema = z.object({
  content_id: z.string(),
  type: z.enum(['basic_remedy', 'exercise_timer', 'guide']),
  timer_mode: TimerModeSchema.optional(),
  preset_id: z.string().optional(),
  title: z.string(),
  steps: z.array(z.string()).optional(),
  phases: z.array(TimerPhaseSchema).optional(),
  reason: z.string(),
  duration_minutes: z.number().int(),
  effort: EffortLevelSchema,
  caution_note: z.string().optional(),
  optional: z.literal(true),
  reviewed_at: z.string(),
});
export type RecommendationItem = z.infer<typeof RecommendationItemSchema>;

export const RecommendationsResponseSchema = z.object({
  assistant_summary: z.string(),
  generation_mode: z.enum(['rules', 'ai']),
  items: z.array(RecommendationItemSchema).max(3),
  disclaimer: z.literal(NON_CLINICAL_DISCLAIMER),
});
export type RecommendationsResponse = z.infer<typeof RecommendationsResponseSchema>;

export const HelplineRecordSchema = z.object({
  helpline_id: z.string(),
  country_code: z.string(),
  service_name: z.string(),
  numbers: z.array(z.string()),
  hours: z.string(),
  purpose: z.string(),
  audience_scope: z.string(),
  source_url: z.string().url(),
  verified_at: z.string(),
  is_stale: z.boolean().default(false),
});
export type HelplineRecord = z.infer<typeof HelplineRecordSchema>;

// ---------------------------------------------------------------------------
// Guided Assistant Chat & Safety (FR-05, Section 11.2)
// ---------------------------------------------------------------------------

export const ActionChipSchema = z.object({
  id: z.string(),
  label: z.string(),
  kind: z.enum(['remedy', 'timer', 'percentage_review', 'help_now']),
  target_id: z.string().optional(),
  timer_mode: TimerModeSchema.optional(),
});
export type ActionChip = z.infer<typeof ActionChipSchema>;

export const ChatTurnSchema = z.object({
  turn_id: z.string(),
  role: z.enum(['user', 'assistant', 'system_safety']),
  content: z.string(),
  created_at: z.string(),
  action_chips: z.array(ActionChipSchema).default([]),
  safety_escalated: z.boolean().default(false),
});
export type ChatTurn = z.infer<typeof ChatTurnSchema>;

export const ChatSessionSchema = z.object({
  session_id: z.string().uuid(),
  user_id: z.string().uuid(),
  created_at: z.string(),
  expires_at: z.string(),
  turns: z.array(ChatTurnSchema),
});
export type ChatSession = z.infer<typeof ChatSessionSchema>;

// ---------------------------------------------------------------------------
// User Profile, Consent, Journal, Preferences, Error Envelope
// ---------------------------------------------------------------------------

export const ConsentPurposeSchema = z.enum([
  'essential_service',
  'ai_reflection',
  'push_reminders',
  'privacy_safe_telemetry',
]);
export type ConsentPurpose = z.infer<typeof ConsentPurposeSchema>;

export const ConsentRecordSchema = z.object({
  consent_id: z.string().uuid(),
  user_id: z.string().uuid(),
  purpose: ConsentPurposeSchema,
  notice_version: z.string(),
  granted: z.boolean(),
  granted_at: z.string(),
  withdrawn_at: z.string().nullable(),
});
export type ConsentRecord = z.infer<typeof ConsentRecordSchema>;

export const UserPreferencesSchema = z.object({
  locale: z.enum(['en', 'hi']).default('en'),
  timezone: z.string().default('Asia/Kolkata'),
  show_percentages: z.boolean().default(true),
  show_insights: z.boolean().default(true),
  hide_timer_seconds: z.boolean().default(false),
  reduced_motion: z.boolean().default(false),
  reminders_enabled: z.boolean().default(false),
  reminder_time: z.string().default('20:00'),
  quiet_hours_start: z.string().default('22:00'),
  quiet_hours_end: z.string().default('07:00'),
  muted_categories: z.array(z.string()).default([]),
  accessibility_exclusions: z.array(z.string()).default([]),
});
export type UserPreferences = z.infer<typeof UserPreferencesSchema>;

export const GenderSchema = z.enum([
  'prefer_not_to_say',
  'woman',
  'man',
  'non_binary',
  'other',
]);
export type Gender = z.infer<typeof GenderSchema>;

export const UserProfileSchema = z.object({
  user_id: z.string().uuid(),
  email_masked: z.string().optional(),
  age: z.number().int().min(18).max(120).optional(),
  gender: GenderSchema.default('prefer_not_to_say'),
  created_at: z.string(),
  is_adult_verified: z.boolean(),
  role: z.enum(['user', 'reviewer', 'admin']).default('user'),
  account_status: z.enum(['active', 'pending_erasure', 'erased']).default('active'),
  preferences: UserPreferencesSchema,
  consents: z.array(ConsentRecordSchema),
});
export type UserProfile = z.infer<typeof UserProfileSchema>;

export const JournalEntrySchema = z.object({
  entry_id: z.string().uuid(),
  user_id: z.string().uuid(),
  title: z.string().max(120).default('Private Reflection'),
  body: z.string().min(1).max(5000),
  created_at: z.string(),
  updated_at: z.string(),
  ai_opt_in_at: z.string().nullable().default(null),
  ai_reflection: z.string().nullable().default(null),
});
export type JournalEntry = z.infer<typeof JournalEntrySchema>;

export const ApiErrorEnvelopeSchema = z.object({
  error: z.object({
    code: z.string(),
    safe_message: z.string(),
    request_id: z.string(),
    field_errors: z.record(z.string()).optional(),
  }),
});
export type ApiErrorEnvelope = z.infer<typeof ApiErrorEnvelopeSchema>;
