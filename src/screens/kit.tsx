import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { currentLang, LangSwitch, useT } from '../core/i18n';

export function Page({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className="relative min-h-dvh overflow-x-hidden bg-[#070b1a] font-sans text-slate-100 antialiased selection:bg-amber-400/30">
      <div
        className="pointer-events-none fixed inset-0"
        aria-hidden
        style={{
          background:
            'radial-gradient(ellipse at 20% 0%, rgba(59,130,246,.18), transparent 55%), radial-gradient(ellipse at 90% 100%, rgba(245,158,11,.10), transparent 50%)',
        }}
      />
      <div className={`relative mx-auto w-full max-w-2xl px-4 pb-10 pt-4 sm:px-6 ${className}`}>{children}</div>
    </div>
  );
}

export function TopBar({ user, back, onLogout }: { user: string; back?: string; onLogout?: () => void }) {
  const t = useT();
  return (
    <header className="mb-5 flex items-center justify-between gap-3">
      {back ? (
        <a
          href={back}
          className="rounded-full bg-white/5 px-3 py-2 text-sm font-semibold text-slate-300 ring-1 ring-white/10 transition active:scale-95"
        >
          ← {t('Zpět', 'Back')}
        </a>
      ) : (
        <div className="text-lg font-black tracking-tight">
          Brain <span className="text-amber-400">Healing</span> Games
        </div>
      )}
      <div className="flex items-center gap-2">
        <span className="max-w-[9rem] truncate rounded-full bg-white/5 px-3 py-2 text-sm font-semibold ring-1 ring-white/10">
          👤 {user}
        </span>
        <LangSwitch />
        {onLogout && (
          <button
            type="button"
            onClick={onLogout}
            className="rounded-full px-3 py-2 text-xs font-semibold text-slate-400 transition hover:text-white active:scale-95"
          >
            {t('Odhlásit', 'Log out')}
          </button>
        )}
      </div>
    </header>
  );
}

export function PrimaryButton({
  children,
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode }) {
  return (
    <button
      type="button"
      className={`rounded-2xl bg-linear-to-r from-amber-400 to-orange-500 px-6 py-4 text-lg font-black text-slate-950 shadow-lg shadow-amber-900/40 transition hover:brightness-110 active:scale-[0.97] disabled:opacity-40 ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export interface LbRow {
  key: string;
  name: string;
  value: string;
  sub?: ReactNode;
  me?: boolean;
}

export function Leaderboard({ title, rows, empty }: { title: string; rows: LbRow[]; empty: string }) {
  return (
    <section className="rounded-3xl border border-white/10 bg-white/[0.04] p-4">
      <h2 className="mb-2 text-sm font-bold uppercase tracking-widest text-slate-400">{title}</h2>
      {rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500">{empty}</p>
      ) : (
        <ol className="divide-y divide-white/5 tabular-nums">
          {rows.map((r, i) => (
            <li
              key={r.key}
              className={`flex items-center gap-3 rounded-xl px-2 py-2 ${r.me ? 'bg-amber-400/10 ring-1 ring-amber-400/40' : ''}`}
            >
              <span className={`w-7 text-right text-sm font-black ${i < 3 ? 'text-amber-400' : 'text-slate-500'}`}>
                {i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold text-slate-100">{r.name}</span>
                {r.sub && <span className="block truncate text-[11px] text-slate-500">{r.sub}</span>}
              </span>
              <span className="font-black text-white">{r.value}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export const fmt = (n: number) => Math.round(n).toLocaleString(currentLang === 'cs' ? 'cs-CZ' : 'en-US');
