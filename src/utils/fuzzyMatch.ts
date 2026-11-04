/**
 * Tiny dependency-free fuzzy matcher for Hard mode.
 * Uses Optimal String Alignment distance (Levenshtein + adjacent transpositions)
 * so "donat" → "donut", "pengiun" → "penguin", "kocka" → "kočka" all match.
 */

/** Lower-case, strip diacritics & punctuation/spaces, drop a plural "s". */
export function normalize(input: string): string {
  let s = input
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  if (s.length > 3 && s.endsWith('s')) s = s.slice(0, -1);
  return s;
}

/** Optimal String Alignment distance. */
export function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const d: number[][] = Array.from({ length: m + 1 }, (_, i) => {
    const row = new Array<number>(n + 1).fill(0);
    row[0] = i;
    return row;
  });
  for (let j = 0; j <= n; j++) d[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[m][n];
}

/** How many typos we tolerate for a word of this length. Short words must be exact. */
export function allowedTypos(length: number): number {
  if (length <= 3) return 0;
  if (length <= 5) return 1;
  if (length <= 8) return 2;
  return 3;
}

/** True when `input` is close enough to `target`. */
export function isFuzzyMatch(input: string, target: string): boolean {
  const a = normalize(input);
  const b = normalize(target);
  if (!a || !b) return false;
  return editDistance(a, b) <= allowedTypos(b.length);
}

export interface FuzzyMatch<T> {
  item: T;
  key: string;
  distance: number;
}

/**
 * Finds the closest item whose keys (name + aliases) are within the typo budget.
 * Exact matches win immediately; otherwise the smallest distance wins.
 */
export function findBestMatch<T>(
  query: string,
  items: readonly T[],
  getKeys: (item: T) => readonly string[],
): FuzzyMatch<T> | null {
  const q = normalize(query);
  if (!q) return null;

  let best: FuzzyMatch<T> | null = null;
  for (const item of items) {
    for (const rawKey of getKeys(item)) {
      const key = normalize(rawKey);
      if (!key) continue;
      const budget = allowedTypos(key.length);
      if (Math.abs(key.length - q.length) > budget) continue; // cheap reject
      const distance = editDistance(q, key);
      if (distance === 0) return { item, key: rawKey, distance };
      if (distance <= budget && (!best || distance < best.distance)) {
        best = { item, key: rawKey, distance };
      }
    }
  }
  return best;
}
