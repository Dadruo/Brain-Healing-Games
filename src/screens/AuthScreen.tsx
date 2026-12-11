import { useState, type FormEvent } from 'react';
import { login, MIN_PASSWORD, register, type AuthError } from '../core/auth';
import { LangSwitch, useT } from '../core/i18n';
import { onlineEnabled } from '../online/api';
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
  const t = useT();

  const errorText = (e: AuthError) =>
    ({
      bad_name: t('Jméno: 3–20 znaků, písmena, číslice, _ . -', 'Name: 3–20 characters, letters, digits, _ . -'),
      short_password: t(`Heslo musí mít aspoň ${MIN_PASSWORD} znaků.`, `Password must have at least ${MIN_PASSWORD} characters.`),
      taken: t('Tohle jméno už někdo má.', 'This name is already taken.'),
      wrong: t('Špatné jméno nebo heslo.', 'Wrong name or password.'),
      locked: t('Moc špatných pokusů. Zkus to za 15 minut.', 'Too many wrong attempts. Try again in 15 minutes.'),
      network: t('Server teď neodpovídá. Zkus to znovu.', 'The server is not responding. Try again.'),
      busy: t('Server je vytížený. Zkus to za chvíli.', 'The server is busy. Try again shortly.'),
    })[e];

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    const r = mode === 'login' ? await login(name, password) : await register(name, password);
    setBusy(false);
    if (r.ok) onDone(r.name);
    else setError(errorText(r.error));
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
      <LangSwitch className="absolute right-4 top-4" />
      <div className="text-center">
        <div className="emoji text-6xl">🧠</div>
        <h1 className="mt-3 text-3xl font-black tracking-tight">
          Brain <span className="text-amber-400">Healing</span> Games
        </h1>
        <p className="mt-2 text-slate-400">{t('Trénuj pozornost a paměť. Překonej sebe i ostatní.', 'Train your attention and memory. Beat yourself and others.')}</p>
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
            {m === 'login' ? t('Přihlásit se', 'Log in') : t('Vytvořit účet', 'Create account')}
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="mt-5 flex flex-col gap-3">
        <label className="block">
          <span className="mb-1 block text-xs font-semibold uppercase tracking-widest text-slate-500">{t('Jméno', 'Name')}</span>
          <div className="flex gap-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={20}
              autoComplete="username"
              autoCapitalize="off"
              placeholder={t('např. BystrýSokol42', 'e.g. SwiftFalcon42')}
              className={input}
            />
            {mode === 'register' && (
              <button type="button" onClick={() => setName(randomUsername(t.lang))} className={genBtn} aria-label={t('Náhodné jméno', 'Random name')} title={t('Náhodné jméno', 'Random name')}>
                🎲
              </button>
            )}
          </div>
        </label>

        <label className="block">
          <span className="mb-1 block text-xs font-semibold uppercase tracking-widest text-slate-500">{t('Heslo', 'Password')}</span>
          <div className="flex gap-2">
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type={show ? 'text' : 'password'}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              placeholder={mode === 'register' ? t(`aspoň ${MIN_PASSWORD} znaků`, `at least ${MIN_PASSWORD} characters`) : ''}
              className={`${input} font-mono`}
            />
            <button type="button" onClick={() => setShow((s) => !s)} className={genBtn} aria-label={show ? t('Skrýt heslo', 'Hide password') : t('Ukázat heslo', 'Show password')}>
              {show ? '🙈' : '👁️'}
            </button>
            {mode === 'register' && (
              <button type="button" onClick={genPassword} className={genBtn} aria-label={t('Náhodné heslo', 'Random password')} title={t('Náhodné heslo', 'Random password')}>
                🎲
              </button>
            )}
          </div>
        </label>

        {mode === 'register' && name && password && (
          <button type="button" onClick={copy} className="self-start text-sm font-semibold text-amber-300 underline-offset-4 hover:underline">
            {copied ? t('✓ Zkopírováno – ulož si to', '✓ Copied – keep it safe') : t('📋 Zkopírovat jméno a heslo', '📋 Copy name and password')}
          </button>
        )}

        {error && <p className="rounded-xl bg-rose-500/10 px-4 py-2.5 text-sm text-rose-300 ring-1 ring-rose-500/30">{error}</p>}

        <PrimaryButton type="submit" disabled={busy || !name || !password} className="mt-2">
          {busy ? '…' : mode === 'login' ? t('Přihlásit se', 'Log in') : t('Vytvořit účet a hrát', 'Create account and play')}
        </PrimaryButton>
      </form>

      <p className="mt-6 text-center text-[11px] leading-relaxed text-slate-500">
        {onlineEnabled
          ? t(
              'Heslo nikdy neopustí tvůj prohlížeč v čitelné podobě. Ukládáme jen jméno a výsledky.',
              'Your password never leaves your browser in readable form. We store only your name and scores.',
            )
          : t(
              'Zatím se účet i výsledky ukládají jen v tomto zařízení. Heslo se nikde neukládá v čitelné podobě.',
              'For now your account and scores are stored only on this device. Your password is never stored in readable form.',
            )}
      </p>
    </Page>
  );
}
