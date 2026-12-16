import {
  NON_CLINICAL_DISCLAIMER,
  type CheckinRecord,
  type ExerciseTimerPreset,
  type RecommendationItem,
  type RecommendationsResponse,
  type ResourceItem,
  type UserPreferences,
} from '@mindwell/contracts';

export interface RecommenderOptions {
  checkin: CheckinRecord;
  resources: ResourceItem[];
  timerPresets: ExerciseTimerPreset[];
  preferences?: Partial<UserPreferences>;
  now?: Date;
}

function buildReason(checkin: CheckinRecord, fallbackReason: string): string {
  const { dimensions } = checkin.percentage_result;
  const parts: string[] = [];
  if (dimensions.calm_pct !== null && dimensions.calm_pct <= 25) {
    parts.push(`higher stress (${dimensions.calm_pct}% calm)`);
  }
  if (dimensions.energy_pct !== null && dimensions.energy_pct <= 25) {
    parts.push(`lower energy (${dimensions.energy_pct}%)`);
  }
  if (dimensions.sleep_pct !== null && dimensions.sleep_pct <= 25) {
    parts.push(`lighter sleep (${dimensions.sleep_pct}%)`);
  }
  if (dimensions.mood_pct !== null && dimensions.mood_pct <= 25) {
    parts.push(`lower mood (${dimensions.mood_pct}%)`);
  }
  if (parts.length === 0) return fallbackReason;
  return `Suggested because you noted ${parts.join(' and ')}.`;
}

export function buildDeterministicSummary(checkin: CheckinRecord): string {
  const { overall_wellbeing_pct, dimensions } = checkin.percentage_result;
  if (overall_wellbeing_pct === null) {
    return 'You skipped the rating scales for this check-in. Below are two gentle everyday remedies and a brief grounding timer you can explore if helpful.';
  }

  const tagText =
    checkin.tags.length > 0 ? ` around ${checkin.tags.slice(0, 2).join('/')}` : '';

  const highlights: string[] = [];
  if (dimensions.calm_pct !== null && dimensions.calm_pct <= 25) {
    highlights.push(`higher${tagText} stress (${dimensions.calm_pct}% calm)`);
  }
  if (dimensions.energy_pct !== null && dimensions.energy_pct <= 25) {
    highlights.push(`lower energy (${dimensions.energy_pct}%)`);
  }
  if (dimensions.sleep_pct !== null && dimensions.sleep_pct <= 25) {
    highlights.push(`restless sleep (${dimensions.sleep_pct}%)`);
  }

  const detail =
    highlights.length > 0
      ? `, with ${highlights.join(' and ')}`
      : '';

  return `Your check-in shows a ${overall_wellbeing_pct}% overall wellbeing balance today${detail}. Below are optional everyday remedies and a short guided timer you can try.`;
}

/**
 * Two-Stage Deterministic Recommendation & Remedy Engine (Section 3.1).
 * Stage 1: Eligibility filter (published, unexpired, language, not muted).
 * Stage 2: Threshold-based ranking for remedies and exercise timers.
 */
export function generateRecommendations(
  opts: RecommenderOptions,
): RecommendationsResponse {
  const now = opts.now ?? new Date();
  const muted = new Set(opts.preferences?.muted_categories ?? []);
  const lang = opts.preferences?.locale ?? 'en';
  const { dimensions } = opts.checkin.percentage_result;
  const tags = new Set(opts.checkin.tags);

  // Stage 1: Eligibility filter
  const eligibleResources = opts.resources.filter((r) => {
    if (r.status !== 'published') return false;
    if (new Date(r.review_due_at) <= now) return false;
    if (muted.has(r.category)) return false;
    if (r.language !== lang && r.language !== 'en') return false;
    return r.type === 'basic_remedy' || r.type === 'guide';
  });

  const eligibleTimers = opts.timerPresets.filter((t) => {
    if (t.status !== 'published') return false;
    if (new Date(t.review_due_at) <= now) return false;
    if (muted.has(t.mode)) return false;
    if (t.language !== lang && t.language !== 'en') return false;
    return true;
  });

  // Stage 2: Score remedies
  const scoredRemedies = eligibleResources.map((r) => {
    let score = 1;
    if (r.type === 'basic_remedy') score += 5;
    if (dimensions.calm_pct !== null && dimensions.calm_pct <= 25 && r.trigger_tags.includes('stress')) {
      score += 10;
    }
    if (dimensions.energy_pct !== null && dimensions.energy_pct <= 25 && r.trigger_tags.includes('low_energy')) {
      score += 9;
    }
    if (dimensions.sleep_pct !== null && dimensions.sleep_pct <= 25 && r.trigger_tags.includes('sleep')) {
      score += 9;
    }
    if (tags.has('screen_fatigue') && r.trigger_tags.includes('screen_fatigue')) {
      score += 8;
    }
    for (const tag of opts.checkin.tags) {
      if (r.trigger_tags.includes(tag)) score += 4;
    }
    return { item: r, score };
  });
  scoredRemedies.sort((a, b) => b.score - a.score);

  // Stage 2: Score timers
  const scoredTimers = eligibleTimers.map((t) => {
    let score = 1;
    if (dimensions.calm_pct !== null && dimensions.calm_pct <= 25 && t.preset_id === 'timer_box_breathing_3m') {
      score += 12;
    }
    if (dimensions.energy_pct !== null && dimensions.energy_pct <= 25 && t.preset_id === 'timer_desk_yoga_5m') {
      score += 11;
    }
    if (dimensions.sleep_pct !== null && dimensions.sleep_pct <= 25 && t.preset_id === 'timer_478_calm_3m') {
      score += 10;
    }
    if (tags.has('screen_fatigue') && t.preset_id === 'timer_desk_yoga_3m') {
      score += 9;
    }
    if (t.preset_id === 'timer_grounding_54321_3m') score += 3;
    return { item: t, score };
  });
  scoredTimers.sort((a, b) => b.score - a.score);

  const items: RecommendationItem[] = [];

  // Pick top 2 remedies (or 1 if sparse) and top 1 timer, or 2 timers if needed, max 3
  for (const r of scoredRemedies.slice(0, 2)) {
    items.push({
      content_id: r.item.content_id,
      type: r.item.type === 'guide' ? 'guide' : 'basic_remedy',
      title: r.item.title,
      steps: r.item.steps,
      reason: buildReason(opts.checkin, r.item.summary),
      duration_minutes: r.item.duration_minutes,
      effort: r.item.effort,
      caution_note: r.item.caution_note,
      optional: true,
      reviewed_at: r.item.reviewed_at,
    });
  }

  for (const t of scoredTimers.slice(0, 3 - items.length)) {
    items.push({
      content_id: t.item.preset_id,
      type: 'exercise_timer',
      timer_mode: t.item.mode,
      preset_id: t.item.preset_id,
      title: t.item.title,
      phases: t.item.phases,
      reason:
        t.item.mode === 'breathing'
          ? 'A steady breathing rhythm to help settle tension.'
          : t.item.mode === 'yoga'
            ? 'Gentle seated movement to refresh low physical energy.'
            : 'A brief sensory pause to reconnect with your surroundings.',
      duration_minutes: Math.max(1, Math.round(t.item.default_duration_sec / 60)),
      effort: t.item.effort,
      caution_note: t.item.caution_note,
      optional: true,
      reviewed_at: t.item.reviewed_at,
    });
  }

  return {
    assistant_summary: buildDeterministicSummary(opts.checkin),
    generation_mode: 'rules',
    items,
    disclaimer: NON_CLINICAL_DISCLAIMER,
  };
}
