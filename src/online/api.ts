// ─────────────────────────────────────────────────────────────
// Online backend client (Google Apps Script web app, apps-script/Code.gs).
//
// Security model:
//  • The site holds NO secrets. The only config is the public /exec URL
//    (VITE_LEADERBOARD_URL, set as a GitHub Actions variable).
//  • The password never leaves the browser: we send a PBKDF2 stretch of it,
//    which the server salts and hashes again with its own secret.
//  • Requests use Content-Type text/plain so the browser sends a "simple"
//    CORS request (Apps Script cannot answer preflight OPTIONS).
// ─────────────────────────────────────────────────────────────

const RAW_URL = (import.meta.env.VITE_LEADERBOARD_URL ?? '').trim();
const API_URL = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(RAW_URL) ? RAW_URL : '';

export const onlineEnabled = API_URL !== '';

const TIMEOUT_MS = 15_000;

export type ApiResult<T> = ({ ok: true } & T) | { ok: false; error: string };

export async function call<T>(action: string, payload: Record<string, unknown> = {}): Promise<ApiResult<T>> {
  if (!onlineEnabled) return { ok: false, error: 'offline' };
  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, ...payload }),
      redirect: 'follow',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: ctrl.signal,
    });
    if (!res.ok) return { ok: false, error: 'network' };
    const data = (await res.json()) as ApiResult<T>;
    return data && typeof data === 'object' ? data : { ok: false, error: 'server' };
  } catch {
    return { ok: false, error: 'network' };
  } finally {
    window.clearTimeout(timer);
  }
}

/** Client-side password stretching (PBKDF2-SHA256, 150k rounds, salt = app + username). */
export async function passwordKey(name: string, password: string): Promise<string> {
  const salt = new TextEncoder().encode(`bhg-v1:${name.normalize('NFC').trim().toLowerCase()}`);
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 150_000 }, base, 256);
  return btoa(String.fromCharCode(...new Uint8Array(bits)));
}
