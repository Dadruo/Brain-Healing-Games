import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { OnlineRun, personalBest, saveRun } from '../../core/scores';
import { markPlayedToday } from '../../core/streak';
import { fmt } from '../../screens/kit';
import { useT } from '../../core/i18n';
import { GameOver, HUD, PlaySurface, useClock } from '../common';
import { buildRingBoard, levelPoints, ringLevel, WRONG_PENALTY_MS, type LevelPoints, type RingCell } from './levels';

type Phase = 'intro' | 'play' | 'cleared' | 'over';

export function RingGame({ user }: { user: string }) {
  const [level, setLevel] = useState(1);
  const [phase, setPhase] = useState<Phase>('intro');
  const [score, setScore] = useState(0);
  const [board, setBoard] = useState<{ id: number; cells: RingCell[]; rings: number }>({ id: 0, cells: [], rings: 0 });
  const [next, setNext] = useState(1);
  const [errors, setErrors] = useState(0);
  const [penaltyMs, setPenaltyMs] = useState(0);
  const [wrong, setWrong] = useState<{ value: number; n: number } | null>(null);
  const [cleared, setCleared] = useState<LevelPoints | null>(null);
  const [prevBest] = useState(() => personalBest('ring', user)?.score ?? null);
  const startAt = useRef(0);
  const saved = useRef(false);
  const [online] = useState(() => new OnlineRun('ring'));
  const [attemptNo, setAttemptNo] = useState(0);
  useEffect(() => online.begin(), [online, attemptNo]);
  useEffect(() => online.report(score, level), [online, score, level]);

  const lv = useMemo(() => ringLevel(level), [level]);
  const t = useT();
  const now = useClock(phase === 'play');
  const timeLeft = phase === 'play' ? lv.timeLimitMs - (now - startAt.current) - penaltyMs : lv.timeLimitMs;

  const finishRun = useCallback(
    (finalScore: number, reached: number) => {
      if (saved.current || finalScore <= 0) return;
      saved.current = true;
      saveRun({ game: 'ring', user, score: finalScore, level: reached });
      markPlayedToday();
    },
    [user],
  );

  const startLevel = () => {
    setBoard((b) => ({ id: b.id + 1, ...buildRingBoard(lv) }));
    setNext(1);
    setErrors(0);
    setPenaltyMs(0);
    setWrong(null);
    startAt.current = performance.now();
    setPhase('play');
  };

  // Time over → game over.
  useEffect(() => {
    if (phase === 'play' && timeLeft <= 0) {
      setPhase('over');
      finishRun(score, level);
    }
  }, [phase, timeLeft, score, level, finishRun]);

  // Save progress if the player leaves mid-run.
  const scoreRef = useRef(score);
  scoreRef.current = score;
  const levelRef = useRef(level);
  levelRef.current = level;
  useEffect(() => () => finishRun(scoreRef.current, levelRef.current), [finishRun]);

  const tap = (value: number) => {
    if (phase !== 'play' || value < next) return;
    if (value !== next) {
      setErrors((e) => e + 1);
      setPenaltyMs((p) => p + WRONG_PENALTY_MS);
      setWrong((w) => ({ value, n: (w?.n ?? 0) + 1 }));
      navigator.vibrate?.(40);
      return;
    }
    if (value === lv.target) {
      const pts = levelPoints(lv, timeLeft, errors);
      setScore((s) => s + pts.total);
      setCleared(pts);
      setNext(value + 1);
      setPhase('cleared');
    } else {
      setNext(value + 1);
    }
  };

  useEffect(() => {
    if (!wrong) return;
    const id = window.setTimeout(() => setWrong(null), 400);
    return () => window.clearTimeout(id);
  }, [wrong]);

  const restart = () => {
    saved.current = false;
    setAttemptNo((n) => n + 1);
    setScore(0);
    setLevel(1);
    setPhase('intro');
  };

  const timeFrac = Math.max(0, Math.min(1, timeLeft / lv.timeLimitMs));

  return (
    <PlaySurface>
      <HUD game="ring" level={level} score={score} onQuit={() => finishRun(score, level)} />

      {phase === 'intro' && (
        <Card>
          <div className="text-sm font-bold uppercase tracking-widest text-slate-400">Level {level}</div>
          <div className="text-4xl font-black">
            {t('Najdi', 'Find')} <span className="text-amber-400">1</span> → <span className="text-amber-400">{lv.target}</span>
          </div>
          <ul className="space-y-1 text-slate-400">
            <li>⏱ limit {lv.timeLimitMs / 1000} s</li>
            <li>⚡ {t('rychlostní bonus za každou ušetřenou sekundu', 'speed bonus for every second you save')}</li>
            {lv.total > lv.target && <li>🪤 {t(`${lv.total - lv.target} návnad (čísla nad ${lv.target})`, `${lv.total - lv.target} decoys (numbers above ${lv.target})`)}</li>}
            {lv.speed > 0 && <li>🌀 {t('kruhy se točí', 'the rings spin')}</li>}
            {lv.tilt && <li>↻ {t('čísla jsou natočená', 'numbers are tilted')}</li>}
          </ul>
          <BigButton onClick={startLevel}>{level === 1 ? 'Start' : t('Pokračovat', 'Continue')}</BigButton>
        </Card>
      )}

      {(phase === 'play' || phase === 'cleared') && (
        <>
          <div className="mt-3 flex items-end justify-between px-1 tabular-nums">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">{t('Čas', 'Time')}</div>
              <div className={`text-3xl font-black ${timeFrac < 0.25 ? 'text-rose-400' : 'text-white'}`}>
                {(Math.max(0, timeLeft) / 1000).toFixed(1)}
              </div>
            </div>
            <div className="text-center">
              <div className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">{t('Hledej', 'Find')}</div>
              <div className="text-5xl font-black leading-none text-amber-400">{Math.min(next, lv.target)}</div>
            </div>
            <div className="text-right">
              <div className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">{t('Zbývá', 'Left')}</div>
              <div className="text-3xl font-black text-white">{lv.target - next + 1}</div>
            </div>
          </div>

          <div className="relative flex flex-1 items-center justify-center">
            <Board
              key={board.id}
              cells={board.cells}
              rings={board.rings}
              speed={lv.speed}
              next={next}
              target={lv.target}
              total={lv.total}
              wrong={wrong}
              timeFrac={timeFrac}
              paused={phase !== 'play'}
              onTap={tap}
            />
            {phase === 'cleared' && cleared && (
              <div className="absolute inset-0 z-10 grid place-items-center bg-[#070b1a]/70 backdrop-blur-sm animate-fade-up">
                <div className="flex w-full max-w-xs flex-col items-center gap-3 text-center">
                  <div className="text-3xl font-black text-emerald-400">Level {level} ✓</div>
                  <div className="w-full space-y-1 rounded-2xl bg-white/5 p-4 text-sm tabular-nums ring-1 ring-white/10">
                    <Row k={t('Čísla', 'Numbers')} v={`+${cleared.base}`} />
                    <Row k={t('⚡ Rychlostní bonus', '⚡ Speed bonus')} v={`+${cleared.timeBonus}`} />
                    {cleared.perfect > 0 && <Row k={t('Bez chyby', 'No mistakes')} v={`+${cleared.perfect}`} />}
                    <Row k={t('Násobič levelu', 'Level multiplier')} v={`×${cleared.multiplier}`} />
                    <div className="border-t border-white/10 pt-1">
                      <Row k={t('Celkem', 'Total')} v={`+${fmt(cleared.total)}`} strong />
                    </div>
                  </div>
                  <BigButton
                    onClick={() => {
                      setLevel((l) => l + 1);
                      setPhase('intro');
                    }}
                  >
                    {t('Další level →', 'Next level →')}
                  </BigButton>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {phase === 'over' && (
        <GameOver game="ring" title={t('⏱ Čas vypršel', '⏱ Time is up')} score={score} level={level} previousBest={prevBest} onAgain={restart} />
      )}
    </PlaySurface>
  );
}

function Board({
  cells,
  rings,
  speed,
  next,
  target,
  total,
  wrong,
  timeFrac,
  paused,
  onTap,
}: {
  cells: RingCell[];
  rings: number;
  speed: number;
  next: number;
  target: number;
  total: number;
  wrong: { value: number; n: number } | null;
  timeFrac: number;
  paused: boolean;
  onTap: (v: number) => void;
}) {
  const size = total <= 30 ? 10 : total <= 55 ? 8.6 : 7.4; // tap target, % of board
  const font = total <= 30 ? 5.2 : total <= 55 ? 4.4 : 3.8;
  const C = 2 * Math.PI * 48.5;
  const low = timeFrac < 0.25;

  return (
    <div
      className={`relative aspect-square w-[min(100%,calc(100dvh-190px))] [container-type:inline-size] ${paused ? 'bhg-paused' : ''}`}
    >
      {/* time arc */}
      <svg className="pointer-events-none absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 100 100" aria-hidden>
        <circle cx="50" cy="50" r="48.5" fill="none" stroke="rgba(255,255,255,.07)" strokeWidth="0.8" />
        <circle
          cx="50"
          cy="50"
          r="48.5"
          fill="none"
          stroke={low ? '#fb7185' : '#fbbf24'}
          strokeWidth="1.1"
          strokeLinecap="round"
          strokeDasharray={`${C * timeFrac} ${C}`}
          style={{ filter: `drop-shadow(0 0 1.4px ${low ? '#f43f5e' : '#f59e0b'})` }}
        />
      </svg>

      {Array.from({ length: rings }, (_, ring) => {
        const deg = speed * (0.75 + 0.2 * ring);
        const period = deg > 0 ? 360 / deg : 0;
        const dir = ring % 2 === 0 ? 'normal' : 'reverse';
        const spin = period ? `bhg-spin ${period}s linear infinite ${dir}` : undefined;
        const counter = period ? `bhg-spin ${period}s linear infinite ${dir === 'normal' ? 'reverse' : 'normal'}` : undefined;
        return (
          <div key={ring} className="pointer-events-none absolute inset-0" style={{ animation: spin }}>
            {cells
              .filter((c) => c.ring === ring)
              .map((c) => {
                const found = c.value < next && c.value <= target;
                const isWrong = wrong?.value === c.value;
                return (
                  <button
                    key={c.value}
                    type="button"
                    aria-label={String(c.value)}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      onTap(c.value);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onTap(c.value);
                      }
                    }}
                    className="pointer-events-auto absolute grid place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
                    style={{
                      left: `${c.x}%`,
                      top: `${c.y}%`,
                      width: `${size}cqw`,
                      height: `${size}cqw`,
                      transform: 'translate(-50%, -50%)',
                      touchAction: 'none',
                    }}
                  >
                    <span className="grid h-full w-full place-items-center" style={{ animation: counter }}>
                      <span
                        key={isWrong ? `w${wrong?.n}` : found ? 'f' : 'n'}
                        className={`grid h-full w-full place-items-center rounded-full font-extrabold tabular-nums transition-colors ${
                          found
                            ? 'bhg-confirm text-amber-300/70 ring-2 ring-amber-400/80 bg-amber-400/10'
                            : isWrong
                              ? 'animate-shake text-rose-400 ring-2 ring-rose-500/80'
                              : 'text-slate-100'
                        }`}
                        style={{ fontSize: `${font}cqw`, transform: c.tilt ? `rotate(${c.tilt}deg)` : undefined }}
                      >
                        {c.value}
                      </span>
                    </span>
                  </button>
                );
              })}
          </div>
        );
      })}
    </div>
  );
}

function Card({ children }: { children: ReactNode }) {
  return <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center animate-fade-up">{children}</div>;
}

function BigButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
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

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between ${strong ? 'text-base font-black text-amber-300' : 'text-slate-300'}`}>
      <span>{k}</span>
      <span>{v}</span>
    </div>
  );
}
