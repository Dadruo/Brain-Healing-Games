// ─────────────────────────────────────────────────────────────
// Accounts – LOCAL ONLY for now (this device's localStorage).
// Passwords are never stored: only a salted PBKDF2-SHA256 hash.
// When the database is connected, this module is the one to swap.
// ─────────────────────────────────────────────────────────────
import { readJSON, removeKey, writeJSON } from './storage';

interface StoredUser {
  name: string;
  salt: string;
  hash: string;
  created: string;
}

const USERS = 'bhg_users';
const SESSION = 'bhg_session';
const ITERATIONS = 150_000;

export const USERNAME_RE = /^[\p{L}\p{N}][\p{L}\p{N}_.-]{2,19}$/u;
export const MIN_PASSWORD = 8;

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
const same = (a: string, b: string) => a.toLocaleLowerCase('cs') === b.toLocaleLowerCase('cs');

export type AuthResult = { ok: true; name: string } | { ok: false; error: string };

export async function register(rawName: string, password: string): Promise<AuthResult> {
  const name = norm(rawName);
  if (!USERNAME_RE.test(name)) return { ok: false, error: 'Jméno: 3–20 znaků, písmena, číslice, _ . -' };
  if (password.length < MIN_PASSWORD) return { ok: false, error: `Heslo musí mít aspoň ${MIN_PASSWORD} znaků.` };
  const list = users();
  if (list.some((u) => same(u.name, name))) return { ok: false, error: 'Tohle jméno už někdo má.' };
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await hashPassword(password, salt);
  writeJSON(USERS, [...list, { name, salt: b64(salt), hash, created: new Date().toISOString() }]);
  writeJSON(SESSION, name);
  return { ok: true, name };
}

export async function login(rawName: string, password: string): Promise<AuthResult> {
  const name = norm(rawName);
  const user = users().find((u) => same(u.name, name));
  // Same message for "no such user" and "wrong password".
  const fail: AuthResult = { ok: false, error: 'Špatné jméno nebo heslo.' };
  if (!user) return fail;
  const hash = await hashPassword(password, unb64(user.salt));
  if (hash !== user.hash) return fail;
  writeJSON(SESSION, user.name);
  return { ok: true, name: user.name };
}

export function currentUser(): string | null {
  const s = readJSON<unknown>(SESSION, null);
  return typeof s === 'string' && users().some((u) => u.name === s) ? s : null;
}

export function logout(): void {
  removeKey(SESSION);
}
