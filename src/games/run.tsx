import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { GameId } from '../core/games';
import { useT } from '../core/i18n';
import { OnlineRun, personalBest, saveRun } from '../core/scores';
import { markPlayedToday } from '../core/streak';
import { fmt } from '../screens/kit';

/**
 * Speed bonus: the full `max` when solved instantly, falling linearly to 0
 * at the target time. Nothing when slower than the target.
 */
export const speedBonus = (elapsedMs: number, targetMs: number, max: number) =>
  Math.round(max * Math.max(0, Math.min(1, 1 - elapsedMs / targetMs)));

export const multiplier = (level: number) => Math.round((1 + 0.15 * (level - 1)) * 100) / 100;

/**
 * Shared run state for endless-level games with lives:
 * level, score, lives, saving the run once (on game over or leaving).
 */
export function useRun(game: GameId, user: string, startLives = 3) {
  const [level, setLevel] = useState(1);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(startLives);
  const [over, setOver] = useState(false);
  const [prevBest] = useState(() => personalBest(game, user)?.score ?? null);
  const saved = useRef(false);
  const live = useRef({ score, level });
  live.current = { score, level };

  // Online: one server run per attempt; report the score after every change.
  const [online] = useState(() => new OnlineRun(game));
  const [attempt, setAttempt] = useState(0);
  useEffect(() => online.begin(), [online, attempt]);
  useEffect(() => online.report(score, level), [online, score, level]);

  const save = useCallback(() => {
    const { score: s, level: l } = live.current;
    if (saved.current || s <= 0) return;
    saved.current = true;
    saveRun({ game, user, score: s, level: l });
    markPlayedToday();
  }, [game, user]);

  // Leaving the page mid-run still records the score.
  useEffect(() => () => save(), [save]);

  return {
    level,
    score,
    lives,
    startLives,
    over,
    prevBest,
    addScore: (n: number) => setScore((s) => s + Math.max(0, Math.round(n))),
    nextLevel: () => setLevel((l) => l + 1),
    /** Returns true when that was the last life. */
    loseLife: () => {
      const left = lives - 1;
      setLives(left);
      if (left <= 0) {
        live.current = { score, level };
        save();
        setOver(true);
        return true;
      }
      return false;
    },
    restart: () => {
      saved.current = false;
      setScore(0);
      setLevel(1);
      setLives(startLives);
      setOver(false);
      setAttempt((a) => a + 1);
    },
    save,
  };
}

export function Hearts({ lives, max }: { lives: number; max: number }) {
  const t = useT();
  return (
    <span className="rounded-full bg-white/5 px-3 py-1.5 text-sm ring-1 ring-white/10" aria-label={`${t('Životy', 'Lives')}: ${lives}`}>
      {Array.from({ length: max }, (_, i) => (i < lives ? '❤️' : '🖤')).join('')}
    </span>
  );
}

export function ActionButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      autoFocus
      className="w-full max-w-xs rounded-2xl bg-linear-to-r from-amber-400 to-orange-500 py-4 text-xl font-black text-slate-950 shadow-lg shadow-amber-900/40 active:scale-[0.97]"
    >
      {children}
    </button>
  );
}

export function LevelIntro({
  level,
  title,
  lines,
  onStart,
}: {
  level: number;
  title: ReactNode;
  lines: ReactNode[];
  onStart: () => void;
}) {
  const t = useT();
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center animate-fade-up">
      <div className="text-sm font-bold uppercase tracking-widest text-slate-400">Level {level}</div>
      <div className="text-3xl font-black leading-tight">{title}</div>
      <ul className="space-y-1 text-slate-400">
        {lines.map((l, i) => (
          <li key={i}>{l}</li>
        ))}
        <li>✖ {t('body', 'points')} ×{multiplier(level)}</li>
      </ul>
      <ActionButton onClick={onStart}>{level === 1 ? 'Start' : t('Pokračovat', 'Continue')}</ActionButton>
    </div>
  );
}

export function LevelResult({
  passed,
  level,
  livesLeft,
  rows,
  gained,
  onNext,
}: {
  passed: boolean;
  level: number;
  livesLeft: number;
  rows: [string, string][];
  gained: number;
  onNext: () => void;
}) {
  const t = useT();
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center animate-fade-up">
      <div className={`text-3xl font-black ${passed ? 'text-emerald-400' : 'text-rose-400'}`}>
        {passed ? `Level ${level} ✓` : livesLeft > 1 ? t('Ztrácíš život 💔', 'You lose a life 💔') : t('Poslední život pryč 💔', 'Last life gone 💔')}
      </div>
      <div className="w-full max-w-xs space-y-1 rounded-2xl bg-white/5 p-4 text-sm tabular-nums ring-1 ring-white/10">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between text-slate-300">
            <span>{k}</span>
            <span>{v}</span>
          </div>
        ))}
        <div className="flex justify-between border-t border-white/10 pt-1 text-base font-black text-amber-300">
          <span>{t('Body', 'Points')} ×{multiplier(level)}</span>
          <span>+{fmt(gained)}</span>
        </div>
      </div>
      <ActionButton onClick={onNext}>{passed ? t('Další level →', 'Next level →') : livesLeft > 1 ? t('Zkusit znovu', 'Try again') : t('Výsledek', 'Result')}</ActionButton>
    </div>
  );
}

export const sleep = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));
export const rnd = (lo: number, hi: number) => lo + Math.floor(Math.random() * (hi - lo + 1));
export function shuffled<T>(a: readonly T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}
