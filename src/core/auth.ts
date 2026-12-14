// ─────────────────────────────────────────────────────────────
// Accounts.
//  • Online (VITE_LEADERBOARD_URL set): accounts live in the Google Sheet,
//    the server returns a signed session token.
//  • Offline fallback: accounts in this browser only, salted PBKDF2 hashes.
// ─────────────────────────────────────────────────────────────
import { call, onlineEnabled, passwordKey } from '../online/api';
import { readJSON, removeKey, writeJSON } from './storage';

interface StoredUser {
  name: string;
  salt: string;
  hash: string;
  created: string;
}

interface Session {
  name: string;
  token?: string;
}

const USERS = 'bhg_users';
const SESSION = 'bhg_session';
const ITERATIONS = 150_000;

export const USERNAME_RE = /^[\p{L}\p{N}][\p{L}\p{N}_.-]{2,19}$/u;
export const MIN_PASSWORD = 8;

export type AuthError = 'bad_name' | 'short_password' | 'taken' | 'wrong' | 'locked' | 'network' | 'busy';
export type AuthResult = { ok: true; name: string } | { ok: false; error: AuthError };

const b64 = (buf: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(buf instanceof Uint8Array ? buf : new Uint8Array(buf))));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function hashPassword(password: string, salt: Uint8Array): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations: ITERATIONS },
    key,
    256,
  );
  return b64(bits);
}

function users(): StoredUser[] {
  const v = readJSON<unknown>(USERS, []);
  return Array.isArray(v) ? (v as StoredUser[]).filter((u) => typeof u?.name === 'string') : [];
}

const norm = (n: string) => n.normalize('NFC').trim();
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

function session(): Session | null {
  const s = readJSON<unknown>(SESSION, null);
  if (typeof s === 'string') return { name: s }; // older format
  if (s && typeof s === 'object' && typeof (s as Session).name === 'string') return s as Session;
  return null;
}

const mapError = (e: string): AuthError =>
  e === 'bad_name' || e === 'taken' || e === 'locked' || e === 'busy' ? e : e === 'network' || e === 'server' ? 'network' : 'wrong';

export async function register(rawName: string, password: string): Promise<AuthResult> {
  const name = norm(rawName);
  if (!USERNAME_RE.test(name)) return { ok: false, error: 'bad_name' };
  if (password.length < MIN_PASSWORD) return { ok: false, error: 'short_password' };

  if (onlineEnabled) {
    const r = await call<{ name: string; token: string }>('register', { name, key: await passwordKey(name, password) });
    if (!r.ok) return { ok: false, error: mapError(r.error) };
    writeJSON(SESSION, { name: r.name, token: r.token });
    return { ok: true, name: r.name };
  }

  const list = users();
  if (list.some((u) => same(u.name, name))) return { ok: false, error: 'taken' };
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await hashPassword(password, salt);
  writeJSON(USERS, [...list, { name, salt: b64(salt), hash, created: new Date().toISOString() }]);
  writeJSON(SESSION, { name });
  return { ok: true, name };
}

export async function login(rawName: string, password: string): Promise<AuthResult> {
  const name = norm(rawName);

  if (onlineEnabled) {
    if (!USERNAME_RE.test(name)) return { ok: false, error: 'wrong' };
    const r = await call<{ name: string; token: string }>('login', { name, key: await passwordKey(name, password) });
    if (!r.ok) return { ok: false, error: mapError(r.error) };
    writeJSON(SESSION, { name: r.name, token: r.token });
    return { ok: true, name: r.name };
  }

  const user = users().find((u) => same(u.name, name));
  if (!user) return { ok: false, error: 'wrong' };
  const hash = await hashPassword(password, unb64(user.salt));
  if (hash !== user.hash) return { ok: false, error: 'wrong' };
  writeJSON(SESSION, { name: user.name });
  return { ok: true, name: user.name };
}

export function currentUser(): string | null {
  const s = session();
  if (!s) return null;
  if (onlineEnabled) return s.token ? s.name : null;
  return users().some((u) => u.name === s.name) ? s.name : null;
}

export function sessionToken(): string | null {
  return session()?.token ?? null;
}

export function logout(): void {
  removeKey(SESSION);
}
