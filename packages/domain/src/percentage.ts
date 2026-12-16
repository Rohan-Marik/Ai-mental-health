import {
  NON_CLINICAL_DISCLAIMER,
  type DimensionValue,
  type PercentageResult,
  type TierLabel,
} from '@mindwell/contracts';

export interface PercentageInput {
  mood_value: DimensionValue;
  stress_value: DimensionValue;
  energy_value: DimensionValue;
  sleep_value: DimensionValue;
}

function positiveToPct(value: DimensionValue): number | null {
  if (value === null || value === undefined) return null;
  return Math.round(((value - 1) / 4) * 100);
}

function stressToCalmPct(value: DimensionValue): number | null {
  if (value === null || value === undefined) return null;
  return Math.round(((5 - value) / 4) * 100);
}

export function getTierLabel(overallPct: number | null): TierLabel | null {
  if (overallPct === null) return null;
  if (overallPct <= 34) return 'Low Balance / High Strain';
  if (overallPct <= 69) return 'Moderate Balance';
  return 'Steady Balance';
}

/**
 * Deterministic 0-100% Wellbeing Balance calculation (FR-03, FR-15).
 * Works 100% offline without AI. Never produces a clinical or diagnostic score.
 */
export function calculateWellbeingPercentage(input: PercentageInput): PercentageResult {
  const mood_pct = positiveToPct(input.mood_value);
  const calm_pct = stressToCalmPct(input.stress_value);
  const energy_pct = positiveToPct(input.energy_value);
  const sleep_pct = positiveToPct(input.sleep_value);

  const answered = [mood_pct, calm_pct, energy_pct, sleep_pct].filter(
    (v): v is number => v !== null,
  );

  const overall_wellbeing_pct =
    answered.length === 0
      ? null
      : Math.round(answered.reduce((acc, n) => acc + n, 0) / answered.length);

  return {
    overall_wellbeing_pct,
    tier_label: getTierLabel(overall_wellbeing_pct),
    dimensions: {
      mood_pct,
      calm_pct,
      energy_pct,
      sleep_pct,
    },
    disclaimer: NON_CLINICAL_DISCLAIMER,
  };
}
