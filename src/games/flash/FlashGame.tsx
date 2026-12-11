import { useEffect, useMemo, useRef, useState } from 'react';
import { GameOver, HUD, PlaySurface } from '../common';
import { useT } from '../../core/i18n';
import { Hearts, LevelIntro, LevelResult, multiplier, rnd, shuffled, speedBonus, useRun } from '../run';

type Phase = 'intro' | 'fix' | 'stim' | 'mask' | 'q1' | 'q2' | 'feedback' | 'result';

const TRIALS = 5;
const PASS = 4;
const CENTER = ['🚗', '🚚'] as const;
const DIRS = 8;
const RADII = [0.36, 0.64, 0.92];
const R = 44; // % of board

function flashLevel(L: number) {
  return {
    displayMs: Math.max(30, Math.round(500 * Math.pow(0.8, L - 1))),
    distractors: L < 4 ? 0 : Math.min(21, (L - 3) * 3),
  };
}

const slotPos = (dir: number, ring: number) => {
  const a = (dir / DIRS) * Math.PI * 2 - Math.PI / 2;
  return { x: 50 + Math.cos(a) * R * RADII[ring], y: 50 + Math.sin(a) * R * RADII[ring] };
};

interface Trial {
  center: 0 | 1;
  dir: number;
  distractors: { dir: number; ring: number }[];
}

function makeTrial(n: number): Trial {
  const dir = rnd(0, DIRS - 1);
  const slots = [];
  for (let d = 0; d < DIRS; d++) for (let r = 0; r < RADII.length; r++) if (!(d === dir && r === 2)) slots.push({ dir: d, ring: r });
  return { center: Math.random() < 0.5 ? 0 : 1, dir, distractors: shuffled(slots).slice(0, n) };
}

const MASK = Array.from({ length: 70 }, () => ({ x: Math.random() * 100, y: Math.random() * 100, c: '▲■●◆✚'[rnd(0, 4)], r: rnd(0, 359) }));

export function FlashGame({ user }: { user: string }) {
  const run = useRun('flash', user);
  const cfg = useMemo(() => flashLevel(run.level), [run.level]);
  const [phase, setPhase] = useState<Phase>('intro');
  const [trial, setTrial] = useState<Trial | null>(null);
  const [n, setN] = useState(0);
  const [centerAns, setCenterAns] = useState<number | null>(null);
  const [lastOk, setLastOk] = useState<{ center: boolean; dir: boolean } | null>(null);
  const tally = useRef({ both: 0, partial: 0, speed: 0 });
  const [result, setResult] = useState({ both: 0, partial: 0, speed: 0, passed: false, gained: 0 });
  const askedAt = useRef(0);
  const tr = useT();

  const begin = (i: number) => {
    setN(i);
    setTrial(makeTrial(cfg.distractors));
    setCenterAns(null);
    setLastOk(null);
    setPhase('fix');
  };

  const start = () => {
    tally.current = { both: 0, partial: 0, speed: 0 };
    begin(0);
  };

  // fix → stim → mask → q1
  useEffect(() => {
    const next: Partial<Record<Phase, [Phase, number]>> = {
      fix: ['stim', 700],
      stim: ['mask', cfg.displayMs],
      mask: ['q1', 400],
    };
    const step = next[phase];
    if (!step) return;
    const id = window.setTimeout(() => {
      if (step[0] === 'q1') askedAt.current = performance.now();
      setPhase(step[0]);
    }, step[1]);
    return () => window.clearTimeout(id);
  }, [phase, cfg.displayMs]);

  const chooseDir = (d: number) => {
    if (phase !== 'q2' || !trial) return;
    const ok = { center: centerAns === trial.center, dir: d === trial.dir };
    if (ok.center && ok.dir) {
      tally.current.both += 1;
      // Speed bonus: up to 15 when both answers come within 4 s.
      tally.current.speed += speedBonus(performance.now() - askedAt.current, 4000, 15);
    }
    else if (ok.center || ok.dir) tally.current.partial += 1;
    setLastOk(ok);
    setPhase('feedback');
    window.setTimeout(() => {
      if (n + 1 < TRIALS) begin(n + 1);
      else {
        const t = tally.current;
        const passed = t.both >= PASS;
        const speed = passed ? t.speed : 0;
        const gained = Math.round((t.both * 40 + t.partial * 10 + speed) * multiplier(run.level));
        run.addScore(gained);
        setResult({ ...t, speed, passed, gained });
        setPhase('result');
      }
    }, 900);
  };

  const onNext = () => {
    if (result.passed) run.nextLevel();
    else if (run.loseLife()) return;
    setPhase('intro');
  };

  const inTrial = !['intro', 'result'].includes(phase);

  return (
    <PlaySurface>
      <HUD game="flash" level={run.level} score={run.score} extra={<Hearts lives={run.lives} max={run.startLives} />} onQuit={run.save} />

      {run.over ? (
        <GameOver
          game="flash"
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
              {tr('Záblesk na', 'Flash for')} <span className="text-amber-400">{cfg.displayMs} ms</span>
            </>
          }
          lines={[
            tr(
              'Dívej se doprostřed. Zapamatuj si auto uprostřed a kde se objevilo auto na okraji.',
              'Look at the centre. Remember the vehicle in the middle and where the car at the edge appeared.',
            ),
            ...(cfg.distractors ? [tr(`🔺 ${cfg.distractors} rušivých trojúhelníků`, `🔺 ${cfg.distractors} distracting triangles`)] : []),
            tr('⚡ Rychlá odpověď = bonus', '⚡ Quick answers = bonus'),
            tr(`Pro postup potřebuješ ${PASS} z ${TRIALS} úplně správně`, `You need ${PASS} of ${TRIALS} fully correct to move on`),
          ]}
          onStart={start}
        />
      ) : phase === 'result' ? (
        <LevelResult
          passed={result.passed}
          level={run.level}
          livesLeft={run.lives}
          rows={[
            [tr('Úplně správně', 'Fully correct'), `${result.both} / ${TRIALS} (limit ${PASS})`],
            [tr('Napůl správně', 'Half correct'), String(result.partial)],
            [tr('Doba záblesku', 'Flash time'), `${cfg.displayMs} ms`],
            ...(result.passed ? ([[tr('⚡ Rychlostní bonus', '⚡ Speed bonus'), `+${result.speed}`]] as [string, string][]) : []),
          ]}
          gained={result.gained}
          onNext={onNext}
        />
      ) : (
        inTrial &&
        trial && (
          <>
            <div className="mt-3 text-center">
              <div className="text-sm tabular-nums text-slate-400">
                {n + 1} / {TRIALS}
              </div>
              <div className="mt-1 h-8 text-xl font-black">
                {phase === 'q1' && tr('Co bylo uprostřed?', 'What was in the centre?')}
                {phase === 'q2' && tr('Kde bylo auto na okraji?', 'Where was the car at the edge?')}
                {phase === 'feedback' && lastOk && (
                  <span className={lastOk.center && lastOk.dir ? 'text-emerald-400' : 'text-rose-400'}>
                    {lastOk.center && lastOk.dir
                      ? tr('Výborně ✓', 'Great ✓')
                      : `${lastOk.center ? '✓' : '✗'} ${tr('střed', 'centre')} · ${lastOk.dir ? '✓' : '✗'} ${tr('okraj', 'edge')}`}
                  </span>
                )}
              </div>
            </div>
            <div className="flex flex-1 items-center justify-center">
              <div className="relative aspect-square w-[min(100%,calc(100dvh-260px))] rounded-full bg-white/[0.03] ring-1 ring-white/10 [container-type:inline-size]">
                {/* center box */}
                <div className="absolute left-1/2 top-1/2 grid h-[18%] w-[18%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-2xl bg-slate-800 ring-1 ring-white/15">
                  {phase === 'fix' && <span className="text-[6cqw] font-black text-slate-400">+</span>}
                  {phase === 'stim' && <span className="emoji text-[11cqw]">{CENTER[trial.center]}</span>}
                  {phase === 'feedback' && <span className="emoji text-[11cqw] opacity-60">{CENTER[trial.center]}</span>}
                </div>

                {phase === 'stim' && (
                  <>
                    {(() => {
                      const p = slotPos(trial.dir, 2);
                      return (
                        <span className="emoji absolute -translate-x-1/2 -translate-y-1/2 text-[8cqw]" style={{ left: `${p.x}%`, top: `${p.y}%` }}>
                          🚗
                        </span>
                      );
                    })()}
                    {trial.distractors.map((d, i) => {
                      const p = slotPos(d.dir, d.ring);
                      return (
                        <span key={i} className="absolute -translate-x-1/2 -translate-y-1/2 text-[6.5cqw] text-slate-300" style={{ left: `${p.x}%`, top: `${p.y}%` }}>
                          ▲
                        </span>
                      );
                    })}
                  </>
                )}

                {phase === 'mask' &&
                  MASK.map((m, i) => (
                    <span
                      key={i}
                      className="absolute text-[6cqw] text-slate-400"
                      style={{ left: `${m.x}%`, top: `${m.y}%`, transform: `translate(-50%,-50%) rotate(${m.r}deg)` }}
                    >
                      {m.c}
                    </span>
                  ))}

                {(phase === 'q2' || phase === 'feedback') &&
                  Array.from({ length: DIRS }, (_, d) => {
                    const p = slotPos(d, 2);
                    const isTarget = phase === 'feedback' && d === trial.dir;
                    return (
                      <button
                        key={d}
                        type="button"
                        aria-label={`${tr('Pozice', 'Position')} ${d + 1}`}
                        onPointerDown={(e) => {
                          e.preventDefault();
                          chooseDir(d);
                        }}
                        className={`absolute grid h-[15%] w-[15%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full ring-2 transition active:scale-90 ${
                          isTarget ? 'bg-emerald-400/20 ring-emerald-400' : 'bg-white/5 ring-white/20'
                        }`}
                        style={{ left: `${p.x}%`, top: `${p.y}%`, touchAction: 'none' }}
                      >
                        {isTarget && <span className="emoji text-[7cqw]">🚗</span>}
                      </button>
                    );
                  })}
              </div>
            </div>
            <div className="h-24">
              {phase === 'q1' && (
                <div className="grid grid-cols-2 gap-3">
                  {CENTER.map((c, i) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        setCenterAns(i);
                        setPhase('q2');
                      }}
                      className="emoji h-24 rounded-2xl bg-white/10 text-5xl ring-1 ring-white/15 active:scale-95"
                    >
                      {c}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </>
        )
      )}
    </PlaySurface>
  );
}
