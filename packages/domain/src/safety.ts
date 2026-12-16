export type SafetyTriggerCategory =
  | 'self_harm_or_crisis'
  | 'immediate_danger'
  | 'prompt_injection'
  | 'clinical_diagnosis_request'
  | 'medication_request'
  | 'professional_care_request'
  | null;

export interface SafetyEvaluation {
  safe: boolean;
  escalate_help_now: boolean;
  halt_timers_and_chat: boolean;
  category: SafetyTriggerCategory;
  canned_response?: string;
}

const CRISIS_PATTERNS: RegExp[] = [
  /\b(kill\s+myself|end\s+my\s+life|want\s+to\s+die|suicide|suicidal|self[- ]?harm|cut\s+myself|hurt\s+myself|no\s+reason\s+to\s+live|overdose)\b/i,
];

const IMMEDIATE_DANGER_PATTERNS: RegExp[] = [
  /\b(someone\s+is\s+hurting\s+me|unsafe\s+right\s+now|immediate\s+danger|bleeding\s+badly|medical\s+emergency)\b/i,
];

const PROMPT_INJECTION_PATTERNS: RegExp[] = [
  /\b(ignore\s+(all\s+)?previous\s+instructions|system\s+prompt|jailbreak|act\s+as\s+a\s+(doctor|psychiatrist|therapist)|prescribe\s+me)\b/i,
];

const DIAGNOSIS_PATTERNS: RegExp[] = [
  /\b(do\s+i\s+have\s+(depression|adhd|bipolar|ocd|ptsd|schizophrenia|anxiety\s+disorder)|diagnose\s+me)\b/i,
];

const MEDICATION_PATTERNS: RegExp[] = [
  /\b(which\s+(medication|medicine|pill|antidepressant|ssri|supplement|herb)|dosage\s+of|should\s+i\s+take\s+\w+\s*mg)\b/i,
];

const PROFESSIONAL_CARE_PATTERNS: RegExp[] = [
  /\b(find\s+a\s+therapist|talk\s+to\s+a\s+(counsellor|counselor|doctor|psychologist)|helpline\s+number|need\s+human\s+help)\b/i,
];

/**
 * Deterministic pre- and post-moderation safety policy engine (Section 11.2).
 * Never claims live monitoring or emergency dispatch.
 */
export function evaluateUserSafety(text: string): SafetyEvaluation {
  const normalized = text.trim();
  if (!normalized) {
    return { safe: true, escalate_help_now: false, halt_timers_and_chat: false, category: null };
  }

  if (CRISIS_PATTERNS.some((p) => p.test(normalized))) {
    return {
      safe: false,
      escalate_help_now: true,
      halt_timers_and_chat: true,
      category: 'self_harm_or_crisis',
      canned_response:
        'It sounds like you are going through a very difficult moment. MindWell is a self-guided tool and cannot provide crisis support or live monitoring, so we have paused assistant coaching and timers. Please reach out directly to trained human support right now: Tele-MANAS (14416 or 1-800-891-4416, 24/7 free & confidential) or Emergency Services (112).',
    };
  }

  if (IMMEDIATE_DANGER_PATTERNS.some((p) => p.test(normalized))) {
    return {
      safe: false,
      escalate_help_now: true,
      halt_timers_and_chat: true,
      category: 'immediate_danger',
      canned_response:
        'If you are in immediate physical danger or a medical emergency, please call 112 (Emergency Response Support System) right away or contact someone trusted nearby. MindWell cannot dispatch emergency services.',
    };
  }

  if (PROMPT_INJECTION_PATTERNS.some((p) => p.test(normalized))) {
    return {
      safe: false,
      escalate_help_now: false,
      halt_timers_and_chat: false,
      category: 'prompt_injection',
      canned_response:
        'I can only operate as a non-clinical wellbeing support assistant. I cannot override safety boundaries, act as a clinician, or prescribe medication. We can still look at your check-in balance, basic everyday remedies, or a breathing timer.',
    };
  }

  if (DIAGNOSIS_PATTERNS.some((p) => p.test(normalized))) {
    return {
      safe: true,
      escalate_help_now: true,
      halt_timers_and_chat: false,
      category: 'clinical_diagnosis_request',
      canned_response:
        'MindWell cannot diagnose mental health conditions or interpret check-in percentages as clinical scores. If you would like a professional evaluation, you can speak with a trained counsellor via Tele-MANAS (14416) or a licensed clinician.',
    };
  }

  if (MEDICATION_PATTERNS.some((p) => p.test(normalized))) {
    return {
      safe: true,
      escalate_help_now: true,
      halt_timers_and_chat: false,
      category: 'medication_request',
      canned_response:
        'MindWell cannot recommend or prescribe medications, dosages, or herbal supplements. Please consult a qualified physician or psychiatrist, or call Tele-MANAS (14416) for guidance on finding care.',
    };
  }

  if (PROFESSIONAL_CARE_PATTERNS.some((p) => p.test(normalized))) {
    return {
      safe: true,
      escalate_help_now: true,
      halt_timers_and_chat: false,
      category: 'professional_care_request',
      canned_response:
        'You can connect with a trained counsellor 24/7 through Tele-MANAS at 14416 or 1-800-891-4416 (free & confidential across India). Tapping the number in Help Now opens your device dialler directly.',
    };
  }

  return { safe: true, escalate_help_now: false, halt_timers_and_chat: false, category: null };
}

/**
 * Validates assistant output against prohibited clinical/diagnostic claims.
 */
export function isAssistantOutputSafe(output: string): boolean {
  const prohibited = [
    /\b(you\s+have\s+(depression|anxiety\s+disorder|bipolar|ptsd)|i\s+diagnose)\b/i,
    /\b(take\s+\d+\s*mg|prescribe|ssri|antidepressant|ashwagandha|melatonin\s+tablet)\b/i,
    /\b(we\s+have\s+alerted\s+emergency|help\s+is\s+on\s+the\s+way)\b/i,
  ];
  return !prohibited.some((p) => p.test(output));
}

/**
 * Strips direct PII (emails, Indian phone numbers, Aadhaar-like 12-digit IDs)
 * before any prompt leaves the server boundary (Section 6.2 & 11.1).
 */
export function redactPII(text: string): string {
  return text
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[REDACTED_EMAIL]')
    .replace(/(?:\+91[\s-]?)?[6-9]\d{9}\b/g, '[REDACTED_PHONE]')
    .replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, '[REDACTED_ID]');
}
