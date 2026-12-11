import { useEffect, useMemo, useRef, useState } from 'react';
import { GameOver, HUD, PlaySurface } from '../common';
import { useT } from '../../core/i18n';
import { Hearts, LevelIntro, LevelResult, multiplier, speedBonus, useRun } from '../run';

type Phase = 'intro' | 'play' | 'result';

function nbackLevel(L: number) {
  const n = 1 + Math.floor((L - 1) / 3);
  const tier = (L - 1) % 3;
  const speedUp = Math.min(500, Math.max(0, n - 3) * 100);
  return {
    n,
    trials: 18 + n,
    intervalMs: [2600, 2300, 2000][tier] - speedUp,
    showMs: 550,
  };
}

function makeSequence(n: number, trials: number): { seq: number[]; targets: boolean[] } {
  const seq: number[] = [];
  const targets: boolean[] = [];
  for (let i = 0; i < trials; i++) {
    if (i >= n && Math.random() < 0.3) {
      seq.push(seq[i - n]);
      targets.push(true);
    } else {
      let p: number;
      do p = Math.floor(Math.random() * 9);
      while (i >= n && p === seq[i - n]);
      seq.push(p);
      targets.push(false);
    }
  }
  return { seq, targets };
}

/** Czech instrumental: „před 1 krokem“, „před 2 kroky“. */
const stepsBack = (n: number, lang: 'cs' | 'en') =>
  lang === 'cs' ? (n === 1 ? '1 krokem' : `${n} kroky`) : n === 1 ? '1 step' : `${n} steps`;

export function NBackGame({ user }: { user: string }) {
  const run = useRun('nback', user);
  const cfg = useMemo(() => nbackLevel(run.level), [run.level]);
  const [phase, setPhase] = useState<Phase>('intro');
  const [data, setData] = useState<{ seq: number[]; targets: boolean[] }>({ seq: [], targets: [] });
  const [index, setIndex] = useState(-1);
  const [visible, setVisible] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'hit' | 'fa' | 'miss'; n: number } | null>(null);
  const responses = useRef<boolean[]>([]);
  const rts = useRef<number[]>([]);
  const shownAt = useRef(0);
  const tr = useT();
  const [stats, setStats] = useState({ hits: 0, misses: 0, fa: 0, cr: 0, acc: 0, passed: false, gained: 0, speed: 0 });

  const start = () => {
    setData(makeSequence(cfg.n, cfg.trials));
    responses.current = [];
    rts.current = [];
    setIndex(-1);
    setFeedback(null);
    setPhase('play');
  };

  // Drive the trials.
  useEffect(() => {
    if (phase !== 'play') return;
    let i = -1;
    let cancelled = false;
    const timers: number[] = [];
    const step = () => {
      if (cancelled) return;
      // Missed target on the trial that just ended?
      if (i >= 0 && data.targets[i] && !responses.current[i]) setFeedback((f) => ({ kind: 'miss', n: (f?.n ?? 0) + 1 }));
      i += 1;
      if (i >= data.seq.length) {
        finish();
        return;
      }
      setIndex(i);
      shownAt.current = performance.now();
      setVisible(true);
      timers.push(window.setTimeout(() => !cancelled && setVisible(false), cfg.showMs));
      timers.push(window.setTimeout(step, cfg.intervalMs));
    };
    timers.push(window.setTimeout(step, 800));
    return () => {
      cancelled = true;
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [phase, data]);

  const finish = () => {
    let hits = 0, misses = 0, fa = 0, cr = 0;
    for (let i = cfg.n; i < data.seq.length; i++) {
      const r = !!responses.current[i];
      if (data.targets[i]) r ? hits++ : misses++;
      else r ? fa++ : cr++;
    }
    const acc = (hits + cr) / Math.max(1, data.seq.length - cfg.n);
    const passed = acc >= 0.8;
    // Speed bonus: up to 10 per correct match, the quicker you react the more.
    const speed = passed
      ? data.targets.reduce((a, isT, i) => a + (isT && responses.current[i] ? speedBonus(rts.current[i] ?? cfg.intervalMs, cfg.intervalMs, 10) : 0), 0)
      : 0;
    const gained = Math.max(0, Math.round((hits * 20 + cr * 4 - fa * 10 + speed) * multiplier(run.level)));
    run.addScore(gained);
    setStats({ hits, misses, fa, cr, acc, passed, gained, speed });
    setPhase('result');
  };

  const press = () => {
    if (phase !== 'play' || index < 0 || responses.current[index]) return;
    responses.current[index] = true;
    rts.current[index] = performance.now() - shownAt.current;
    const kind = index >= cfg.n && data.targets[index] ? 'hit' : 'fa';
    setFeedback((f) => ({ kind, n: (f?.n ?? 0) + 1 }));
    if (kind === 'fa') navigator.vibrate?.(40);
  };

  useEffect(() => {
    if (phase !== 'play') return;
    const on = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        press();
      }
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  });

  useEffect(() => {
    if (!feedback) return;
    const id = window.setTimeout(() => setFeedback(null), 450);
    return () => window.clearTimeout(id);
  }, [feedback]);

  const onNext = () => {
    if (stats.passed) run.nextLevel();
    else if (run.loseLife()) return;
    setPhase('intro');
  };

  const fbClass =
    feedback?.kind === 'hit'
      ? 'from-emerald-400 to-emerald-500'
      : feedback?.kind === 'fa'
        ? 'from-rose-500 to-rose-600'
        : 'from-amber-400 to-orange-500';

  return (
    <PlaySurface>
      <HUD game="nback" level={run.level} score={run.score} extra={<Hearts lives={run.lives} max={run.startLives} />} onQuit={run.save} />

      {run.over ? (
        <GameOver
          game="nback"
          title={tr('💔 Došly životy', '💔 Out of lives')}
          score={run.score}
          level={run.level}
          previousBest={run.prevBest}
          onAgain={() => {
            run.restart();
            setPhase('intro');
          }}
        />
      ) : phase === 'intro' ? (
        <LevelIntro
          level={run.level}
          title={
            <>
              <span className="text-amber-400">{cfg.n}</span>-{tr('zpět', 'back')}
            </>
          }
          lines={[
            tr(
              `Klepni na SHODA, když se čtverec rozsvítí na stejném místě jako před ${stepsBack(cfg.n, 'cs')}.`,
              `Tap MATCH when a square lights up in the same place as ${stepsBack(cfg.n, 'en')} ago.`,
            ),
            tr(
              `⏱ nový čtverec každých ${(cfg.intervalMs / 1000).toFixed(1)} s · ${cfg.trials} kroků`,
              `⏱ a new square every ${(cfg.intervalMs / 1000).toFixed(1)} s · ${cfg.trials} steps`,
            ),
            tr('⚡ Rychlá reakce na shodu = bonus', '⚡ Quick reaction to a match = bonus'),
            tr('Pro postup potřebuješ aspoň 80 % správně', 'You need at least 80 % correct to move on'),
          ]}
          onStart={start}
        />
      ) : phase === 'result' ? (
        <LevelResult
          passed={stats.passed}
          level={run.level}
          livesLeft={run.lives}
          rows={[
            [tr('Trefené shody', 'Matches hit'), String(stats.hits)],
            [tr('Propásnuté shody', 'Matches missed'), String(stats.misses)],
            [tr('Falešné klepnutí', 'False taps'), String(stats.fa)],
            [tr('Přesnost (limit 80 %)', 'Accuracy (limit 80 %)'), `${Math.round(stats.acc * 100)} %`],
            ...(stats.passed ? ([[tr('⚡ Rychlostní bonus', '⚡ Speed bonus'), `+${stats.speed}`]] as [string, string][]) : []),
          ]}
          gained={stats.gained}
          onNext={onNext}
        />
      ) : (
        <>
          <div className="mt-4 text-center">
            <div className="text-2xl font-black">
              {tr('Shoda s polohou před', 'Same place as')} <span className="text-amber-400">{stepsBack(cfg.n, tr.lang)}</span>
              {tr('?', ' ago?')}
            </div>
            <div className="mt-1 text-sm tabular-nums text-slate-400">
              {tr('Krok', 'Step')} {Math.max(0, index + 1)} / {data.seq.length}
            </div>
          </div>
          <div className="flex flex-1 items-center justify-center">
            <div className="grid aspect-square w-[min(100%,calc(100dvh-320px))] grid-cols-3 gap-2.5">
              {Array.from({ length: 9 }, (_, i) => (
                <div
                  key={i}
                  className={`rounded-2xl transition-colors duration-100 ${
                    visible && data.seq[index] === i ? 'bg-amber-400 shadow-[0_0_30px_rgba(251,191,36,.7)]' : 'bg-slate-700/50 ring-1 ring-white/10'
                  }`}
                />
              ))}
            </div>
          </div>
          <div className="mb-1 h-6 text-center text-sm font-bold">
            {feedback?.kind === 'hit' && <span className="text-emerald-400">{tr('Správně ✓', 'Correct ✓')}</span>}
            {feedback?.kind === 'fa' && <span className="text-rose-400">{tr('Nebyla to shoda', 'Not a match')}</span>}
            {feedback?.kind === 'miss' && <span className="text-amber-300">{tr('Propásnutá shoda', 'Missed match')}</span>}
          </div>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              press();
            }}
            disabled={index < cfg.n}
            className={`w-full rounded-2xl bg-linear-to-r py-6 text-2xl font-black text-slate-950 shadow-lg transition active:scale-[0.98] disabled:opacity-30 ${fbClass}`}
            style={{ touchAction: 'none' }}
          >
            {tr('SHODA', 'MATCH')}
          </button>
        </>
      )}
    </PlaySurface>
  );
}
