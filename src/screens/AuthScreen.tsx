import { useState, type FormEvent } from 'react';
import { login, MIN_PASSWORD, register } from '../core/auth';
import { randomPassword, randomUsername } from '../core/names';
import { Page, PrimaryButton } from './kit';

type Mode = 'login' | 'register';

export function AuthScreen({ onDone }: { onDone: (name: string) => void }) {
  const [mode, setMode] = useState<Mode>('login');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    const r = mode === 'login' ? await login(name, password) : await register(name, password);
    setBusy(false);
    if (r.ok) onDone(r.name);
    else setError(r.error);
  };

  const genPassword = () => {
    setPassword(randomPassword());
    setShow(true);
    setCopied(false);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${name}\n${password}`);
      setCopied(true);
    } catch {
      /* clipboard blocked */
    }
  };

  const input =
    'min-w-0 flex-1 rounded-xl bg-white/5 px-4 py-3.5 text-base text-white ring-1 ring-white/10 outline-none placeholder:text-slate-600 focus:ring-2 focus:ring-amber-400/70';
  const genBtn =
    'shrink-0 rounded-xl bg-white/10 px-3.5 text-xl ring-1 ring-white/15 transition active:scale-90 hover:bg-white/15';

  return (
    <Page className="flex min-h-dvh max-w-md flex-col justify-center">
      <div className="text-center">
        <div className="emoji text-6xl">🧠</div>
        <h1 className="mt-3 text-3xl font-black tracking-tight">
          Brain <span className="text-amber-400">Healing</span> Games
        </h1>
        <p className="mt-2 text-slate-400">Trénuj pozornost a paměť. Překonej sebe i ostatní.</p>
      </div>

      <div className="mt-8 grid grid-cols-2 rounded-2xl bg-white/5 p-1 ring-1 ring-white/10">
        {(['login', 'register'] as Mode[]).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => {
              setMode(m);
              setError('');
            }}
            className={`rounded-xl py-2.5 text-sm font-bold transition ${
              mode === m ? 'bg-amber-400 text-slate-950' : 'text-slate-400'
            }`}
          >
            {m === 'login' ? 'Přihlásit se' : 'Vytvořit účet'}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="mt-5 flex flex-col gap-3">
        <label className="block">
          <span className="mb-1 block text-xs font-semibold uppercase tracking-widest text-slate-500">Jméno</span>
          <div className="flex gap-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={20}
              autoComplete="username"
              autoCapitalize="off"
              placeholder="např. BystrýSokol42"
              className={input}
            />
            {mode === 'register' && (
              <button type="button" onClick={() => setName(randomUsername())} className={genBtn} aria-label="Náhodné jméno" title="Náhodné jméno">
                🎲
              </button>
            )}
          </div>
        </label>

        <label className="block">
          <span className="mb-1 block text-xs font-semibold uppercase tracking-widest text-slate-500">Heslo</span>
          <div className="flex gap-2">
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type={show ? 'text' : 'password'}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              placeholder={mode === 'register' ? `aspoň ${MIN_PASSWORD} znaků` : ''}
              className={`${input} font-mono`}
            />
            <button type="button" onClick={() => setShow((s) => !s)} className={genBtn} aria-label={show ? 'Skrýt heslo' : 'Ukázat heslo'}>
              {show ? '🙈' : '👁️'}
            </button>
            {mode === 'register' && (
              <button type="button" onClick={genPassword} className={genBtn} aria-label="Náhodné heslo" title="Náhodné heslo">
                🎲
              </button>
            )}
          </div>
        </label>

        {mode === 'register' && name && password && (
          <button type="button" onClick={copy} className="self-start text-sm font-semibold text-amber-300 underline-offset-4 hover:underline">
            {copied ? '✓ Zkopírováno – ulož si to' : '📋 Zkopírovat jméno a heslo'}
          </button>
        )}

        {error && <p className="rounded-xl bg-rose-500/10 px-4 py-2.5 text-sm text-rose-300 ring-1 ring-rose-500/30">{error}</p>}

        <PrimaryButton type="submit" disabled={busy || !name || !password} className="mt-2">
          {busy ? '…' : mode === 'login' ? 'Přihlásit se' : 'Vytvořit účet a hrát'}
        </PrimaryButton>
      </form>

      <p className="mt-6 text-center text-[11px] leading-relaxed text-slate-500">
        Zatím se účet i výsledky ukládají jen v tomto zařízení. Heslo se nikde neukládá v čitelné podobě.
      </p>
    </Page>
  );
}
