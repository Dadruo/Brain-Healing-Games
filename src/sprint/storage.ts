import type { SprintMode } from './config';

export interface SprintLocalEntry {
  name: string;
  score: number;
  timeMs: number;
  errors: number;
  date: string;
}

interface PersonalBest {
  score: number;
  /** Split times of the best run – used for the "ghost" pace indicator. */
  splits: number[];
}

const k = {
  name: 'bg_player',
  best: (m: SprintMode) => `bg_sprint_best_${m}`,
  board: (m: SprintMode) => `bg_sprint_local_${m}`,
  mode: 'bg_sprint_mode',
};

function get<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}
function set(key: string, v: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* ignore */
  }
}

export const loadName = (): string => {
  const v = get<unknown>(k.name, '');
  if (typeof v === 'string' && v) return v;
  // Reuse the name typed in Kim's Game, if any.
  try {
    return window.localStorage.getItem('kim_game_player') ?? '';
  } catch {
    return '';
  }
};
export const saveName = (n: string) => set(k.name, n);

export const loadMode = (): SprintMode => {
  const v = get<unknown>(k.mode, '40');
  return v === '25' || v === '60' ? v : '40';
};
export const saveMode = (m: SprintMode) => set(k.mode, m);

export function loadBest(m: SprintMode): PersonalBest | null {
  const v = get<PersonalBest | null>(k.best(m), null);
  return v && typeof v.score === 'number' && Array.isArray(v.splits) ? v : null;
}
export const saveBest = (m: SprintMode, b: PersonalBest) => set(k.best(m), b);

export function loadLocalBoard(m: SprintMode): SprintLocalEntry[] {
  const v = get<unknown>(k.board(m), []);
  return Array.isArray(v) ? (v as SprintLocalEntry[]).filter((e) => typeof e?.score === 'number') : [];
}
export function addLocalEntry(m: SprintMode, e: SprintLocalEntry): SprintLocalEntry[] {
  const list = [...loadLocalBoard(m), e].sort((a, b) => a.score - b.score).slice(0, 20);
  set(k.board(m), list);
  return list;
}
