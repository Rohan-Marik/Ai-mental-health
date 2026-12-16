import crypto from 'node:crypto';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import { z } from 'zod';
import {
  ConsentPurposeSchema,
  CreateCheckinRequestSchema,
  GenderSchema,
  NON_CLINICAL_DISCLAIMER,
  UserPreferencesSchema,
  type ApiErrorEnvelope,
  type CheckinRecord,
  type ConsentRecord,
  type HelplineRecord,
  type JournalEntry,
  type UserProfile,
} from '@mindwell/contracts';
import {
  calculateWellbeingPercentage,
  evaluateUserSafety,
  generateRecommendations,
  redactPII,
} from '@mindwell/domain';
import {
  GuidedAssistantProvider,
  SafeModerationProvider,
} from '@mindwell/providers';
import { decryptText, encryptText, maskEmail, signToken, verifyToken } from './crypto.js';
import { LocalStore } from './store.js';

interface AuthedRequest extends Request {
  requestId?: string;
  auth?: {
    userId: string;
    role: 'user' | 'reviewer' | 'admin';
  };
}

function sendError(
  res: Response,
  status: number,
  code: string,
  safe_message: string,
  request_id = 'req_unknown',
  field_errors?: Record<string, string>,
): void {
  const payload: ApiErrorEnvelope = {
    error: {
      code,
      safe_message,
      request_id,
      ...(field_errors ? { field_errors } : {}),
    },
  };
  res.status(status).json(payload);
}

export function createApp(options?: { persistToDisk?: boolean }) {
  const app = express();
  const store = new LocalStore(options?.persistToDisk ?? true);
  const moderation = new SafeModerationProvider(process.env.OPENAI_API_KEY);
  const assistant = new GuidedAssistantProvider({
    openAiApiKey: process.env.OPENAI_API_KEY,
    geminiApiKey: process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY,
    geminiModel: process.env.GEMINI_MODEL || 'gemini-4-hydrogen',
  });

  // Sliding window rate limiter (in-memory)
  const rateBuckets = new Map<string, number[]>();
  function checkRateLimit(key: string, maxRequests = 60, windowMs = 60_000): boolean {
    const now = Date.now();
    const arr = (rateBuckets.get(key) ?? []).filter((t) => now - t < windowMs);
    if (arr.length >= maxRequests) return false;
    arr.push(now);
    rateBuckets.set(key, arr);
    return true;
  }

  // Pending OTP codes (ephemeral, never persisted)
  const pendingOtps = new Map<string, { code: string; expiresAt: number }>();

  app.use(helmet());
  const allowedOrigins = process.env.WEB_ORIGIN
    ? [process.env.WEB_ORIGIN]
    : ['http://localhost:3000', 'http://127.0.0.1:3000'];
  app.use(
    cors({
      origin: allowedOrigins,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '256kb' }));

  // Attach request_id and zero-PII safe logging
  app.use((req: Request, res: Response, next: NextFunction) => {
    const areq = req as AuthedRequest;
    areq.requestId = `req_${crypto.randomUUID().slice(0, 8)}`;
    res.setHeader('X-Request-Id', areq.requestId);
    next();
  });

  function requireAuth(req: Request, res: Response, next: NextFunction): void {
    const areq = req as AuthedRequest;
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      sendError(res, 401, 'UNAUTHORIZED', 'Authentication required.', areq.requestId);
      return;
    }
    const token = header.slice('Bearer '.length).trim();
    const verified = verifyToken(token);
    if (!verified) {
      sendError(res, 401, 'INVALID_TOKEN', 'Session expired or invalid.', areq.requestId);
      return;
    }
    const user = store.data.users[verified.sub];
    if (!user || user.account_status !== 'active') {
      sendError(res, 401, 'ACCOUNT_UNAVAILABLE', 'Account is not active.', areq.requestId);
      return;
    }
    areq.auth = { userId: verified.sub, role: user.role };
    next();
  }

  function requireAdminOrReviewer(req: Request, res: Response, next: NextFunction): void {
    const areq = req as AuthedRequest;
    if (!areq.auth || (areq.auth.role !== 'admin' && areq.auth.role !== 'reviewer')) {
      sendError(res, 403, 'FORBIDDEN', 'Clinical reviewer or admin role required.', areq.requestId);
      return;
    }
    next();
  }

  // Health check
  app.get('/api/v1/health', (_req, res) => {
    res.json({ status: 'ok', service: 'mindwell-api', version: '1.2.0' });
  });

  // -------------------------------------------------------------------------
  // Auth & Onboarding (FR-01 — Strict 18+ Gate, Age & Gender, DPDP 2023 Consent)
  // -------------------------------------------------------------------------

  app.post('/api/v1/auth/session', (req, res) => {
    const areq = req as AuthedRequest;
    const schema = z.object({
      age: z.number().int().min(1).max(120),
      gender: GenderSchema.default('prefer_not_to_say'),
      is_adult_confirmed: z.boolean(),
      locale: z.enum(['en', 'hi']).default('en'),
      role: z.enum(['user', 'reviewer', 'admin']).optional(),
      consents: z.object({
        essential_service: z.literal(true),
        ai_reflection: z.boolean().default(false),
        push_reminders: z.boolean().default(false),
        privacy_safe_telemetry: z.boolean().default(false),
      }),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      sendError(
        res,
        400,
        'VALIDATION_ERROR',
        'Please provide a valid age, gender selection, and essential service consent.',
        areq.requestId,
      );
      return;
    }

    if (!parsed.data.is_adult_confirmed || parsed.data.age < 18) {
      // Do NOT store minor PII (FR-01, DPDP Section 9)
      sendError(
        res,
        403,
        'AGE_GATE_UNDER_18',
        'MindWell is strictly for adults aged 18 and above. No personal data was stored. For youth support in India, call Child Helpline 1098.',
        areq.requestId,
      );
      return;
    }

    const userId = crypto.randomUUID();
    const nowIso = new Date().toISOString();
    const purposes = ConsentPurposeSchema.options;
    const consents: ConsentRecord[] = purposes.map((purpose) => ({
      consent_id: crypto.randomUUID(),
      user_id: userId,
      purpose,
      notice_version: 'v1.2-2026-12-14',
      granted: parsed.data.consents[purpose],
      granted_at: nowIso,
      withdrawn_at: null,
    }));
    store.data.consents.push(...consents);

    const profile: UserProfile = {
      user_id: userId,
      age: parsed.data.age,
      gender: parsed.data.gender,
      created_at: nowIso,
      is_adult_verified: true,
      role: parsed.data.role ?? 'user',
      account_status: 'active',
      preferences: UserPreferencesSchema.parse({ locale: parsed.data.locale }),
      consents,
    };
    store.data.users[userId] = profile;
    store.save();

    const token = signToken({ sub: profile.user_id, role: profile.role });
    res.json({
      access_token: token,
      token_type: 'Bearer',
      expires_in: 43200,
      user: profile,
    });
  });

  app.post('/api/v1/auth/otp/request', (req, res) => {
    const areq = req as AuthedRequest;
    const schema = z.object({
      email: z.string().email(),
      is_adult_confirmed: z.boolean(),
      birth_year: z.number().int().min(1900).max(2100).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      sendError(res, 400, 'VALIDATION_ERROR', 'Please enter a valid email address.', areq.requestId);
      return;
    }

    const currentYear = new Date().getFullYear();
    const inferredAge = parsed.data.birth_year ? currentYear - parsed.data.birth_year : 18;
    if (!parsed.data.is_adult_confirmed || inferredAge < 18) {
      // Do NOT store minor PII (FR-01, DPDP Section 9)
      sendError(
        res,
        403,
        'AGE_GATE_UNDER_18',
        'MindWell is strictly for adults aged 18 and above. No personal data was stored. For youth support in India, call Child Helpline 1098.',
        areq.requestId,
      );
      return;
    }

    const email = parsed.data.email.trim().toLowerCase();
    // Deterministic demo OTP "123456" in dev/test, or random 6-digit in prod
    const code = process.env.NODE_ENV === 'production'
      ? String(crypto.randomInt(100000, 999999))
      : '123456';
    pendingOtps.set(email, { code, expiresAt: Date.now() + 10 * 60_000 });

    res.json({
      status: 'otp_sent',
      email_masked: maskEmail(email),
      expires_in_seconds: 600,
      dev_hint: process.env.NODE_ENV === 'production' ? undefined : 'Use OTP 123456 for local verification',
    });
  });

  app.post('/api/v1/auth/otp/verify', (req, res) => {
    const areq = req as AuthedRequest;
    const schema = z.object({
      email: z.string().email(),
      otp: z.string().min(4).max(12),
      is_adult_confirmed: z.literal(true),
      locale: z.enum(['en', 'hi']).default('en'),
      role: z.enum(['user', 'reviewer', 'admin']).optional(),
      consents: z.object({
        essential_service: z.literal(true),
        ai_reflection: z.boolean().default(false),
        push_reminders: z.boolean().default(false),
        privacy_safe_telemetry: z.boolean().default(false),
      }),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      sendError(
        res,
        400,
        'VALIDATION_ERROR',
        'Adult confirmation, essential service consent, and valid OTP are required.',
        areq.requestId,
      );
      return;
    }

    const email = parsed.data.email.trim().toLowerCase();
    const pending = pendingOtps.get(email);
    const allowDemoBypass = process.env.NODE_ENV !== 'production' && parsed.data.otp === '123456';
    if (!allowDemoBypass && (!pending || pending.expiresAt < Date.now() || pending.code !== parsed.data.otp)) {
      sendError(res, 401, 'INVALID_OTP', 'The verification code is invalid or expired.', areq.requestId);
      return;
    }
    pendingOtps.delete(email);

    let userId = store.data.emailToUserId[email];
    const nowIso = new Date().toISOString();

    if (!userId || !store.data.users[userId] || store.data.users[userId].account_status !== 'active') {
      userId = crypto.randomUUID();
      const purposes = ConsentPurposeSchema.options;
      const consents: ConsentRecord[] = purposes.map((purpose) => ({
        consent_id: crypto.randomUUID(),
        user_id: userId,
        purpose,
        notice_version: 'v1.2-2026-12-14',
        granted: parsed.data.consents[purpose],
        granted_at: nowIso,
        withdrawn_at: null,
      }));
      store.data.consents.push(...consents);

      const profile: UserProfile = {
        user_id: userId,
        email_masked: maskEmail(email),
        gender: 'prefer_not_to_say',
        created_at: nowIso,
        is_adult_verified: true,
        role: parsed.data.role ?? (email.includes('kavita') || email.includes('admin') ? 'reviewer' : 'user'),
        account_status: 'active',
        preferences: UserPreferencesSchema.parse({ locale: parsed.data.locale }),
        consents,
      };
      store.data.users[userId] = profile;
      store.data.emailToUserId[email] = userId;
      store.save();
    }

    const user = store.data.users[userId];
    const token = signToken({ sub: user.user_id, role: user.role });

    res.json({
      access_token: token,
      token_type: 'Bearer',
      expires_in: 43200,
      user,
    });
  });

  // -------------------------------------------------------------------------
  // Profile & Preferences (FR-11, FR-12)
  // -------------------------------------------------------------------------

  app.get('/api/v1/me', requireAuth, (req, res) => {
    const areq = req as AuthedRequest;
    res.setHeader('Cache-Control', 'no-store');
    res.json(store.data.users[areq.auth!.userId]);
  });

  app.patch('/api/v1/me/preferences', requireAuth, (req, res) => {
    const areq = req as AuthedRequest;
    const strictSchema = UserPreferencesSchema.partial().strict();
    const parsed = strictSchema.safeParse(req.body);
    if (!parsed.success) {
      sendError(
        res,
        400,
        'VALIDATION_ERROR',
        'Invalid or unknown preference fields.',
        areq.requestId,
      );
      return;
    }

    const user = store.data.users[areq.auth!.userId];
    user.preferences = { ...user.preferences, ...parsed.data };
    store.save();
    res.json(user);
  });

  app.post('/api/v1/me/consents', requireAuth, (req, res) => {
    const areq = req as AuthedRequest;
    const schema = z.object({
      purpose: ConsentPurposeSchema,
      granted: z.boolean(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      sendError(res, 400, 'VALIDATION_ERROR', 'Invalid consent update.', areq.requestId);
      return;
    }
    const user = store.data.users[areq.auth!.userId];
    const nowIso = new Date().toISOString();
    const record: ConsentRecord = {
      consent_id: crypto.randomUUID(),
      user_id: user.user_id,
      purpose: parsed.data.purpose,
      notice_version: 'v1.2-2026-12-14',
      granted: parsed.data.granted,
      granted_at: nowIso,
      withdrawn_at: parsed.data.granted ? null : nowIso,
    };
    store.data.consents.push(record);
    user.consents = [
      ...user.consents.filter((c) => c.purpose !== parsed.data.purpose),
      record,
    ];
    store.save();
    res.json({ consents: user.consents });
  });

  // -------------------------------------------------------------------------
  // Check-ins & Deterministic Percentage Engine (FR-02, FR-03, FR-15, Appendix A1)
  // -------------------------------------------------------------------------

  app.post('/api/v1/checkins', requireAuth, (req, res) => {
    const areq = req as AuthedRequest;
    const idempotencyKey = req.header('Idempotency-Key');
    if (!idempotencyKey) {
      sendError(
        res,
        400,
        'MISSING_IDEMPOTENCY_KEY',
        'Idempotency-Key header is required.',
        areq.requestId,
      );
      return;
    }

    const cacheKey = `${areq.auth!.userId}:${idempotencyKey}`;
    if (store.data.idempotencyCache[cacheKey]) {
      res.json(store.data.idempotencyCache[cacheKey]);
      return;
    }

    const parsed = CreateCheckinRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      const field_errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join('.') || 'checkin';
        field_errors[key] = 'Value must be an integer between 1 and 5, or null.';
      }
      sendError(
        res,
        400,
        'VALIDATION_ERROR',
        'Please review the highlighted check-in fields.',
        areq.requestId,
        field_errors,
      );
      return;
    }

    const percentage_result = calculateWellbeingPercentage(parsed.data);
    const checkin_id = crypto.randomUUID();
    const saved_at = new Date().toISOString();

    store.data.checkins.push({
      checkin_id,
      user_id: areq.auth!.userId,
      created_at: saved_at,
      mood_value: parsed.data.mood_value,
      stress_value: parsed.data.stress_value,
      energy_value: parsed.data.energy_value,
      sleep_value: parsed.data.sleep_value,
      tags: parsed.data.tags,
      timezone: parsed.data.timezone,
      percentage_result,
      encrypted_note: parsed.data.optional_note ? encryptText(parsed.data.optional_note) : null,
    });

    const responsePayload = {
      checkin_id,
      saved_at,
      status: 'saved',
      percentage_result,
    };
    store.data.idempotencyCache[cacheKey] = responsePayload;
    store.save();
    res.json(responsePayload);
  });

  app.get('/api/v1/checkins', requireAuth, (req, res) => {
    const areq = req as AuthedRequest;
    res.setHeader('Cache-Control', 'no-store');
    const limit = Math.min(90, Math.max(1, Number(req.query.limit ?? 30) || 30));
    const from = typeof req.query.from === 'string' ? new Date(req.query.from).getTime() : 0;
    const to = typeof req.query.to === 'string' ? new Date(req.query.to).getTime() : Date.now() + 86400000;

    const items: CheckinRecord[] = store.data.checkins
      .filter((c) => c.user_id === areq.auth!.userId)
      .filter((c) => {
        const ts = new Date(c.created_at).getTime();
        return ts >= from && ts <= to;
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, limit)
      .map((c) => ({
        checkin_id: c.checkin_id,
        user_id: c.user_id,
        created_at: c.created_at,
        mood_value: c.mood_value,
        stress_value: c.stress_value,
        energy_value: c.energy_value,
        sleep_value: c.sleep_value,
        tags: c.tags,
        optional_note: c.encrypted_note ? decryptText(c.encrypted_note) : null,
        timezone: c.timezone,
        percentage_result: c.percentage_result,
      }));

    res.json({ items, total: items.length });
  });

  app.delete('/api/v1/checkins/:id', requireAuth, (req, res) => {
    const areq = req as AuthedRequest;
    const idx = store.data.checkins.findIndex(
      (c) => c.checkin_id === req.params.id && c.user_id === areq.auth!.userId,
    );
    if (idx === -1) {
      sendError(res, 404, 'NOT_FOUND', 'Check-in not found.', areq.requestId);
      return;
    }
    store.data.checkins.splice(idx, 1);
    store.save();
    res.json({ status: 'deleted', checkin_id: req.params.id });
  });

  // -------------------------------------------------------------------------
  // Recommendations & Analysis (FR-03, FR-04, FR-16, Appendix A2)
  // -------------------------------------------------------------------------

  app.get('/api/v1/recommendations', requireAuth, (req, res) => {
    const areq = req as AuthedRequest;
    const checkinId = typeof req.query.checkin_id === 'string' ? req.query.checkin_id : undefined;

    const rawCheckin = checkinId
      ? store.data.checkins.find(
          (c) => c.checkin_id === checkinId && c.user_id === areq.auth!.userId,
        )
      : store.data.checkins
          .filter((c) => c.user_id === areq.auth!.userId)
          .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];

    if (!rawCheckin) {
      // Return safe default recommendations if no check-in exists yet
      const fallbackCheckin: CheckinRecord = {
        checkin_id: crypto.randomUUID(),
        user_id: areq.auth!.userId,
        created_at: new Date().toISOString(),
        mood_value: null,
        stress_value: null,
        energy_value: null,
        sleep_value: null,
        tags: [],
        optional_note: null,
        timezone: 'Asia/Kolkata',
        percentage_result: calculateWellbeingPercentage({
          mood_value: null,
          stress_value: null,
          energy_value: null,
          sleep_value: null,
        }),
      };
      const result = generateRecommendations({
        checkin: fallbackCheckin,
        resources: store.data.resources,
        timerPresets: store.data.timerPresets,
        preferences: store.data.users[areq.auth!.userId].preferences,
      });
      res.json(result);
      return;
    }

    const checkin: CheckinRecord = {
      ...rawCheckin,
      optional_note: null,
    };
    const result = generateRecommendations({
      checkin,
      resources: store.data.resources,
      timerPresets: store.data.timerPresets,
      preferences: store.data.users[areq.auth!.userId].preferences,
    });
    res.json(result);
  });

  app.post('/api/v1/analysis/checkin', requireAuth, (req, res) => {
    const areq = req as AuthedRequest;
    const checkinId = typeof req.body?.checkin_id === 'string' ? req.body.checkin_id : '';
    const rawCheckin = store.data.checkins.find(
      (c) => c.checkin_id === checkinId && c.user_id === areq.auth!.userId,
    );
    if (!rawCheckin) {
      sendError(res, 404, 'NOT_FOUND', 'Check-in not found.', areq.requestId);
      return;
    }
    const result = generateRecommendations({
      checkin: { ...rawCheckin, optional_note: null },
      resources: store.data.resources,
      timerPresets: store.data.timerPresets,
      preferences: store.data.users[areq.auth!.userId].preferences,
    });
    res.json({
      checkin_id: rawCheckin.checkin_id,
      percentage_result: rawCheckin.percentage_result,
      ...result,
    });
  });

  // -------------------------------------------------------------------------
  // Exercise Timers (FR-07, FR-17)
  // -------------------------------------------------------------------------

  app.get('/api/v1/timers/presets', (_req, res) => {
    const now = new Date();
    const published = store.data.timerPresets.filter(
      (t) => t.status === 'published' && new Date(t.review_due_at) > now,
    );
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.json({ presets: published });
  });

  app.post('/api/v1/timers/completions', requireAuth, (req, res) => {
    const areq = req as AuthedRequest;
    if (!checkRateLimit(`timer:${areq.auth!.userId}`, 30, 60_000)) {
      sendError(res, 429, 'RATE_LIMITED', 'Too many requests. Please wait a moment.', areq.requestId);
      return;
    }
    const schema = z.object({
      preset_id: z.string(),
      mode: z.enum(['breathing', 'yoga', 'grounding']),
      completed_seconds: z.number().int().min(10).max(3600),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      sendError(res, 400, 'VALIDATION_ERROR', 'Invalid timer completion payload.', areq.requestId);
      return;
    }
    const log = {
      log_id: crypto.randomUUID(),
      user_id: areq.auth!.userId,
      preset_id: parsed.data.preset_id,
      mode: parsed.data.mode,
      completed_seconds: parsed.data.completed_seconds,
      completed_at: new Date().toISOString(),
    };
    store.data.timerLogs.push(log);
    store.save();
    res.json(log);
  });

  app.get('/api/v1/timers/completions', requireAuth, (req, res) => {
    const areq = req as AuthedRequest;
    const logs = store.data.timerLogs
      .filter((l) => l.user_id === areq.auth!.userId)
      .sort((a, b) => b.completed_at.localeCompare(a.completed_at))
      .slice(0, 50);
    res.json({ items: logs });
  });

  // -------------------------------------------------------------------------
  // Guided Wellbeing Assistant (FR-05, Section 3.2 & 11.2 — Fail Closed)
  // -------------------------------------------------------------------------

  app.post('/api/v1/chat/sessions', requireAuth, (req, res) => {
    const areq = req as AuthedRequest;
    store.purgeExpiredChatSessions();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const session = {
      session_id: crypto.randomUUID(),
      user_id: areq.auth!.userId,
      created_at: now.toISOString(),
      expires_at: expiresAt.toISOString(),
      turns: [],
    };
    store.data.chatSessions.push(session);
    store.save();
    res.json({
      session_id: session.session_id,
      created_at: session.created_at,
      expires_at: session.expires_at,
      turns: [],
    });
  });

  app.post('/api/v1/chat/messages', requireAuth, async (req, res) => {
    const areq = req as AuthedRequest;
    store.purgeExpiredChatSessions();
    if (!checkRateLimit(`chat:${areq.auth!.userId}`, 25, 60_000)) {
      sendError(res, 429, 'RATE_LIMITED', 'Please pause a moment before sending another message.', areq.requestId);
      return;
    }

    const schema = z.object({
      session_id: z.string().uuid(),
      message: z.string().min(1).max(1500),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      sendError(res, 400, 'VALIDATION_ERROR', 'Message must be between 1 and 1500 characters.', areq.requestId);
      return;
    }

    const session = store.data.chatSessions.find(
      (s) => s.session_id === parsed.data.session_id && s.user_id === areq.auth!.userId,
    );
    if (!session) {
      sendError(res, 404, 'SESSION_NOT_FOUND', 'Chat session expired or not found.', areq.requestId);
      return;
    }

    const userText = parsed.data.message.trim();
    const safety = evaluateUserSafety(userText);

    if (safety.category) {
      store.data.safetyEvents.push({
        event_id: crypto.randomUUID(),
        user_id: null, // Never store raw user text or link PII unnecessarily
        trigger_category: safety.category,
        policy_version: 'v1.2',
        action_taken: safety.halt_timers_and_chat ? 'halted_and_escalated_help_now' : 'policy_guardrail_reply',
        created_at: new Date().toISOString(),
      });
    }

    // Fail-closed moderation check
    try {
      await moderation.moderate(userText);
    } catch {
      res.status(503).json({
        error: {
          code: 'MODERATION_UNAVAILABLE',
          safe_message:
            'Assistant moderation is temporarily unavailable. Your deterministic percentage balance, offline remedies, exercise timers, and Help Now contacts remain available.',
          request_id: areq.requestId,
        },
        helplines: store.data.helplines,
      });
      return;
    }

    const latestRaw = store.data.checkins
      .filter((c) => c.user_id === areq.auth!.userId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];

    const latestCheckin: CheckinRecord | null = latestRaw
      ? { ...latestRaw, optional_note: null }
      : null;

    const now = new Date();
    const publishedResources = store.data.resources.filter(
      (r) => r.status === 'published' && new Date(r.review_due_at) > now,
    );
    const publishedTimers = store.data.timerPresets.filter(
      (t) => t.status === 'published' && new Date(t.review_due_at) > now,
    );

    const conversationHistory = session.turns
      .filter((t) => t.role === 'user' || t.role === 'assistant')
      .slice(-6)
      .map((t) => ({
        role: t.role as 'user' | 'assistant',
        content: decryptText(t.encrypted_content),
      }));

    const output = await assistant.generateAssistantReply({
      userMessage: redactPII(userText),
      latestCheckin,
      conversationHistory,
      allowedContentIds: publishedResources.map((r) => r.content_id),
      allowedTimerIds: publishedTimers.map((t) => t.preset_id),
      availableResources: publishedResources.map((r) => ({
        content_id: r.content_id,
        title: r.title,
        category: r.category,
      })),
      availableTimers: publishedTimers.map((t) => ({
        preset_id: t.preset_id,
        title: t.title,
        mode: t.mode,
      })),
    });

    const userTurn = {
      turn_id: crypto.randomUUID(),
      role: 'user' as const,
      encrypted_content: encryptText(userText),
      created_at: new Date().toISOString(),
      action_chips: [],
      safety_escalated: false,
    };

    const assistantTurn = {
      turn_id: crypto.randomUUID(),
      role: (safety.halt_timers_and_chat ? 'system_safety' : 'assistant') as 'system_safety' | 'assistant',
      encrypted_content: encryptText(output.reply),
      created_at: new Date().toISOString(),
      action_chips: output.actionChips,
      safety_escalated: safety.escalate_help_now,
    };

    session.turns.push(userTurn, assistantTurn);
    store.save();

    res.json({
      session_id: session.session_id,
      mode: output.mode,
      halt_timers_and_chat: safety.halt_timers_and_chat,
      safety_escalated: safety.escalate_help_now,
      turn: {
        turn_id: assistantTurn.turn_id,
        role: assistantTurn.role,
        content: output.reply,
        created_at: assistantTurn.created_at,
        action_chips: assistantTurn.action_chips,
        safety_escalated: assistantTurn.safety_escalated,
      },
      disclaimer: NON_CLINICAL_DISCLAIMER,
    });
  });

  app.delete('/api/v1/chat/sessions/:id', requireAuth, (req, res) => {
    const areq = req as AuthedRequest;
    const before = store.data.chatSessions.length;
    store.data.chatSessions = store.data.chatSessions.filter(
      (s) => !(s.session_id === req.params.id && s.user_id === areq.auth!.userId),
    );
    if (store.data.chatSessions.length !== before) store.save();
    res.json({ status: 'deleted' });
  });

  // -------------------------------------------------------------------------
  // Public Resources & Verified India Helplines (FR-08, FR-09)
  // -------------------------------------------------------------------------

  app.get('/api/v1/resources', (req, res) => {
    const now = new Date();
    const category = typeof req.query.category === 'string' ? req.query.category : undefined;
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const type = typeof req.query.type === 'string' ? req.query.type : undefined;

    const items = store.data.resources.filter((r) => {
      if (r.status !== 'published' || new Date(r.review_due_at) <= now) return false;
      if (category && category !== 'all' && r.category !== category) return false;
      if (type && type !== 'all' && r.type !== type) return false;
      if (q) {
        const hay = `${r.title} ${r.summary} ${r.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    res.setHeader('Cache-Control', 'public, max-age=300');
    res.json({ items });
  });

  const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
  function withHelplineSlaStatus(helplines: HelplineRecord[]): HelplineRecord[] {
    const now = Date.now();
    return helplines.map((h) => ({
      ...h,
      is_stale: now - new Date(h.verified_at).getTime() > THIRTY_DAYS_MS,
    }));
  }

  function buildCmsOverviewPayload() {
    const helplines = withHelplineSlaStatus(store.data.helplines);
    const resources = store.data.resources;
    const timer_presets = store.data.timerPresets;
    const audit_logs = store.data.auditLogs.slice(-50).reverse();
    return {
      resources,
      timer_presets,
      helplines,
      audit_logs,
      safety_events_count: store.data.safetyEvents.length,
      governance_summary: {
        total_resources: resources.length,
        published_resources: resources.filter((r) => r.status === 'published').length,
        in_review_resources: resources.filter((r) => r.status === 'in_review').length,
        draft_or_expired_resources: resources.filter(
          (r) => r.status === 'draft' || r.status === 'expired',
        ).length,
        total_timers: timer_presets.length,
        published_timers: timer_presets.filter((t) => t.status === 'published').length,
        stale_helplines_count: helplines.filter((h) => h.is_stale).length,
        verification_sla_days: 30,
        policy_version: 'v1.2-2026-12-14',
        last_updated_at: audit_logs[0]?.created_at ?? new Date().toISOString(),
      },
    };
  }

  app.get('/api/v1/helplines', (_req, res) => {
    const helplines = withHelplineSlaStatus(store.data.helplines);
    res.json({ country: 'IN', helplines });
  });

  // -------------------------------------------------------------------------
  // Private Journal (FR-06 — Encrypted at rest, per-entry AI opt-in)
  // -------------------------------------------------------------------------

  app.get('/api/v1/journal', requireAuth, (req, res) => {
    const areq = req as AuthedRequest;
    res.setHeader('Cache-Control', 'no-store');
    const items: JournalEntry[] = store.data.journal
      .filter((j) => j.user_id === areq.auth!.userId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((j) => ({
        entry_id: j.entry_id,
        user_id: j.user_id,
        title: j.title,
        body: decryptText(j.encrypted_body),
        created_at: j.created_at,
        updated_at: j.updated_at,
        ai_opt_in_at: j.ai_opt_in_at,
        ai_reflection: j.encrypted_reflection ? decryptText(j.encrypted_reflection) : null,
      }));
    res.json({ items });
  });

  app.post('/api/v1/journal', requireAuth, (req, res) => {
    const areq = req as AuthedRequest;
    const schema = z.object({
      title: z.string().min(1).max(120).default('Private Reflection'),
      body: z.string().min(1).max(5000),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      sendError(res, 400, 'VALIDATION_ERROR', 'Journal entry must be 1 to 5000 characters.', areq.requestId);
      return;
    }
    const nowIso = new Date().toISOString();
    const entry_id = crypto.randomUUID();
    store.data.journal.push({
      entry_id,
      user_id: areq.auth!.userId,
      title: parsed.data.title,
      created_at: nowIso,
      updated_at: nowIso,
      ai_opt_in_at: null,
      encrypted_body: encryptText(parsed.data.body),
      encrypted_reflection: null,
    });
    store.save();
    res.json({
      entry_id,
      user_id: areq.auth!.userId,
      title: parsed.data.title,
      body: parsed.data.body,
      created_at: nowIso,
      updated_at: nowIso,
      ai_opt_in_at: null,
      ai_reflection: null,
    });
  });

  app.post('/api/v1/journal/:id/reflect', requireAuth, async (req, res) => {
    const areq = req as AuthedRequest;
    const entry = store.data.journal.find(
      (j) => j.entry_id === req.params.id && j.user_id === areq.auth!.userId,
    );
    if (!entry) {
      sendError(res, 404, 'NOT_FOUND', 'Journal entry not found.', areq.requestId);
      return;
    }
    const body = decryptText(entry.encrypted_body);
    const safety = evaluateUserSafety(body);
    if (safety.halt_timers_and_chat) {
      res.json({
        entry_id: entry.entry_id,
        safety_escalated: true,
        reflection: safety.canned_response,
      });
      return;
    }
    const reply = await assistant.generateAssistantReply({
      userMessage: `Reflect gently and non-clinically on this private note: ${redactPII(body)}`,
      allowedContentIds: [],
      allowedTimerIds: [],
    });
    entry.ai_opt_in_at = new Date().toISOString();
    entry.encrypted_reflection = encryptText(reply.reply);
    store.save();
    res.json({
      entry_id: entry.entry_id,
      safety_escalated: false,
      ai_opt_in_at: entry.ai_opt_in_at,
      reflection: reply.reply,
    });
  });

  app.delete('/api/v1/journal/:id', requireAuth, (req, res) => {
    const areq = req as AuthedRequest;
    const idx = store.data.journal.findIndex(
      (j) => j.entry_id === req.params.id && j.user_id === areq.auth!.userId,
    );
    if (idx === -1) {
      sendError(res, 404, 'NOT_FOUND', 'Journal entry not found.', areq.requestId);
      return;
    }
    store.data.journal.splice(idx, 1);
    store.save();
    res.json({ status: 'deleted', entry_id: req.params.id });
  });

  // -------------------------------------------------------------------------
  // Feedback, Export & Full Account Erasure (FR-12, FR-14)
  // -------------------------------------------------------------------------

  app.post('/api/v1/feedback', requireAuth, (req, res) => {
    const areq = req as AuthedRequest;
    const schema = z.object({
      content_id: z.string().min(1),
      rating: z.number().int().min(1).max(5).optional(),
      issue_flag: z.string().max(120).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      sendError(res, 400, 'VALIDATION_ERROR', 'Invalid feedback payload.', areq.requestId);
      return;
    }
    store.data.feedback.push({
      feedback_id: crypto.randomUUID(),
      user_id: areq.auth!.userId,
      content_id: parsed.data.content_id,
      rating: parsed.data.rating,
      issue_flag: parsed.data.issue_flag,
      created_at: new Date().toISOString(),
    });
    store.save();
    res.json({ status: 'recorded' });
  });

  app.post('/api/v1/me/export', requireAuth, (req, res) => {
    const areq = req as AuthedRequest;
    const userId = areq.auth!.userId;
    const user = store.data.users[userId];
    const exportPayload = {
      exported_at: new Date().toISOString(),
      notice: 'MindWell DPDP 2023 Personal Data Export (JSON)',
      profile: user,
      consents: store.data.consents.filter((c) => c.user_id === userId),
      checkins: store.data.checkins
        .filter((c) => c.user_id === userId)
        .map((c) => ({
          ...c,
          encrypted_note: undefined,
          optional_note: c.encrypted_note ? decryptText(c.encrypted_note) : null,
        })),
      journal_entries: store.data.journal
        .filter((j) => j.user_id === userId)
        .map((j) => ({
          entry_id: j.entry_id,
          title: j.title,
          body: decryptText(j.encrypted_body),
          created_at: j.created_at,
          updated_at: j.updated_at,
        })),
      timer_completions: store.data.timerLogs.filter((t) => t.user_id === userId),
    };
    res.setHeader('Cache-Control', 'no-store');
    res.json(exportPayload);
  });

  app.delete('/api/v1/me', requireAuth, (req, res) => {
    const areq = req as AuthedRequest;
    const confirmed =
      req.body?.confirm === true || req.body?.confirm_phrase === 'DELETE MY ACCOUNT';
    if (!confirmed) {
      sendError(
        res,
        400,
        'REAUTH_REQUIRED',
        'Please confirm deletion of your current session data.',
        areq.requestId,
      );
      return;
    }

    const userId = areq.auth!.userId;
    const now = new Date();
    const backupExpiry = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    // Purge all live user records immediately
    delete store.data.users[userId];
    for (const [email, uid] of Object.entries(store.data.emailToUserId)) {
      if (uid === userId) delete store.data.emailToUserId[email];
    }
    store.data.consents = store.data.consents.filter((c) => c.user_id !== userId);
    store.data.checkins = store.data.checkins.filter((c) => c.user_id !== userId);
    store.data.journal = store.data.journal.filter((j) => j.user_id !== userId);
    store.data.chatSessions = store.data.chatSessions.filter((s) => s.user_id !== userId);
    store.data.timerLogs = store.data.timerLogs.filter((t) => t.user_id !== userId);

    const receipt = {
      job_id: crypto.randomUUID(),
      anonymised_user_hash: crypto.createHash('sha256').update(userId).digest('hex').slice(0, 16),
      requested_at: now.toISOString(),
      live_purged_at: now.toISOString(),
      backup_expiry_at: backupExpiry.toISOString(),
      status: 'live_purged' as const,
    };
    store.data.deletionReceipts.push(receipt);
    store.save();

    res.json({ status: 'erased', receipt });
  });

  // -------------------------------------------------------------------------
  // Admin CMS & Clinical Governance (FR-14)
  // -------------------------------------------------------------------------

  // Public read-only Clinical CMS transparency overview (zero user PII)
  app.get('/api/v1/cms/overview', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(buildCmsOverviewPayload());
  });

  app.get('/api/v1/admin/overview', requireAuth, requireAdminOrReviewer, (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(buildCmsOverviewPayload());
  });

  app.post('/api/v1/admin/timers/:id/review', requireAuth, requireAdminOrReviewer, (req, res) => {
    const areq = req as AuthedRequest;
    const preset = store.data.timerPresets.find((t) => t.preset_id === req.params.id);
    if (!preset) {
      sendError(res, 404, 'NOT_FOUND', 'Timer preset not found.', areq.requestId);
      return;
    }
    const statusSchema = z.enum(['draft', 'in_review', 'published', 'expired']);
    const nextStatus = statusSchema.safeParse(req.body?.status);
    if (!nextStatus.success) {
      sendError(res, 400, 'VALIDATION_ERROR', 'Invalid status.', areq.requestId);
      return;
    }
    const nowIso = new Date().toISOString();
    preset.status = nextStatus.data;
    preset.reviewed_at = nowIso.slice(0, 10);
    preset.reviewer_id = areq.auth!.userId;
    store.data.auditLogs.push({
      audit_id: `aud_${crypto.randomUUID().slice(0, 8)}`,
      actor_id: areq.auth!.userId,
      action: `TIMER_STATUS_${nextStatus.data.toUpperCase()}`,
      target_id: preset.preset_id,
      details: `Clinical reviewer updated timer preset status to ${nextStatus.data}.`,
      created_at: nowIso,
    });
    store.save();
    res.json(preset);
  });

  app.post('/api/v1/admin/resources/:id/review', requireAuth, requireAdminOrReviewer, (req, res) => {
    const areq = req as AuthedRequest;
    const item = store.data.resources.find((r) => r.content_id === req.params.id);
    if (!item) {
      sendError(res, 404, 'NOT_FOUND', 'Resource not found.', areq.requestId);
      return;
    }
    const statusSchema = z.enum(['draft', 'in_review', 'published', 'expired']);
    const nextStatus = statusSchema.safeParse(req.body?.status);
    if (!nextStatus.success) {
      sendError(res, 400, 'VALIDATION_ERROR', 'Invalid status.', areq.requestId);
      return;
    }
    const nowIso = new Date().toISOString();
    item.status = nextStatus.data;
    item.reviewed_at = nowIso.slice(0, 10);
    item.reviewer_id = areq.auth!.userId;
    store.data.auditLogs.push({
      audit_id: `aud_${crypto.randomUUID().slice(0, 8)}`,
      actor_id: areq.auth!.userId,
      action: `RESOURCE_STATUS_${nextStatus.data.toUpperCase()}`,
      target_id: item.content_id,
      details: `Clinical reviewer updated status to ${nextStatus.data}.`,
      created_at: nowIso,
    });
    store.save();
    res.json(item);
  });

  app.post('/api/v1/admin/helplines/:id/verify', requireAuth, requireAdminOrReviewer, (req, res) => {
    const areq = req as AuthedRequest;
    const helpline = store.data.helplines.find((h) => h.helpline_id === req.params.id);
    if (!helpline) {
      sendError(res, 404, 'NOT_FOUND', 'Helpline not found.', areq.requestId);
      return;
    }
    const nowIso = new Date().toISOString();
    helpline.verified_at = nowIso;
    helpline.is_stale = false;
    store.data.auditLogs.push({
      audit_id: `aud_${crypto.randomUUID().slice(0, 8)}`,
      actor_id: areq.auth!.userId,
      action: 'HELPLINE_VERIFIED',
      target_id: helpline.helpline_id,
      details: `Verified official helpline numbers (${helpline.numbers.join(', ')}) against source portal.`,
      created_at: nowIso,
    });
    store.save();
    res.json(helpline);
  });

  return app;
}
