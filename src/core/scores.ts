// ─────────────────────────────────────────────────────────────
// Scores – LOCAL ONLY for now. Will be replaced by the online API.
// ─────────────────────────────────────────────────────────────
import { GAMES, type GameId } from './games';
import { readJSON, writeJSON } from './storage';

export interface Run {
  game: GameId;
  user: string;
  score: number;
  level: number;
  date: string;
}

export interface BoardRow {
  user: string;
  score: number;
  level: number;
}

export interface OverallRow {
  user: string;
  total: number;
  perGame: Partial<Record<GameId, number>>;
}

const RUNS = 'bhg_runs';
const MAX_RUNS = 2000;

function ownRuns(): Run[] {
  const v = readJSON<unknown>(RUNS, []);
  return Array.isArray(v) ? (v as Run[]).filter((r) => typeof r?.score === 'number') : [];
}

/** Kim's Game keeps its own leaderboard – map it into runs. */
function kimRuns(): Run[] {
  const v = readJSON<unknown>('kim_game_leaderboard', []);
  if (!Array.isArray(v)) return [];
  return v
    .filter((e) => typeof e?.player === 'string' && typeof e?.score === 'number')
    .map((e) => ({ game: 'kim' as const, user: e.player, score: e.score, level: e.rounds ?? 0, date: e.date ?? '' }));
}

function allRuns(): Run[] {
  return [...ownRuns(), ...kimRuns()];
}

export function saveRun(run: Omit<Run, 'date'>): void {
  if (run.score <= 0) return;
  const list = [...ownRuns(), { ...run, date: new Date().toISOString() }];
  writeJSON(RUNS, list.slice(-MAX_RUNS));
}

/** Best run per user for one game, best first. */
export function gameBoard(game: GameId): BoardRow[] {
  const best = new Map<string, BoardRow>();
  for (const r of allRuns()) {
    if (r.game !== game) continue;
    const cur = best.get(r.user);
    if (!cur || r.score > cur.score) best.set(r.user, { user: r.user, score: r.score, level: r.level });
  }
  return [...best.values()].sort((a, b) => b.score - a.score);
}

/** Overall = sum of each user's best score in every game. */
export function overallBoard(): OverallRow[] {
  const rows = new Map<string, OverallRow>();
  for (const g of GAMES) {
    for (const b of gameBoard(g.id)) {
      const row = rows.get(b.user) ?? { user: b.user, total: 0, perGame: {} };
      row.perGame[g.id] = b.score;
      row.total += b.score;
      rows.set(b.user, row);
    }
  }
  return [...rows.values()].sort((a, b) => b.total - a.total);
}

export function personalBest(game: GameId, user: string): BoardRow | null {
  return gameBoard(game).find((r) => r.user === user) ?? null;
}
