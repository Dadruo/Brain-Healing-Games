import { LEADERBOARD_LIMIT } from '../data/gameConfig';
import type { Difficulty, LeaderboardEntry } from '../types/game';

export const STORAGE_KEYS = {
  leaderboard: 'kim_game_leaderboard',
  player: 'kim_game_player',
  difficulty: 'kim_game_difficulty',
} as const;

// localStorage can throw (private mode, quota, sandboxed iframes) — never crash the game.
function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* ignore: storage unavailable or full */
  }
}

function remove(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

function isLeaderboardEntry(value: unknown): value is LeaderboardEntry {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === 'string' &&
    typeof v.player === 'string' &&
    (v.difficulty === 'normal' || v.difficulty === 'hard') &&
    typeof v.score === 'number' &&
    typeof v.rounds === 'number' &&
    typeof v.accuracy === 'number' &&
    typeof v.date === 'string'
  );
}

const byScore = (a: LeaderboardEntry, b: LeaderboardEntry) =>
  b.score - a.score || a.date.localeCompare(b.date);

export function loadLeaderboard(): LeaderboardEntry[] {
  const raw = read(STORAGE_KEYS.leaderboard);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isLeaderboardEntry).sort(byScore) : [];
  } catch {
    return [];
  }
}

/** Inserts or replaces the entry for a run and returns the new sorted, trimmed list. */
export function upsertLeaderboardEntry(entry: LeaderboardEntry): LeaderboardEntry[] {
  const list = loadLeaderboard().filter((e) => e.id !== entry.id);
  list.push(entry);
  const trimmed = list.sort(byScore).slice(0, LEADERBOARD_LIMIT);
  write(STORAGE_KEYS.leaderboard, JSON.stringify(trimmed));
  return trimmed;
}

export function clearLeaderboard(): void {
  remove(STORAGE_KEYS.leaderboard);
}

export function loadPlayer(): string {
  return read(STORAGE_KEYS.player) ?? '';
}

export function savePlayer(name: string): void {
  write(STORAGE_KEYS.player, name);
}

export function loadDifficulty(): Difficulty {
  return read(STORAGE_KEYS.difficulty) === 'hard' ? 'hard' : 'normal';
}

export function saveDifficulty(difficulty: Difficulty): void {
  write(STORAGE_KEYS.difficulty, difficulty);
}
