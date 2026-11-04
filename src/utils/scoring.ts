import { DIFFICULTY_CONFIG, POINTS_PER_ITEM, TIME_PENALTY_PER_SECOND } from '../data/gameConfig';
import type { Difficulty, ScoreBreakdown } from '../types/game';

/**
 * score = (correct × 100) × multiplier − timePenalty
 * timePenalty = seconds spent in recall × TIME_PENALTY_PER_SECOND
 * Score never goes below 0 (and is 0 when nothing was recalled).
 */
export function calculateScore(
  correct: number,
  difficulty: Difficulty,
  recallTimeMs: number,
): ScoreBreakdown {
  const base = correct * POINTS_PER_ITEM * DIFFICULTY_CONFIG[difficulty].multiplier;
  const timePenalty = Math.round((Math.max(0, recallTimeMs) / 1000) * TIME_PENALTY_PER_SECOND);
  const total = correct === 0 ? 0 : Math.max(0, base - timePenalty);
  return { base, timePenalty, total };
}
