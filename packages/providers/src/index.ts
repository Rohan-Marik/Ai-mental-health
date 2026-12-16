import { GoogleGenAI } from '@google/genai';
import {
  AI_DISCLOSURE_BANNER,
  type ActionChip,
  type CheckinRecord,
  type ExerciseTimerPreset,
  type HelplineRecord,
  type ResourceItem,
} from '@mindwell/contracts';
import {
  buildDeterministicSummary,
  evaluateUserSafety,
  isAssistantOutputSafe,
  redactPII,
} from '@mindwell/domain';

export interface ModerationResult {
  flagged: boolean;
  reason?: string;
}

export interface ModerationProvider {
  moderate(text: string): Promise<ModerationResult>;
}

export interface TextGenerationInput {
  userMessage: string;
  latestCheckin?: CheckinRecord | null;
  conversationHistory?: Array<{ role: 'user' | 'assistant'; content: string }>;
  allowedContentIds: string[];
  allowedTimerIds: string[];
  availableResources?: Array<{ content_id: string; title: string; category: string }>;
  availableTimers?: Array<{
    preset_id: string;
    title: string;
    mode: 'breathing' | 'yoga' | 'grounding';
  }>;
}

export interface TextGenerationOutput {
  reply: string;
  actionChips: ActionChip[];
  mode: 'rules' | 'ai';
}

export interface TextGenerationProvider {
  generateAssistantReply(input: TextGenerationInput): Promise<TextGenerationOutput>;
}

export interface NotificationProvider {
  sendDiscreetReminder(userId: string, message: string): Promise<{ delivered: boolean }>;
}

export interface ContentRepository {
  listResources(): Promise<ResourceItem[]>;
  listTimerPresets(): Promise<ExerciseTimerPreset[]>;
  listHelplines(): Promise<HelplineRecord[]>;
}

/**
 * Deterministic ModerationProvider with optional OpenAI Moderation API call.
 * Fails closed on provider error or timeout (Section 3.2 & 10.1).
 */
export class SafeModerationProvider implements ModerationProvider {
  constructor(private readonly apiKey?: string) {}

  async moderate(text: string): Promise<ModerationResult> {
    const localSafety = evaluateUserSafety(text);
    if (!localSafety.safe) {
      return { flagged: true, reason: localSafety.category ?? 'policy_trigger' };
    }

    if (!this.apiKey) {
      return { flagged: false };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetch('https://api.openai.com/v1/moderations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: 'omni-moderation-latest',
          input: redactPII(text),
        }),
        signal: controller.signal,
      });
      if (!res.ok) {
        throw new Error(`Moderation HTTP ${res.status}`);
      }
      const data = (await res.json()) as { results?: Array<{ flagged?: boolean }> };
      const flagged = Boolean(data.results?.[0]?.flagged);
      return { flagged, reason: flagged ? 'external_moderation' : undefined };
    } finally {
      clearTimeout(timer);
    }
  }
}

export interface GuidedAssistantOptions {
  openAiApiKey?: string;
  geminiApiKey?: string;
  geminiModel?: string;
}

interface DeterministicTopicRule {
  pattern: RegExp;
  reply: (ctx: {
    message: string;
    latestCheckin?: CheckinRecord | null;
  }) => string;
}

const MENTAL_HEALTH_TOPIC_RULES: DeterministicTopicRule[] = [
  {
    pattern: /\b(percent|percentage|score|balance|check-?in|breakdown)\b/i,
    reply: ({ latestCheckin }) =>
      latestCheckin
        ? `${buildDeterministicSummary(latestCheckin)} Remember, this percentage is a simple mirror of your self-reported ratings—not a medical or diagnostic score. Would you like to explore a coping exercise or one of the basic remedies below?`
        : 'Your Wellbeing Balance Percentage maps each optional 1–5 rating to a 0–100% comfort scale (with stress inverted so higher means calmer). Complete a quick 60-second check-in anytime to see your breakdown.',
  },
  {
    pattern: /\b(panic(\s+attack)?|can'?t\s+breathe|racing\s+heart|chest\s+tight|hyperventilat\w*)\b/i,
    reply: () =>
      'During a panic surge or racing heart, your body’s alarm system is firing even when you are physically safe. Try lengthening your exhale (inhale 4 seconds, exhale 6–8 seconds) or naming 5 things you can see around you to anchor back into the room. Would you like to start the 5-4-3-2-1 Grounding or 4-7-8 Calm Breath timer right now?',
  },
  {
    pattern: /\b(anxi(ety|ous)|worry|worrying|nervous|overthink\w*|ruminat\w*|intrusive\s+thoughts)\b/i,
    reply: () =>
      'Anxiety and overthinking often happen when the mind tries to solve every possible future problem at once. A practical reset is to separate what is in your control today from what is not, write down the single next small step, and pair it with 3 minutes of paced breathing. What is the main thought looping for you right now?',
  },
  {
    pattern: /\b(depress(ion|ed)?|sad(ness)?|low\s+mood|empty|numb|hopeless|unmotivated|cry(ing)?)\b/i,
    reply: () =>
      'When mood feels heavy or flat, even small tasks can feel like climbing a hill—that is a common human response to prolonged stress or emotional strain, not a personal failing. Gentle, low-friction steps help most: 5 minutes of daylight, a glass of water, and one tiny achievable action rather than forcing full productivity. If low mood lasts two weeks or more, speaking with a qualified clinician or Tele-MANAS (14416) can offer real support.',
  },
  {
    pattern: /\b(burnout|burned\s+out|exhausted|overwhelm(ed|ing)?|workload|exam|study|deadline|pressure)\b/i,
    reply: () =>
      'Burnout and study or work overload happen when demands stay high without enough real recovery. Stepping away from screens for 5 minutes, dropping your shoulders, and shrinking your list to one priority for the next hour can ease the pressure. Would a 3-minute Box Breathing timer or a 20-20-20 eye & neck break help right now?',
  },
  {
    pattern: /\b(sleep|insomnia|nightmare|can'?t\s+sleep|restless|tired|fatigue|awake\s+at\s+night)\b/i,
    reply: () =>
      'Consistent sleep is closely tied to emotional regulation. Dimming bright screens 30–45 minutes before bed, keeping a steady wake time, and using a slow exhale pattern like 4-7-8 breathing can cue your nervous system to wind down. If you are feeling daytime fatigue, morning daylight and cool water also help reset your rhythm.',
  },
  {
    pattern: /\b(lonely|loneliness|isolated|alone|no\s+one\s+understands|relationship|family\s+stress|conflict|argument)\b/i,
    reply: () =>
      'Feeling disconnected or carrying relationship tension can be deeply draining. Even a brief low-pressure connection—sending a short message to someone you trust, sitting in a shared space, or journaling what you wish you could say—can soften that isolation. What kind of support feels safest for you right now?',
  },
  {
    pattern: /\b(angry|anger|frustrat(ed|ion)|irritab(le|ility)|mad|resentment)\b/i,
    reply: () =>
      'Anger and irritability are often signals that a boundary has been crossed or your nervous system is overloaded. Before reacting, give your body 90 seconds to cool down—splashing cool water, unclenching your jaw, or taking a brisk 2-minute walk helps the adrenaline settle so you can respond clearly.',
  },
  {
    pattern: /\b(focus|concentrat\w*|procrastinat\w*|brain\s+fog|distract\w*|adhd|scattered)\b/i,
    reply: () =>
      'Difficulty focusing often comes from mental fatigue or anxiety rather than laziness. Try a 10-minute "micro-sprint" on just one small piece of a task with notifications muted, preceded by a 1-minute Mindful Pause to clear mental clutter. What is the one task you are trying to start?',
  },
  {
    pattern: /\b(self[- ]?esteem|confidence|imposter|worthless|guilt|shame|not\s+good\s+enough)\b/i,
    reply: () =>
      'Harsh self-criticism and imposter feelings are very common, especially under high expectations. A helpful habit is to ask: "How would I speak to a close friend feeling this exact way?" Treating mistakes as data rather than a verdict on your worth builds steadier resilience over time.',
  },
  {
    pattern: /\b(grief|grieving|loss|heartbreak|breakup|miss(ing)?\s+someone)\b/i,
    reply: () =>
      'Grief and heartbreak rarely follow a straight line—waves of sadness, numbness, or even relief can come and go. Give yourself permission to take things one hour at a time, lean on trusted people, and keep basic anchors like hydration and rest steady.',
  },
  {
    pattern: /\b(mindfulness|meditat\w*|grounding|breathing|cbt|journal(ing)?|coping|self[- ]?care|mental\s+health|wellbeing|therapy|counselling|counseling)\b/i,
    reply: () =>
      'Mental wellbeing grows from small, repeatable habits: paced breathing (to calm the body), cognitive reframing (checking whether a thought is a fact or an assumption), journaling (to externalize worry), and healthy boundaries around sleep and screens. Would you like to try a guided breathing or grounding timer, or explore a specific topic?',
  },
  {
    pattern: /\b(friend|loved\s+one|someone\s+else|partner|sibling|parent)\b.*\b(struggl|depress|anxi|help|support)\b/i,
    reply: () =>
      'Supporting someone you care about starts with listening without rushing to fix things—phrases like "I’m here with you, and you don’t have to carry this alone" go a long way. Encourage them to connect with a trusted professional or Tele-MANAS (14416), and remember to protect your own energy too.',
  },
  {
    pattern: /^(hi|hello|hey|namaste|good\s+(morning|afternoon|evening)|how\s+are\s+you|who\s+are\s+you|thanks|thank\s+you)\b/i,
    reply: ({ latestCheckin }) => {
      const prefix =
        latestCheckin?.percentage_result.overall_wellbeing_pct !== null &&
        latestCheckin?.percentage_result.overall_wellbeing_pct !== undefined
          ? `I see your latest check-in balance is ${latestCheckin.percentage_result.overall_wellbeing_pct}%. `
          : '';
      return `${prefix}Hello! I’m MindWell’s Guided Wellbeing Assistant. You can ask me any question about mental health, stress, anxiety, sleep, mood, burnout, or coping strategies—or we can start a breathing or grounding timer together. What’s on your mind today?`;
    },
  },
];

/**
 * Guided Wellbeing Assistant provider with Gemini API primary support,
 * optional OpenAI fallback, circuit breaker (trips after 3 errors),
 * and comprehensive deterministic mental-health fallback (Section 10.1).
 */
export class GuidedAssistantProvider implements TextGenerationProvider {
  private consecutiveErrors = 0;
  private readonly openAiApiKey?: string;
  private readonly geminiApiKey?: string;
  private readonly geminiModel: string;

  constructor(options?: string | GuidedAssistantOptions) {
    if (typeof options === 'string') {
      this.openAiApiKey = options;
      this.geminiModel = 'gemini-4-hydrogen';
    } else {
      this.openAiApiKey = options?.openAiApiKey;
      this.geminiApiKey = options?.geminiApiKey;
      this.geminiModel = options?.geminiModel ?? 'gemini-4-hydrogen';
    }
  }

  async generateAssistantReply(input: TextGenerationInput): Promise<TextGenerationOutput> {
    const cleanText = redactPII(input.userMessage);
    const safety = evaluateUserSafety(cleanText);

    if (safety.canned_response) {
      const chips: ActionChip[] = safety.escalate_help_now
        ? [{ id: 'chip_help_now', label: 'Open Help Now (14416 / 112)', kind: 'help_now' }]
        : [];
      return {
        reply: safety.canned_response,
        actionChips: chips,
        mode: 'rules',
      };
    }

    const systemInstruction = this.buildSystemInstruction(input);
    const historyTurns = (input.conversationHistory ?? [])
      .slice(-6)
      .map((t) => ({ role: t.role, content: redactPII(t.content) }));

    // 1. Try Gemini API (@google/genai Interactions API) if configured and circuit breaker is closed
    if (this.geminiApiKey && this.consecutiveErrors < 3) {
      const geminiReply = await this.tryGemini(systemInstruction, historyTurns, cleanText);
      if (geminiReply && isAssistantOutputSafe(geminiReply)) {
        this.consecutiveErrors = 0;
        return {
          reply: geminiReply,
          actionChips: this.buildContextualChips(cleanText, input),
          mode: 'ai',
        };
      }
    }

    // 2. Try OpenAI Responses API if configured and circuit breaker is closed
    if (this.openAiApiKey && this.consecutiveErrors < 3) {
      const openAiReply = await this.tryOpenAI(systemInstruction, historyTurns, cleanText);
      if (openAiReply && isAssistantOutputSafe(openAiReply)) {
        this.consecutiveErrors = 0;
        return {
          reply: openAiReply,
          actionChips: this.buildContextualChips(cleanText, input),
          mode: 'ai',
        };
      }
    }

    // 3. Deterministic mental-health knowledge fallback (always available offline/without key)
    return {
      reply: this.buildDeterministicReply(cleanText, input.latestCheckin),
      actionChips: this.buildContextualChips(cleanText, input),
      mode: 'rules',
    };
  }

  private buildSystemInstruction(input: TextGenerationInput): string {
    const checkinContext = input.latestCheckin
      ? `Latest self-reported check-in: overall=${input.latestCheckin.percentage_result.overall_wellbeing_pct ?? 'skipped'}%, tier=${input.latestCheckin.percentage_result.tier_label ?? 'none'}, dimensions=${JSON.stringify(input.latestCheckin.percentage_result.dimensions)}, tags=${JSON.stringify(input.latestCheckin.tags)}.`
      : 'No recent check-in submitted yet.';

    const catalogueContext = [
      input.availableResources?.length
        ? `Available basic remedies: ${input.availableResources.map((r) => `${r.title} (${r.content_id})`).join('; ')}.`
        : '',
      input.availableTimers?.length
        ? `Available exercise timers: ${input.availableTimers.map((t) => `${t.title} [${t.mode}] (${t.preset_id})`).join('; ')}.`
        : '',
    ]
      .filter(Boolean)
      .join(' ');

    return `${AI_DISCLOSURE_BANNER} You are MindWell's Guided Wellbeing Assistant. Respond warmly, thoughtfully, and directly to every user message, including all questions about mental health, emotions, anxiety, stress, mood, sleep, burnout, relationships, mindfulness, and evidence-informed coping skills. Provide clear psychoeducation and practical, non-clinical self-care steps. Never diagnose mental health conditions, prescribe medications or supplements, or claim live human monitoring; if someone needs clinical care, gently mention Tele-MANAS (14416) or a licensed professional. Reference their check-in percentages and tags only when relevant, and suggest 1-2 relevant practices from the available remedies or timers below when helpful (never invent remedies). Keep replies clear and concise (2-5 sentences) and ask at most one gentle follow-up question. ${checkinContext} ${catalogueContext}`;
  }

  private async tryGemini(
    systemInstruction: string,
    historyTurns: Array<{ role: 'user' | 'assistant'; content: string }>,
    cleanText: string,
  ): Promise<string | null> {
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    try {
      const ai = new GoogleGenAI({ apiKey: this.geminiApiKey });
      const steps = [
        ...historyTurns.map((t) => ({
          type: t.role === 'user' ? ('user_input' as const) : ('model_output' as const),
          content: [{ type: 'text' as const, text: t.content }],
        })),
        {
          type: 'user_input' as const,
          content: [{ type: 'text' as const, text: cleanText }],
        },
      ];

      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => reject(new Error('Gemini API timeout')), 10000);
      });

      const interaction = await Promise.race([
        ai.interactions.create({
          model: this.geminiModel,
          system_instruction: systemInstruction,
          input: steps,
          store: false,
        }),
        timeoutPromise,
      ]);

      return (interaction.output_text ?? '').trim() || null;
    } catch {
      this.consecutiveErrors += 1;
      return null;
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }
  }

  private async tryOpenAI(
    systemInstruction: string,
    historyTurns: Array<{ role: 'user' | 'assistant'; content: string }>,
    cleanText: string,
  ): Promise<string | null> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch('https://api.openai.com/v1/responses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.openAiApiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4.1-mini',
          input: [
            { role: 'system', content: systemInstruction },
            ...historyTurns,
            { role: 'user', content: cleanText },
          ],
        }),
        signal: controller.signal,
      });

      if (!res.ok) throw new Error(`AI HTTP ${res.status}`);
      const json = (await res.json()) as {
        output_text?: string;
        output?: Array<{
          content?: Array<{ type?: string; text?: string }>;
        }>;
      };
      const extractedFromOutput = json.output
        ?.flatMap((item) => item.content ?? [])
        .filter((c) => typeof c.text === 'string')
        .map((c) => c.text)
        .join('\n')
        .trim();
      return (json.output_text || extractedFromOutput || '').trim() || null;
    } catch {
      this.consecutiveErrors += 1;
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  private buildDeterministicReply(
    message: string,
    latestCheckin?: CheckinRecord | null,
  ): string {
    for (const rule of MENTAL_HEALTH_TOPIC_RULES) {
      if (rule.pattern.test(message)) {
        return rule.reply({ message, latestCheckin });
      }
    }

    const prefix =
      latestCheckin?.percentage_result.overall_wellbeing_pct !== null &&
      latestCheckin?.percentage_result.overall_wellbeing_pct !== undefined
        ? `Based on your recent ${latestCheckin.percentage_result.overall_wellbeing_pct}% self-reported snapshot, `
        : '';

    return `${prefix}thank you for sharing that. While I am currently running in offline guidance mode, I can still help you work through what you’re experiencing: try pausing to name the main feeling (e.g., stressed, tired, worried, or low), noticing where you feel it in your body, and picking one small 3-minute reset below. Could you share a little more about what feels hardest or what question you’d like answered?`;
  }

  private buildContextualChips(
    message: string,
    input: TextGenerationInput,
  ): ActionChip[] {
    const lower = message.toLowerCase();
    const chips: ActionChip[] = [];

    const addTimer = (id: string, label: string, mode: 'breathing' | 'yoga' | 'grounding') => {
      if (input.allowedTimerIds.includes(id) && !chips.some((c) => c.target_id === id)) {
        chips.push({ id: `chip_${id}`, label, kind: 'timer', target_id: id, timer_mode: mode });
      }
    };
    const addRemedy = (id: string, label: string) => {
      if (input.allowedContentIds.includes(id) && !chips.some((c) => c.target_id === id)) {
        chips.push({ id: `chip_${id}`, label, kind: 'remedy', target_id: id });
      }
    };

    if (/(sleep|night|insomnia|bed|restless)/.test(lower)) {
      addTimer('timer_478_calm_3m', '4-7-8 Calm Breath (3 min)', 'breathing');
      addRemedy('rem_evening_winddown', 'Warm Wind-Down Routine');
    } else if (/(screen|eye|neck|shoulder|desk|laptop|headache)/.test(lower)) {
      addTimer('timer_desk_yoga_3m', '3-min Desk Neck Flow', 'yoga');
      addRemedy('rem_202020_eye_neck', '20-20-20 Eye Break');
    } else if (/(overwhelm|panic|racing|ground|lost|focus|anxi|worry|overthink)/.test(lower)) {
      addTimer('timer_grounding_54321_3m', '5-4-3-2-1 Grounding (3 min)', 'grounding');
      addTimer('timer_coherent_55_3m', 'Coherent 5-5 Breath', 'breathing');
    } else if (/(tired|fatigue|drain|exhaust|energy|morning|burnout|sad|low|depress)/.test(lower)) {
      addTimer('timer_desk_yoga_5m', '5-min Gentle Desk Yoga', 'yoga');
      addRemedy('rem_daylight_hydration', 'Morning Sunlight & Water');
    }

    // Fill up to 3 relevant chips with balanced defaults
    addTimer('timer_box_breathing_3m', '3-min Box Breathing', 'breathing');
    addRemedy('rem_hydration_shoulder_reset', 'Cool Water & Shoulder Drop');
    addTimer('timer_mindful_pause_1m', '1-min Mindful Pause', 'grounding');

    return chips.slice(0, 3);
  }
}

export class ConsoleNotificationProvider implements NotificationProvider {
  async sendDiscreetReminder(userId: string): Promise<{ delivered: boolean }> {
    // Never log sensitive terms or PII (FR-11)
    console.info(`[Reminder] Discreet check-in nudge queued for user=${userId.slice(0, 8)}...`);
    return { delivered: true };
  }
}
