export type SprintMode = '25' | '40' | '60';

export interface SprintModeConfig {
  id: SprintMode;
  label: string;
  tagline: string;
  /** Find 1 → target in order. */
  target: number;
  /** Numbers on the board (target + distractors above it). */
  total: number;
  /** Numbers are randomly tilted (harder to read). */
  tilt: boolean;
}

export const SPRINT_MODES: Record<SprintMode, SprintModeConfig> = {
  '25': { id: '25', label: 'Rozcvička', tagline: '1 → 25, žádné návnady', target: 25, total: 25, tilt: false },
  '40': { id: '40', label: 'Klasika', tagline: '1 → 40 mezi 55 čísly', target: 40, total: 55, tilt: false },
  '60': { id: '60', label: 'Expert', tagline: '1 → 60 mezi 75 nakloněnými čísly', target: 60, total: 75, tilt: true },
};

export const SPRINT_MODE_LIST: readonly SprintMode[] = ['25', '40', '60'];

export const SPRINT_GAME_ID = 'sprint';
export const COUNTDOWN_MS = 3_000;
/** Each wrong tap adds this much to the final score. */
export const ERROR_PENALTY_MS = 1_000;

export const scoreOf = (timeMs: number, errors: number) => timeMs + errors * ERROR_PENALTY_MS;

export function formatMs(ms: number): string {
  const s = Math.max(0, ms) / 1000;
  const m = Math.floor(s / 60);
  const rest = s - m * 60;
  return m > 0 ? `${m}:${rest.toFixed(1).padStart(4, '0')}` : `${rest.toFixed(1)} s`;
}
