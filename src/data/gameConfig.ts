import type { Difficulty, DifficultyConfig } from '../types/game';

/**
 * Timing is based on visual working-memory research:
 * - Normal: 10 s exposure leaves time for deliberate spatial mapping / chunking.
 * - Hard:   5 s exposure forces a rapid "snapshot" and pure active recall.
 */
export const DIFFICULTY_CONFIG: Record<Difficulty, DifficultyConfig> = {
  normal: {
    label: { cs: 'Normální', en: 'Normal' },
    tagline: { cs: 'Poznávání', en: 'Visual recognition' },
    recallLabel: { cs: 'Vybereš je z mřížky', en: 'Pick them from a grid' },
    icon: '👀',
    accent: 'from-emerald-400 to-cyan-500',
    startItems: 6,
    maxItems: 15,
    roundsPerStep: 2,
    exposureMs: 10_000,
    recallMs: 45_000,
    multiplier: 1,
  },
  hard: {
    label: { cs: 'Těžká', en: 'Hard' },
    tagline: { cs: 'Aktivní vybavování', en: 'Active recall' },
    recallLabel: { cs: 'Napíšeš názvy, překlepy nevadí', en: 'Type the names — typos OK' },
    icon: '⚡',
    accent: 'from-rose-500 to-orange-500',
    startItems: 8,
    maxItems: 20,
    roundsPerStep: 1,
    exposureMs: 5_000,
    recallMs: 45_000,
    multiplier: 2,
  },
};

export const DIFFICULTIES: readonly Difficulty[] = ['normal', 'hard'];

export const READY_COUNTDOWN_MS = 3_000;
export const CURTAIN_MS = 1_000;

export const POINTS_PER_ITEM = 100;
/** Speed bonus: up to this share of the round's base points for an instant answer. */
export const SPEED_BONUS_SHARE = 0.5;
/** Minimum accuracy needed to unlock the next round. */
export const PASS_THRESHOLD = 0.5;

export const LEADERBOARD_LIMIT = 50;
export const MAX_NAME_LENGTH = 20;

export function itemCountForRound(difficulty: Difficulty, round: number): number {
  const cfg = DIFFICULTY_CONFIG[difficulty];
  const steps = Math.floor((Math.max(1, round) - 1) / cfg.roundsPerStep);
  return Math.min(cfg.maxItems, cfg.startItems + steps);
}
