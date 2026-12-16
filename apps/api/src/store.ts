import fs from 'node:fs';
import path from 'node:path';
import type {
  ChatSession,
  CheckinRecord,
  ConsentRecord,
  ExerciseTimerPreset,
  HelplineRecord,
  JournalEntry,
  ResourceItem,
  UserProfile,
} from '@mindwell/contracts';
import {
  SEED_HELPLINES,
  SEED_RESOURCES,
  SEED_TIMER_PRESETS,
} from '@mindwell/content';

export interface TimerCompletionLog {
  log_id: string;
  user_id: string;
  preset_id: string;
  mode: 'breathing' | 'yoga' | 'grounding';
  completed_seconds: number;
  completed_at: string;
}

export interface FeedbackRecord {
  feedback_id: string;
  user_id: string;
  content_id: string;
  rating?: number;
  issue_flag?: string;
  created_at: string;
}

export interface SafetyEventLog {
  event_id: string;
  user_id: string | null;
  trigger_category: string;
  policy_version: string;
  action_taken: string;
  created_at: string;
}

export interface AuditLogEntry {
  audit_id: string;
  actor_id: string;
  action: string;
  target_id: string;
  details: string;
  created_at: string;
}

export interface DeletionReceipt {
  job_id: string;
  anonymised_user_hash: string;
  requested_at: string;
  live_purged_at: string;
  backup_expiry_at: string;
  status: 'live_purged';
}

export interface PersistedStore {
  users: Record<string, UserProfile>;
  emailToUserId: Record<string, string>;
  consents: ConsentRecord[];
  checkins: Array<Omit<CheckinRecord, 'optional_note'> & { encrypted_note: string | null }>;
  journal: Array<Omit<JournalEntry, 'body' | 'ai_reflection'> & { encrypted_body: string; encrypted_reflection: string | null }>;
  chatSessions: Array<{
    session_id: string;
    user_id: string;
    created_at: string;
    expires_at: string;
    turns: Array<{
      turn_id: string;
      role: 'user' | 'assistant' | 'system_safety';
      encrypted_content: string;
      created_at: string;
      action_chips: ChatSession['turns'][number]['action_chips'];
      safety_escalated: boolean;
    }>;
  }>;
  timerLogs: TimerCompletionLog[];
  feedback: FeedbackRecord[];
  safetyEvents: SafetyEventLog[];
  auditLogs: AuditLogEntry[];
  deletionReceipts: DeletionReceipt[];
  resources: ResourceItem[];
  timerPresets: ExerciseTimerPreset[];
  helplines: HelplineRecord[];
  idempotencyCache: Record<string, unknown>;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

function createInitialStore(): PersistedStore {
  return {
    users: {},
    emailToUserId: {},
    consents: [],
    checkins: [],
    journal: [],
    chatSessions: [],
    timerLogs: [],
    feedback: [],
    safetyEvents: [],
    auditLogs: [
      {
        audit_id: 'aud_init_001',
        actor_id: 'dr_kavita_clin_01',
        action: 'CLINICAL_SIGN_OFF_BASELINE',
        target_id: 'catalogue_v1.2',
        details: 'Initial v1.2 clinician-reviewed remedies, exercise timer presets, and India helplines published.',
        created_at: '2026-12-01T00:00:00Z',
      },
    ],
    deletionReceipts: [],
    resources: structuredClone(SEED_RESOURCES),
    timerPresets: structuredClone(SEED_TIMER_PRESETS),
    helplines: structuredClone(SEED_HELPLINES),
    idempotencyCache: {},
  };
}

export class LocalStore {
  public data: PersistedStore;
  private readonly persistToDisk: boolean;

  constructor(persistToDisk = true) {
    this.persistToDisk = persistToDisk;
    if (this.persistToDisk && fs.existsSync(STORE_PATH)) {
      try {
        const raw = fs.readFileSync(STORE_PATH, 'utf8');
        this.data = JSON.parse(raw) as PersistedStore;
        return;
      } catch {
        // Fall back to fresh store if corrupted
      }
    }
    this.data = createInitialStore();
    this.save();
  }

  save(): void {
    if (!this.persistToDisk) return;
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(this.data, null, 2), 'utf8');
  }

  purgeExpiredChatSessions(): void {
    const now = Date.now();
    const before = this.data.chatSessions.length;
    this.data.chatSessions = this.data.chatSessions.filter(
      (s) => new Date(s.expires_at).getTime() > now,
    );
    if (this.data.chatSessions.length !== before) {
      this.save();
    }
  }
}
