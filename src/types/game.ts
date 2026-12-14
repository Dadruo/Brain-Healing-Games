import type { Text } from '../core/i18n';
// ─────────────────────────────────────────────────────────────
// Core domain types for Kim's Game
// ─────────────────────────────────────────────────────────────

export type Difficulty = 'normal' | 'hard';

/**
 * menu      → start screen (name, difficulty, leaderboard)
 * ready     → short 3-2-1 countdown before items are revealed
 * memorize  → items visible, exposure timer running
 * covering  → curtain animation, nothing is interactive
 * recall    → player answers (grid selection or typed recall)
 * results   → round summary + leaderboard
 */
export type GamePhase = 'menu' | 'ready' | 'memorize' | 'covering' | 'recall' | 'results';

export type ItemCategory =
  | 'Food'
  | 'Animals'
  | 'Nature'
  | 'Objects'
  | 'Transport'
  | 'Sports'
  | 'Music';

export interface Item {
  id: string;
  /** Display name — also the primary key for typed recall. */
  name: string;
  /** Emoji glyph (rendered with the OS emoji font — Fluent on Windows 11). */
  icon: string;
  category: ItemCategory;
  /** Tailwind gradient stops, e.g. "from-rose-400 to-red-600". */
  color: string;
  /** Extra accepted spellings for Hard mode (synonyms, Czech names…). */
  aliases?: readonly string[];
}

export interface DifficultyConfig {
  label: Text;
  tagline: Text;
  recallLabel: Text;
  icon: string;
  /** Tailwind gradient stops used for badges/accents. */
  accent: string;
  startItems: number;
  maxItems: number;
  /** +1 item every N rounds. */
  roundsPerStep: number;
  exposureMs: number;
  recallMs: number;
  multiplier: number;
}

/** One answer typed by the player in Hard mode, already resolved to an item. */
export interface TypedAnswer {
  id: string;
  raw: string;
  itemId: string;
}

export type AddAnswerResult =
  | { status: 'added'; raw: string; item: Item; corrected: boolean }
  | { status: 'duplicate' | 'limit'; raw: string; item: Item }
  | { status: 'unknown' | 'closed'; raw: string };

export interface ScoreBreakdown {
  base: number;
  speedBonus: number;
  total: number;
}

export interface RoundResult extends ScoreBreakdown {
  round: number;
  difficulty: Difficulty;
  targetIds: string[];
  correctIds: string[];
  wrongIds: string[];
  missedIds: string[];
  /** correct / targets, 0‥1 */
  accuracy: number;
  recallTimeMs: number;
  timedOut: boolean;
  /** Whether the player may continue to the next round. */
  passed: boolean;
}

export interface RunStats {
  runId: string;
  totalScore: number;
  roundsPlayed: number;
  totalCorrect: number;
  totalTargets: number;
}

export interface GameState {
  phase: GamePhase;
  player: string;
  difficulty: Difficulty;
  round: number;
  run: RunStats;
  /** Items the player has to memorize this round. */
  targets: Item[];
  /** Normal mode only: targets + decoys, shuffled. */
  candidates: Item[];
  /** Normal mode answers. */
  selectedIds: string[];
  /** Hard mode answers. */
  typedAnswers: TypedAnswer[];
  phaseStartedAt: number;
  /** Absolute timestamp (ms) when the current timed phase ends, or null. */
  phaseEndsAt: number | null;
  lastResult: RoundResult | null;
}

export interface LeaderboardEntry {
  /** Run id — a run is upserted after every round, so one run = one row. */
  id: string;
  player: string;
  difficulty: Difficulty;
  score: number;
  rounds: number;
  /** Average accuracy across the run, 0‥1 */
  accuracy: number;
  /** ISO timestamp */
  date: string;
}
