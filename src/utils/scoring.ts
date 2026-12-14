import { DIFFICULTY_CONFIG, PASS_THRESHOLD, POINTS_PER_ITEM, SPEED_BONUS_SHARE } from '../data/gameConfig';
import type { Difficulty, ScoreBreakdown } from '../types/game';

/**
 * score = correct × 100 × multiplier + speed bonus
 * speed bonus (only when the round is passed) = up to SPEED_BONUS_SHARE of the base,
 * falling linearly to 0 as recall time approaches the recall limit.
 */
export function calculateScore(
  correct: number,
  targets: number,
  difficulty: Difficulty,
  recallTimeMs: number,
): ScoreBreakdown {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const base = correct * POINTS_PER_ITEM * cfg.multiplier;
  const passed = targets > 0 && correct / targets >= PASS_THRESHOLD;
  const speedBonus = passed
    ? Math.round(base * SPEED_BONUS_SHARE * Math.max(0, 1 - Math.max(0, recallTimeMs) / cfg.recallMs))
    : 0;
  return { base, speedBonus, total: base + speedBonus };
}
