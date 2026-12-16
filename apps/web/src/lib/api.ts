import type {
  CheckinRecord,
  CreateCheckinRequest,
  ExerciseTimerPreset,
  HelplineRecord,
  JournalEntry,
  RecommendationsResponse,
  ResourceItem,
  UserPreferences,
  UserProfile,
} from '@mindwell/contracts';

export interface CmsGovernanceSummary {
  total_resources: number;
  published_resources: number;
  in_review_resources: number;
  draft_or_expired_resources: number;
  total_timers: number;
  published_timers: number;
  stale_helplines_count: number;
  verification_sla_days: number;
  policy_version: string;
  last_updated_at: string;
}

export interface CmsAuditLogEntry {
  audit_id: string;
  actor_id: string;
  action: string;
  target_id: string;
  details: string;
  created_at: string;
}

export interface CmsOverviewResponse {
  resources: ResourceItem[];
  timer_presets: ExerciseTimerPreset[];
  helplines: HelplineRecord[];
  audit_logs: CmsAuditLogEntry[];
  safety_events_count: number;
  governance_summary?: CmsGovernanceSummary;
}

export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || 'https://ai-mental-health-isca.onrender.com';

const TOKEN_KEY = 'mindwell_session_token';

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.sessionStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  if (token) {
    window.sessionStorage.setItem(TOKEN_KEY, token);
  } else {
    window.sessionStorage.removeItem(TOKEN_KEY);
  }
}

async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const token = getAuthToken();
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      (data as { error?: { safe_message?: string } })?.error?.safe_message ||
      `Request failed (${res.status})`;
    const err = new Error(msg) as Error & { code?: string; status?: number };
    err.code = (data as { error?: { code?: string } })?.error?.code;
    err.status = res.status;
    throw err;
  }
  return data as T;
}

export const api = {
  createAdultSession: (body: {
    age: number;
    gender: 'prefer_not_to_say' | 'woman' | 'man' | 'non_binary' | 'other';
    is_adult_confirmed: boolean;
    locale: 'en' | 'hi';
    consents: {
      essential_service: true;
      ai_reflection: boolean;
      push_reminders: boolean;
      privacy_safe_telemetry: boolean;
    };
  }) =>
    apiFetch<{ access_token: string; user: UserProfile }>('/api/v1/auth/session', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  requestOtp: (body: { email: string; is_adult_confirmed: boolean; birth_year?: number }) =>
    apiFetch<{ status: string; email_masked: string; dev_hint?: string }>(
      '/api/v1/auth/otp/request',
      { method: 'POST', body: JSON.stringify(body) },
    ),

  verifyOtp: (body: {
    email: string;
    otp: string;
    is_adult_confirmed: true;
    locale: 'en' | 'hi';
    consents: {
      essential_service: true;
      ai_reflection: boolean;
      push_reminders: boolean;
      privacy_safe_telemetry: boolean;
    };
  }) =>
    apiFetch<{ access_token: string; user: UserProfile }>(
      '/api/v1/auth/otp/verify',
      { method: 'POST', body: JSON.stringify(body) },
    ),

  getMe: () => apiFetch<UserProfile>('/api/v1/me'),

  updatePreferences: (prefs: Partial<UserPreferences>) =>
    apiFetch<UserProfile>('/api/v1/me/preferences', {
      method: 'PATCH',
      body: JSON.stringify(prefs),
    }),

  updateConsent: (purpose: string, granted: boolean) =>
    apiFetch<{ consents: UserProfile['consents'] }>('/api/v1/me/consents', {
      method: 'POST',
      body: JSON.stringify({ purpose, granted }),
    }),

  createCheckin: (body: CreateCheckinRequest, idempotencyKey: string) =>
    apiFetch<{
      checkin_id: string;
      saved_at: string;
      status: string;
      percentage_result: CheckinRecord['percentage_result'];
    }>('/api/v1/checkins', {
      method: 'POST',
      headers: { 'Idempotency-Key': idempotencyKey },
      body: JSON.stringify(body),
    }),

  listCheckins: (limit = 30) =>
    apiFetch<{ items: CheckinRecord[]; total: number }>(
      `/api/v1/checkins?limit=${limit}`,
    ),

  deleteCheckin: (id: string) =>
    apiFetch<{ status: string }>(`/api/v1/checkins/${id}`, { method: 'DELETE' }),

  getRecommendations: (checkinId?: string) =>
    apiFetch<RecommendationsResponse>(
      checkinId
        ? `/api/v1/recommendations?checkin_id=${encodeURIComponent(checkinId)}`
        : '/api/v1/recommendations',
    ),

  getTimerPresets: () =>
    apiFetch<{ presets: ExerciseTimerPreset[] }>('/api/v1/timers/presets'),

  logTimerCompletion: (body: {
    preset_id: string;
    mode: 'breathing' | 'yoga' | 'grounding';
    completed_seconds: number;
  }) =>
    apiFetch('/api/v1/timers/completions', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  listTimerCompletions: () =>
    apiFetch<{
      items: Array<{
        log_id: string;
        preset_id: string;
        mode: 'breathing' | 'yoga' | 'grounding';
        completed_seconds: number;
        completed_at: string;
      }>;
    }>('/api/v1/timers/completions'),

  createChatSession: () =>
    apiFetch<{ session_id: string; expires_at: string }>('/api/v1/chat/sessions', {
      method: 'POST',
    }),

  sendChatMessage: (session_id: string, message: string) =>
    apiFetch<{
      session_id: string;
      mode: 'rules' | 'ai';
      halt_timers_and_chat: boolean;
      safety_escalated: boolean;
      turn: {
        turn_id: string;
        role: 'assistant' | 'system_safety';
        content: string;
        created_at: string;
        action_chips: Array<{
          id: string;
          label: string;
          kind: 'remedy' | 'timer' | 'percentage_review' | 'help_now';
          target_id?: string;
          timer_mode?: 'breathing' | 'yoga' | 'grounding';
        }>;
        safety_escalated: boolean;
      };
    }>('/api/v1/chat/messages', {
      method: 'POST',
      body: JSON.stringify({ session_id, message }),
    }),

  deleteChatSession: (id: string) =>
    apiFetch('/api/v1/chat/sessions/' + id, { method: 'DELETE' }),

  listResources: (params?: { category?: string; q?: string; type?: string }) => {
    const sp = new URLSearchParams();
    if (params?.category) sp.set('category', params.category);
    if (params?.q) sp.set('q', params.q);
    if (params?.type) sp.set('type', params.type);
    const qs = sp.toString();
    return apiFetch<{ items: ResourceItem[] }>(`/api/v1/resources${qs ? `?${qs}` : ''}`);
  },

  listHelplines: () =>
    apiFetch<{ country: string; helplines: HelplineRecord[] }>('/api/v1/helplines'),

  submitFeedback: (body: { content_id: string; rating?: number; issue_flag?: string }) =>
    apiFetch('/api/v1/feedback', { method: 'POST', body: JSON.stringify(body) }),

  listJournal: () => apiFetch<{ items: JournalEntry[] }>('/api/v1/journal'),

  createJournal: (body: { title: string; body: string }) =>
    apiFetch<JournalEntry>('/api/v1/journal', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  reflectJournal: (id: string) =>
    apiFetch<{ entry_id: string; safety_escalated: boolean; reflection: string }>(
      `/api/v1/journal/${id}/reflect`,
      { method: 'POST' },
    ),

  deleteJournal: (id: string) =>
    apiFetch(`/api/v1/journal/${id}`, { method: 'DELETE' }),

  exportMyData: () =>
    apiFetch<Record<string, unknown>>('/api/v1/me/export', { method: 'POST' }),

  deleteMyAccount: (payload: { confirm?: boolean; confirm_phrase?: string }) =>
    apiFetch<{ status: string; receipt: Record<string, unknown> }>('/api/v1/me', {
      method: 'DELETE',
      body: JSON.stringify(payload),
    }),

  getCmsOverview: () =>
    apiFetch<CmsOverviewResponse>('/api/v1/cms/overview'),

  getAdminOverview: () =>
    apiFetch<CmsOverviewResponse>('/api/v1/admin/overview'),

  reviewResource: (id: string, status: string) =>
    apiFetch(`/api/v1/admin/resources/${id}/review`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    }),

  reviewTimerPreset: (id: string, status: string) =>
    apiFetch(`/api/v1/admin/timers/${id}/review`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    }),

  verifyHelpline: (id: string) =>
    apiFetch(`/api/v1/admin/helplines/${id}/verify`, { method: 'POST' }),
};
