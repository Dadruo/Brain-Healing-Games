import { useEffect, useState, type ReactNode } from 'react';
import { href } from '../router';
import { fmt } from '../screens/kit';
import type { GameId } from '../core/games';
import { useT } from '../core/i18n';

/** Full-height, non-scrolling play surface sized for phones. */
export function PlaySurface({ children }: { children: ReactNode }) {
  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-[#070b1a] font-sans text-slate-100 antialiased select-none [touch-action:manipulation]">
      <div
        className="pointer-events-none absolute inset-0"
        aria-hidden
        style={{
          background:
            'radial-gradient(ellipse at 50% 40%, rgba(59,130,246,.16), transparent 60%), radial-gradient(ellipse at 50% 110%, rgba(245,158,11,.10), transparent 55%)',
        }}
      />
      <div className="relative mx-auto flex h-full w-full max-w-2xl flex-col px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))]">
        {children}
      </div>
    </div>
  );
}

export function HUD({
  game,
  level,
  score,
  extra,
  onQuit,
}: {
  game: GameId;
  level: number;
  score: number;
  extra?: ReactNode;
  onQuit: () => void;
}) {
  const t = useT();
  return (
    <div className="flex items-center justify-between gap-2">
      <a
        href={href.game(game)}
        onClick={onQuit}
        className="rounded-full bg-white/5 px-3 py-2 text-sm font-semibold text-slate-300 ring-1 ring-white/10 active:scale-95"
        aria-label={t('Ukončit hru', 'Quit game')}
      >
        ✕
      </a>
      <div className="flex items-center gap-2 tabular-nums">
        <span className="rounded-full bg-white/5 px-3 py-1.5 text-sm font-bold ring-1 ring-white/10">
          Level <span className="text-amber-400">{level}</span>
        </span>
        <span className="rounded-full bg-white/5 px-3 py-1.5 text-sm font-bold ring-1 ring-white/10">⭐ {fmt(score)}</span>
        {extra}
      </div>
    </div>
  );
}

export function GameOver({
  game,
  title,
  score,
  level,
  previousBest,
  onAgain,
  children,
}: {
  game: GameId;
  title: string;
  score: number;
  level: number;
  previousBest: number | null;
  onAgain: () => void;
  children?: ReactNode;
}) {
  const record = score > 0 && (previousBest === null || score > previousBest);
  const t = useT();
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center animate-fade-up">
      <div className="text-lg font-bold text-slate-300">{title}</div>
      {record && (
        <div className="rounded-full bg-amber-400 px-4 py-1 text-sm font-black text-slate-950 animate-pop-in">{t('🏆 Nový osobní rekord!', '🏆 New personal best!')}</div>
      )}
      <div>
        <div className="text-6xl font-black tabular-nums text-white">{fmt(score)}</div>
        <div className="mt-1 text-slate-400">
          {t('bodů · došel jsi do levelu', 'points · you reached level')} <span className="font-bold text-amber-400">{level}</span>
        </div>
        {!record && previousBest !== null && (
          <div className="mt-1 text-sm text-slate-500">{t('Tvůj rekord', 'Your best')}: {fmt(previousBest)}</div>
        )}
      </div>
      {children}
      <div className="flex w-full max-w-xs flex-col gap-2">
        <button
          type="button"
          onClick={onAgain}
          autoFocus
          className="rounded-2xl bg-linear-to-r from-amber-400 to-orange-500 py-4 text-lg font-black text-slate-950 shadow-lg shadow-amber-900/40 active:scale-[0.97]"
        >
          {t('Hrát znovu', 'Play again')}
        </button>
        <a href={href.game(game)} className="rounded-2xl bg-white/10 py-3 font-semibold text-white ring-1 ring-white/15 active:scale-[0.97]">
          {t('Žebříček', 'Leaderboard')}
        </a>
        <a href={href.home} className="py-2 text-sm font-semibold text-slate-400">
          {t('Hlavní stránka', 'Home')}
        </a>
      </div>
    </div>
  );
}

/** requestAnimationFrame clock, running only while `on`. */
export function useClock(on: boolean): number {
  const [now, setNow] = useState(() => performance.now());
  useEffect(() => {
    if (!on) return;
    let id = 0;
    const tick = () => {
      setNow(performance.now());
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [on]);
  return now;
}
