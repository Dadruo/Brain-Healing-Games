// Daily streak: "played at least one game today". Stored locally only.

const KEY = 'bg_streak';

interface Streak {
  last: string; // YYYY-MM-DD (local time)
  count: number;
  best: number;
}

function today(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function read(): Streak {
  try {
    const v = JSON.parse(window.localStorage.getItem(KEY) ?? 'null') as Partial<Streak> | null;
    if (v && typeof v.last === 'string' && typeof v.count === 'number') {
      return { last: v.last, count: v.count, best: typeof v.best === 'number' ? v.best : v.count };
    }
  } catch {
    /* ignore */
  }
  return { last: '', count: 0, best: 0 };
}

/** Current streak (0 if the chain was broken before yesterday). */
export function getStreak(): { count: number; best: number; playedToday: boolean } {
  const s = read();
  const alive = s.last === today() || s.last === today(-1);
  return { count: alive ? s.count : 0, best: s.best, playedToday: s.last === today() };
}

export function markPlayedToday(): void {
  const s = read();
  if (s.last === today()) return;
  const count = s.last === today(-1) ? s.count + 1 : 1;
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ last: today(), count, best: Math.max(s.best, count) }));
  } catch {
    /* ignore */
  }
}
