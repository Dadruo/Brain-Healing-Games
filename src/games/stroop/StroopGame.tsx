import { useEffect, useMemo, useRef, useState } from 'react';
import { GameOver, HUD, PlaySurface, useClock } from '../common';
import { useT } from '../../core/i18n';
import { Hearts, LevelIntro, LevelResult, multiplier, shuffled, useRun } from '../run';

type Phase = 'intro' | 'play' | 'result';
type Rule = 'ink' | 'word';

const COLORS = [
  { id: 'red', word: { cs: 'ČERVENÁ', en: 'RED' }, hex: '#ef4444' },
  { id: 'blue', word: { cs: 'MODRÁ', en: 'BLUE' }, hex: '#3b82f6' },
  { id: 'green', word: { cs: 'ZELENÁ', en: 'GREEN' }, hex: '#22c55e' },
  { id: 'yellow', word: { cs: 'ŽLUTÁ', en: 'YELLOW' }, hex: '#facc15' },
  { id: 'purple', word: { cs: 'FIALOVÁ', en: 'PURPLE' }, hex: '#a855f7' },
  { id: 'orange', word: { cs: 'ORANŽOVÁ', en: 'ORANGE' }, hex: '#f97316' },
] as const;

const TRIALS = 15;
const PASS = 12;

function stroopLevel(L: number) {
  return {
    colors: L < 4 ? 4 : 6,
    limitMs: Math.max(900, 2600 - 120 * (L - 1)),
    incongruent: Math.min(0.9, 0.5 + 0.05 * (L - 1)),
    switching: L >= 6,
  };
}

interface Trial {
  word: number;
  ink: number;
  rule: Rule;
}

function makeTrial(cfg: ReturnType<typeof stroopLevel>): Trial {
  const word = Math.floor(Math.random() * cfg.colors);
  let ink = word;
  if (Math.random() < cfg.incongruent) while (ink === word) ink = Math.floor(Math.random() * cfg.colors);
  const rule: Rule = cfg.switching && Math.random() < 0.3 ? 'word' : 'ink';
  return { word, ink, rule };
}

export function StroopGame({ user }: { user: string }) {
  const run = useRun('stroop', user);
  const cfg = useMemo(() => stroopLevel(run.level), [run.level]);
  const [phase, setPhase] = useState<Phase>('intro');
  const [order, setOrder] = useState<number[]>([]);
  const [trial, setTrial] = useState<Trial | null>(null);
  const [count, setCount] = useState(0);
  const [feedback, setFeedback] = useState<'ok' | 'bad' | 'slow' | null>(null);
  const shownAt = useRef(0);
  const tally = useRef({ correct: 0, bonus: 0, rts: [] as number[] });
  const [result, setResult] = useState({ correct: 0, avgRt: 0, passed: false, gained: 0, speed: 0 });
  const tr = useT();
  const now = useClock(phase === 'play' && !feedback);

  const nextTrial = (n: number) => {
    if (n >= TRIALS) {
      const t = tally.current;
      const passed = t.correct >= PASS;
      const gained = Math.round((t.correct * 10 + t.bonus) * multiplier(run.level));
      run.addScore(gained);
      setResult({
        correct: t.correct,
        avgRt: t.rts.length ? t.rts.reduce((a, b) => a + b, 0) / t.rts.length : 0,
        passed,
        gained,
        speed: t.bonus,
      });
      setPhase('result');
      return;
    }
    setCount(n);
    setTrial(makeTrial(cfg));
    shownAt.current = performance.now();
  };

  const start = () => {
    setOrder(shuffled(Array.from({ length: cfg.colors }, (_, i) => i)));
    tally.current = { correct: 0, bonus: 0, rts: [] };
    setFeedback(null);
    setPhase('play');
    nextTrial(0);
  };

  const answer = (c: number | null) => {
    if (phase !== 'play' || !trial || feedback) return;
    const rt = performance.now() - shownAt.current;
    const want = trial.rule === 'ink' ? trial.ink : trial.word;
    let fb: 'ok' | 'bad' | 'slow';
    if (c === null) fb = 'slow';
    else if (c === want) {
      fb = 'ok';
      tally.current.correct += 1;
      tally.current.bonus += Math.floor(Math.max(0, cfg.limitMs - rt) / 100);
      tally.current.rts.push(rt);
    } else fb = 'bad';
    if (fb !== 'ok') navigator.vibrate?.(40);
    setFeedback(fb);
    window.setTimeout(() => {
      setFeedback(null);
      nextTrial(count + 1);
    }, fb === 'ok' ? 220 : 600);
  };

  const elapsed = trial ? now - shownAt.current : 0;
  // Per-trial timeout.
  useEffect(() => {
    if (phase === 'play' && trial && !feedback && elapsed >= cfg.limitMs) answer(null);
  });

  const onNext = () => {
    if (result.passed) run.nextLevel();
    else if (run.loseLife()) return;
    setPhase('intro');
  };

  const frac = Math.min(1, Math.max(0, 1 - elapsed / cfg.limitMs));

  return (
    <PlaySurface>
      <HUD game="stroop" level={run.level} score={run.score} extra={<Hearts lives={run.lives} max={run.startLives} />} onQuit={run.save} />

      {run.over ? (
        <GameOver
          game="stroop"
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
              {tr('Klepni na', 'Tap the')} <span className="text-amber-400">{tr('barvu písma', 'ink colour')}</span>
              {tr(', ne na slovo', ', not the word')}
            </>
          }
          lines={[
            tr(
              `🎨 ${cfg.colors} barev · ⏱ ${(cfg.limitMs / 1000).toFixed(1)} s na odpověď`,
              `🎨 ${cfg.colors} colours · ⏱ ${(cfg.limitMs / 1000).toFixed(1)} s per answer`,
            ),
            tr('⚡ Každá ušetřená desetinka sekundy = bonusový bod', '⚡ Every tenth of a second you save = a bonus point'),
            ...(cfg.switching
              ? [tr('🔀 Pozor: když svítí „SLOVO“, klepni na barvu, kterou slovo říká', '🔀 Watch out: when WORD shows, tap the colour the word names')]
              : []),
            tr(`Pro postup potřebuješ ${PASS} z ${TRIALS}`, `You need ${PASS} of ${TRIALS} to move on`),
          ]}
          onStart={start}
        />
      ) : phase === 'result' ? (
        <LevelResult
          passed={result.passed}
          level={run.level}
          livesLeft={run.lives}
          rows={[
            [tr('Správně', 'Correct'), `${result.correct} / ${TRIALS} (limit ${PASS})`],
            [tr('Průměrná reakce', 'Average reaction'), result.avgRt ? `${Math.round(result.avgRt)} ms` : '–'],
            [tr('⚡ Rychlostní bonus', '⚡ Speed bonus'), `+${result.speed}`],
          ]}
          gained={result.gained}
          onNext={onNext}
        />
      ) : (
        trial && (
          <>
            <div className="mt-3 text-center text-sm tabular-nums text-slate-400">
              {count + 1} / {TRIALS}
            </div>
            <div className="mx-auto mt-2 h-1.5 w-full max-w-sm overflow-hidden rounded-full bg-white/10">
              <div className={`h-full rounded-full ${frac < 0.3 ? 'bg-rose-400' : 'bg-amber-400'}`} style={{ width: `${frac * 100}%` }} />
            </div>
            <div className="flex flex-1 flex-col items-center justify-center gap-4">
              <div
                className={`rounded-full px-4 py-1 text-sm font-black tracking-widest ${
                  trial.rule === 'ink' ? 'bg-white/10 text-slate-200' : 'bg-fuchsia-500 text-white'
                }`}
              >
                {trial.rule === 'ink' ? tr('BARVA', 'COLOUR') : tr('SLOVO', 'WORD')}
              </div>
              <div
                key={count}
                className="text-[clamp(2.5rem,13vw,5rem)] font-black tracking-tight animate-pop-in"
                style={{ color: COLORS[trial.ink].hex }}
              >
                {tr.pick(COLORS[trial.word].word)}
              </div>
              <div className="h-6 text-sm font-bold">
                {feedback === 'ok' && <span className="text-emerald-400">✓</span>}
                {feedback === 'bad' && <span className="text-rose-400">{tr('Špatně', 'Wrong')}</span>}
                {feedback === 'slow' && <span className="text-rose-400">{tr('Pozdě', 'Too late')}</span>}
              </div>
            </div>
            <div className={`grid gap-3 ${cfg.colors === 4 ? 'grid-cols-2' : 'grid-cols-3'}`}>
              {order.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={tr.pick(COLORS[c].word).toLowerCase()}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    answer(c);
                  }}
                  className="h-20 rounded-2xl shadow-lg ring-2 ring-white/10 transition active:scale-95"
                  style={{ backgroundColor: COLORS[c].hex, touchAction: 'none' }}
                />
              ))}
            </div>
          </>
        )
      )}
    </PlaySurface>
  );
}
