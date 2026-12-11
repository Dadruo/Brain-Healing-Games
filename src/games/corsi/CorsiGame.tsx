import { useEffect, useMemo, useRef, useState } from 'react';
import { GameOver, HUD, PlaySurface } from '../common';
import { useT } from '../../core/i18n';
import { Hearts, LevelIntro, LevelResult, multiplier, shuffled, speedBonus, useRun } from '../run';

type Phase = 'intro' | 'show' | 'input' | 'done' | 'result';

interface Tile {
  x: number; // % of board
  y: number;
}

function corsiLevel(L: number) {
  const tiles = L < 6 ? 9 : L < 11 ? 12 : 16;
  return {
    tiles,
    length: 2 + L,
    onMs: Math.max(300, 650 - 20 * (L - 1)),
    gapMs: Math.max(120, 260 - 8 * (L - 1)),
  };
}

/** Irregular layout: pick cells of a grid and jitter them (classic Corsi look). */
function layout(count: number): Tile[] {
  const n = count <= 9 ? 4 : 5;
  const cell = 100 / n;
  return shuffled(Array.from({ length: n * n }, (_, i) => i))
    .slice(0, count)
    .map((i) => ({
      x: (i % n) * cell + cell / 2 + (Math.random() - 0.5) * cell * 0.3,
      y: Math.floor(i / n) * cell + cell / 2 + (Math.random() - 0.5) * cell * 0.3,
    }));
}

function sequence(length: number, tiles: number): number[] {
  const seq: number[] = [];
  while (seq.length < length) {
    const t = Math.floor(Math.random() * tiles);
    // No immediate repeats; no repeats at all while the sequence fits.
    if (t === seq[seq.length - 1]) continue;
    if (length <= tiles && seq.includes(t)) continue;
    seq.push(t);
  }
  return seq;
}

export function CorsiGame({ user }: { user: string }) {
  const run = useRun('corsi', user);
  const cfg = useMemo(() => corsiLevel(run.level), [run.level]);
  const [phase, setPhase] = useState<Phase>('intro');
  const [tiles, setTiles] = useState<Tile[]>([]);
  const [seq, setSeq] = useState<number[]>([]);
  const [lit, setLit] = useState<number | null>(null);
  const [taps, setTaps] = useState<number[]>([]);
  const [flash, setFlash] = useState<{ tile: number; ok: boolean; n: number } | null>(null);
  const [passed, setPassed] = useState(false);
  const [gained, setGained] = useState(0);
  const [speed, setSpeed] = useState(0);
  const inputAt = useRef(0);
  const tr = useT();

  const start = () => {
    setTiles(layout(cfg.tiles));
    setSeq(sequence(cfg.length, cfg.tiles));
    setTaps([]);
    setFlash(null);
    setPhase('show');
  };

  // Play the sequence.
  useEffect(() => {
    if (phase !== 'show') return;
    let cancelled = false;
    const timers: number[] = [];
    let t = 700;
    seq.forEach((tile) => {
      timers.push(window.setTimeout(() => !cancelled && setLit(tile), t));
      t += cfg.onMs;
      timers.push(window.setTimeout(() => !cancelled && setLit(null), t));
      t += cfg.gapMs;
    });
    timers.push(
      window.setTimeout(() => {
        if (cancelled) return;
        inputAt.current = performance.now();
        setPhase('input');
      }, t + 150),
    );
    return () => {
      cancelled = true;
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [phase, seq, cfg]);

  useEffect(() => {
    if (!flash) return;
    const id = window.setTimeout(() => setFlash(null), 250);
    return () => window.clearTimeout(id);
  }, [flash]);

  const finish = (ok: boolean, correct: number) => {
    // Speed bonus: up to 10 per tile when you repeat the trail faster than 0.9 s per tile.
    const bonus = ok ? speedBonus(performance.now() - inputAt.current, cfg.length * 900, cfg.length * 10) : 0;
    setSpeed(bonus);
    const g = ((ok ? cfg.length * 25 : correct * 5) + bonus) * multiplier(run.level);
    run.addScore(g);
    setGained(Math.round(g));
    setPassed(ok);
    setPhase('done');
    window.setTimeout(() => setPhase('result'), 450);
  };

  const tap = (i: number) => {
    if (phase !== 'input' || taps.length >= seq.length) return;
    const pos = taps.length;
    const ok = seq[pos] === i;
    const next = [...taps, i];
    setTaps(next);
    setFlash((f) => ({ tile: i, ok, n: (f?.n ?? 0) + 1 }));
    if (!ok) {
      navigator.vibrate?.(60);
      setTaps(seq.slice(0, pos).concat(-1)); // stop input
      finish(false, pos);
    } else if (next.length === seq.length) finish(true, seq.length);
  };

  const onNext = () => {
    if (passed) run.nextLevel();
    else if (run.loseLife()) return;
    setPhase('intro');
  };

  return (
    <PlaySurface>
      <HUD game="corsi" level={run.level} score={run.score} extra={<Hearts lives={run.lives} max={run.startLives} />} onQuit={run.save} />

      {run.over ? (
        <GameOver
          game="corsi"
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
              {tr('Zapamatuj si', 'Remember')} <span className="text-amber-400">{cfg.length}</span> {tr('rozsvícení', 'flashes')}
            </>
          }
          lines={[
            `🟦 ${cfg.tiles} ${tr('dlaždic', 'tiles')}`,
            tr('Pak je naťukej ve stejném pořadí', 'Then tap them in the same order'),
            tr('⚡ Čím rychleji zopakuješ, tím větší bonus', '⚡ The faster you repeat, the bigger the bonus'),
          ]}
          onStart={start}
        />
      ) : phase === 'result' ? (
        <LevelResult
          passed={passed}
          level={run.level}
          livesLeft={run.lives}
          rows={[
            [tr('Délka řady', 'Trail length'), String(cfg.length)],
            [tr('Trefeno popořadě', 'Correct in order'), `${passed ? cfg.length : Math.max(0, taps.length - 1)} / ${cfg.length}`],
            ...(passed ? ([[tr('⚡ Rychlostní bonus', '⚡ Speed bonus'), `+${speed}`]] as [string, string][]) : []),
          ]}
          gained={gained}
          onNext={onNext}
        />
      ) : (
        <>
          <div className="mt-4 text-center">
            <div className="text-2xl font-black">{phase === 'show' ? tr('Sleduj…', 'Watch…') : tr('Tvoje řada', 'Your turn')}</div>
            <div className="mt-2 flex justify-center gap-1.5">
              {seq.map((_, i) => (
                <span
                  key={i}
                  className={`h-2.5 w-2.5 rounded-full ${
                    phase !== 'show' && i < taps.length ? (taps[i] === -1 ? 'bg-rose-500' : 'bg-emerald-400') : 'bg-white/15'
                  }`}
                />
              ))}
            </div>
          </div>
          <div className="flex flex-1 items-center justify-center">
            <div className="relative aspect-square w-[min(100%,calc(100dvh-200px))]">
              {tiles.map((t, i) => {
                const isLit = lit === i;
                const f = flash?.tile === i ? flash : null;
                return (
                  <button
                    key={i}
                    type="button"
                    aria-label={`${tr('Dlaždice', 'Tile')} ${i + 1}`}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      tap(i);
                    }}
                    className={`absolute aspect-square w-[17%] -translate-x-1/2 -translate-y-1/2 rounded-2xl transition-[background-color,box-shadow,transform] duration-100 ${
                      isLit
                        ? 'scale-105 bg-amber-400 shadow-[0_0_30px_rgba(251,191,36,.8)]'
                        : f
                          ? f.ok
                            ? 'bg-cyan-400 shadow-[0_0_24px_rgba(34,211,238,.7)]'
                            : 'bg-rose-500 shadow-[0_0_24px_rgba(244,63,94,.7)]'
                          : 'bg-slate-700/70 ring-1 ring-white/10 active:scale-95'
                    }`}
                    style={{ left: `${t.x}%`, top: `${t.y}%`, touchAction: 'none' }}
                  />
                );
              })}
            </div>
          </div>
        </>
      )}
    </PlaySurface>
  );
}
