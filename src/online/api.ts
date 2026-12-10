// ─────────────────────────────────────────────────────────────
// Online leaderboard client (Google Apps Script web app).
//
// Security model:
//  • The site holds NO secrets. The only config is the public /exec URL.
//  • The Google Sheet is never exposed – only the Apps Script (running as
//    the owner) can read/write it, and it validates every request.
//  • Requests use Content-Type text/plain so the browser sends a "simple"
//    CORS request (Apps Script cannot answer preflight OPTIONS).
// ─────────────────────────────────────────────────────────────

const RAW_URL = (import.meta.env.VITE_LEADERBOARD_URL ?? '').trim();
const API_URL = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(RAW_URL) ? RAW_URL : '';

export const onlineEnabled = API_URL !== '';

export interface OnlineEntry {
  name: string;
  score: number;
  errors: number;
  date: string;
}

export type SubmitResult =
  | { ok: true; rank: number; total: number; personalBest: number }
  | { ok: false; error: string };

const TIMEOUT_MS = 10_000;

async function call<T>(payload: Record<string, unknown>): Promise<T | null> {
  if (!onlineEnabled) return null;
  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      redirect: 'follow',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: ctrl.signal,
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

/** Asks the server for a one-time game token. The server remembers when it was issued. */
export async function startSession(game: string, mode: string): Promise<string | null> {
  const r = await call<{ ok: boolean; token?: string }>({ action: 'start', game, mode });
  return r?.ok && typeof r.token === 'string' ? r.token : null;
}

export async function submitScore(args: {
  token: string;
  name: string;
  timeMs: number;
  errors: number;
  splits: number[];
}): Promise<SubmitResult> {
  const r = await call<SubmitResult>({ action: 'submit', ...args });
  return r ?? { ok: false, error: 'network' };
}

export async function fetchTop(game: string, mode: string): Promise<OnlineEntry[] | null> {
  const r = await call<{ ok: boolean; entries?: OnlineEntry[] }>({ action: 'top', game, mode });
  if (!r?.ok || !Array.isArray(r.entries)) return null;
  return r.entries.filter(
    (e) => typeof e?.name === 'string' && typeof e?.score === 'number' && typeof e?.errors === 'number',
  );
}

/** Same rules as the server – lets the UI reject a bad name before sending. */
export const NAME_PATTERN = /^[\p{L}\p{N}][\p{L}\p{N} _.-]{1,19}$/u;
export function cleanName(name: string): string {
  return name.normalize('NFC').trim().replace(/\s+/g, ' ');
}
