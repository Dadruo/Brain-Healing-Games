import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { markPlayedToday } from '../hub/streak';
import {
  cleanName,
  fetchTop,
  NAME_PATTERN,
  onlineEnabled,
  startSession,
  submitScore,
  type OnlineEntry,
  type SubmitResult,
} from '../online/api';
import {
  COUNTDOWN_MS,
  ERROR_PENALTY_MS,
  formatMs,
  scoreOf,
  SPRINT_GAME_ID,
  SPRINT_MODE_LIST,
  SPRINT_MODES,
  type SprintMode,
} from './config';
import { buildBoard, type Cell } from './layout';
import * as store from './storage';

type Phase = 'menu' | 'countdown' | 'play' | 'done';

interface Result {
  timeMs: number;
  errors: number;
  score: number;
  prevBest: number | null;
  newBest: boolean;
  online: SubmitResult | 'pending' | 'off';
}

/** requestAnimationFrame clock, active only while `on`. */
function useClock(on: boolean) {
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

export function SprintApp() {
  const [mode, setMode] = useState<SprintMode>(store.loadMode);
  const [name, setName] = useState(store.loadName);
  const [phase, setPhase] = useState<Phase>('menu');
  const [cells, setCells] = useState<Cell[]>([]);
  const [next, setNext] = useState(1);
  const [errors, setErrors] = useState(0);
  const [wrong, setWrong] = useState<number | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  const startAt = useRef(0);
  const countdownAt = useRef(0);
  const splits = useRef<number[]>([]);
  const tokenP = useRef<Promise<string | null> | null>(null);

  const cfg = SPRINT_MODES[mode];
  const best = useMemo(() => store.loadBest(mode), [mode, result]);
  const now = useClock(phase === 'countdown' || phase === 'play');

  useEffect(() => store.saveMode(mode), [mode]);
  useEffect(() => store.saveName(name), [name]);

  const cleaned = cleanName(name);
  const nameOk = NAME_PATTERN.test(cleaned);

  const start = useCallback(() => {
    setCells(buildBoard(cfg.total, cfg.tilt));
    setNext(1);
    setErrors(0);
    setWrong(null);
    setResult(null);
    splits.current = [];
    countdownAt.current = performance.now();
    // Ask the server for a one-time token while the countdown runs.
    tokenP.current = onlineEnabled && nameOk ? startSession(SPRINT_GAME_ID, mode) : null;
    setPhase('countdown');
  }, [cfg, mode, nameOk]);

  // Countdown → play
  useEffect(() => {
    if (phase !== 'countdown') return;
    const id = window.setTimeout(() => {
      startAt.current = performance.now();
      setPhase('play');
    }, COUNTDOWN_MS);
    return () => window.clearTimeout(id);
  }, [phase]);

  const finish = useCallback(
    (timeMs: number, errs: number, sp: number[]) => {
      const score = scoreOf(timeMs, errs);
      const prev = store.loadBest(mode);
      const newBest = !prev || score < prev.score;
      if (newBest) store.saveBest(mode, { score, splits: sp });
      store.addLocalEntry(mode, {
        name: cleaned || 'Hráč',
        score,
        timeMs,
        errors: errs,
        date: new Date().toISOString(),
      });
      markPlayedToday();

      const tp = tokenP.current;
      setResult({ timeMs, errors: errs, score, prevBest: prev?.score ?? null, newBest, online: tp ? 'pending' : 'off' });
      setPhase('done');

      if (tp) {
        void tp.then(async (token) => {
          const online: SubmitResult = token
            ? await submitScore({ token, name: cleaned, timeMs, errors: errs, splits: sp })
            : { ok: false, error: 'network' };
          setResult((r) => (r ? { ...r, online } : r));
        });
      }
    },
    [mode, cleaned],
  );

  const tap = (value: number) => {
    if (phase !== 'play') return;
    if (value < next) return; // already found
    const t = Math.round(performance.now() - startAt.current);
    if (value !== next) {
      setErrors((e) => e + 1);
      setWrong(value);
      if (navigator.vibrate) navigator.vibrate(40);
      return;
    }
    splits.current.push(t);
    if (value === cfg.target) {
      finish(t, errors, [...splits.current]);
    } else {
      setNext(value + 1);
    }
  };

  useEffect(() => {
    if (wrong === null) return;
    const id = window.setTimeout(() => setWrong(null), 350);
    return () => window.clearTimeout(id);
  }, [wrong]);

  // Enter / Space = play (again) from menu or results.
  useEffect(() => {
    if (phase !== 'menu' && phase !== 'done') return;
    const on = (e: KeyboardEvent) => {
      if ((e.key === 'Enter' || e.key === ' ') && !(e.target instanceof HTMLInputElement)) {
        e.preventDefault();
        start();
      }
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [phase, start]);

  const elapsed = phase === 'play' ? now - startAt.current : 0;
  const found = next - 1;
  const ghostFound = best && phase === 'play' ? best.splits.filter((s) => s <= elapsed).length : null;
  const lead = ghostFound === null ? null : found - ghostFound;
  const countdownLeft = Math.ceil((COUNTDOWN_MS - (now - countdownAt.current)) / 1000);

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#070b1a] font-sans text-slate-100 antialiased selection:bg-amber-400/30">
      <div
        className="pointer-events-none fixed inset-0"
        aria-hidden
        style={{
          background:
            'radial-gradient(ellipse at 50% 35%, rgba(59,130,246,.16), transparent 60%), radial-gradient(ellipse at 50% 110%, rgba(245,158,11,.10), transparent 55%)',
        }}
      />
      <main className="relative mx-auto flex min-h-screen w-full max-w-3xl flex-col items-center px-4 py-5 sm:py-8">
        <header className="mb-4 flex w-full items-center justify-between gap-3">
          <a
            href="#/"
            onClick={() => setPhase('menu')}
            className="rounded-full bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-300 ring-1 ring-white/10 transition hover:text-white"
          >
            ← Všechny hry
          </a>
          {phase !== 'menu' && (
            <button
              type="button"
              onClick={() => setPhase('menu')}
              className="rounded-full px-3 py-1.5 text-xs font-semibold text-slate-400 transition hover:bg-white/10 hover:text-white"
            >
              ✕ Ukončit
            </button>
          )}
        </header>

        <h1 className="text-center text-2xl font-black tracking-tight sm:text-3xl">
          Najdi <span className="text-amber-400">1</span> → <span className="text-amber-400">{cfg.target}</span> popořadě
        </h1>

        {phase === 'menu' && (
          <Menu
            mode={mode}
            setMode={setMode}
            name={name}
            setName={setName}
            nameOk={nameOk}
            bestScore={best?.score ?? null}
            onStart={start}
          />
        )}

        {(phase === 'countdown' || phase === 'play') && (
          <>
            <div className="mt-3 flex w-full max-w-[640px] items-end justify-between px-1 tabular-nums">
              <div>
                <div className="text-[11px] uppercase tracking-widest text-slate-500">Čas</div>
                <div className="text-3xl font-black text-white">{formatMs(elapsed)}</div>
              </div>
              <div className="text-center">
                <div className="text-[11px] uppercase tracking-widest text-slate-500">Hledej</div>
                <div className="text-3xl font-black text-amber-400">{phase === 'play' ? next : '–'}</div>
              </div>
              <div className="text-right">
                <div className="text-[11px] uppercase tracking-widest text-slate-500">
                  {lead === null ? 'Chyby' : 'Vs. tvůj rekord'}
                </div>
                {lead === null ? (
                  <div className="text-3xl font-black text-rose-400">{errors}</div>
                ) : (
                  <div className={`text-3xl font-black ${lead >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {lead > 0 ? `+${lead}` : lead}
                  </div>
                )}
              </div>
            </div>
            <Board
              cells={cells}
              next={next}
              target={cfg.target}
              wrong={wrong}
              hidden={phase === 'countdown'}
              onTap={tap}
            >
              {phase === 'countdown' && (
                <div className="absolute inset-0 grid place-items-center">
                  <div key={countdownLeft} className="text-8xl font-black text-amber-400 animate-pop-in">
                    {Math.max(1, countdownLeft)}
                  </div>
                </div>
              )}
            </Board>
            {errors > 0 && phase === 'play' && (
              <p className="mt-2 text-xs text-slate-500">
                Chyby: {errors} (každá +{ERROR_PENALTY_MS / 1000} s)
              </p>
            )}
          </>
        )}

        {phase === 'done' && result && (
          <Results result={result} mode={mode} onAgain={start} onMenu={() => setPhase('menu')} />
        )}
      </main>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────

function Board({
  cells,
  next,
  target,
  wrong,
  hidden,
  onTap,
  children,
}: {
  cells: Cell[];
  next: number;
  target: number;
  wrong: number | null;
  hidden: boolean;
  onTap: (v: number) => void;
  children?: ReactNode;
}) {
  const progress = (next - 1) / target;
  const C = 2 * Math.PI * 49;
  return (
    <div className="relative mt-3 aspect-square w-full max-w-[640px] select-none [container-type:inline-size]">
      {/* Progress ring */}
      <svg className="pointer-events-none absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 100 100" aria-hidden>
        <circle cx="50" cy="50" r="49" fill="none" stroke="rgba(255,255,255,.07)" strokeWidth="0.6" />
        <circle
          cx="50"
          cy="50"
          r="49"
          fill="none"
          stroke="#fbbf24"
          strokeWidth="0.9"
          strokeLinecap="round"
          strokeDasharray={`${C * progress} ${C}`}
          style={{ filter: 'drop-shadow(0 0 1.2px #f59e0b)', transition: 'stroke-dasharray 200ms ease-out' }}
        />
      </svg>
      <div className={`absolute inset-0 transition duration-300 ${hidden ? 'scale-95 opacity-0 blur-sm' : ''}`}>
        {cells.map((c) => {
          const done = c.value < next && c.value <= target;
          const isWrong = wrong === c.value;
          return (
            <button
              key={c.value}
              type="button"
              tabIndex={hidden ? -1 : 0}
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
              aria-label={String(c.value)}
              className={`absolute grid aspect-square w-[8.5cqw] place-items-center rounded-full font-extrabold tabular-nums transition-[color,opacity,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                done ? 'text-amber-400/25' : isWrong ? 'text-rose-400 animate-shake' : 'text-slate-100 hover:text-amber-200'
              }`}
              style={{
                left: `${c.x}%`,
                top: `${c.y}%`,
                transform: `translate(-50%, -50%) rotate(${c.rot}deg)`,
                fontSize: `${4.3 * c.scale}cqw`,
                touchAction: 'manipulation',
              }}
            >
              {c.value}
            </button>
          );
        })}
      </div>
      {children}
    </div>
  );
}

function Menu({
  mode,
  setMode,
  name,
  setName,
  nameOk,
  bestScore,
  onStart,
}: {
  mode: SprintMode;
  setMode: (m: SprintMode) => void;
  name: string;
  setName: (n: string) => void;
  nameOk: boolean;
  bestScore: number | null;
  onStart: () => void;
}) {
  return (
    <div className="mt-6 flex w-full max-w-xl flex-col gap-5 animate-fade-up">
      <p className="text-center text-slate-400">
        Klepej na čísla od nejmenšího. Špatné klepnutí = +1 s. Porazíš svůj rekord?
      </p>

      <div className="grid grid-cols-3 gap-2">
        {SPRINT_MODE_LIST.map((m) => {
          const c = SPRINT_MODES[m];
          const active = m === mode;
          return (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`rounded-2xl p-3 text-left ring-1 transition ${
                active ? 'bg-amber-400/10 ring-amber-400/70' : 'bg-white/[0.03] ring-white/10 hover:bg-white/[0.06]'
              }`}
            >
              <div className={`text-sm font-bold ${active ? 'text-amber-300' : 'text-white'}`}>{c.label}</div>
              <div className="mt-0.5 text-[11px] leading-snug text-slate-400">{c.tagline}</div>
            </button>
          );
        })}
      </div>

      <label className="block">
        <span className="mb-1 block text-xs font-semibold uppercase tracking-widest text-slate-500">
          Přezdívka do žebříčku
        </span>
        <input
          value={name}
          maxLength={20}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && onStart()}
          placeholder="např. Rychlík"
          autoComplete="nickname"
          className="w-full rounded-xl bg-white/5 px-4 py-3 text-white ring-1 ring-white/10 outline-none placeholder:text-slate-600 focus:ring-2 focus:ring-amber-400/70"
        />
        <span className="mt-1 block text-[11px] text-slate-500">
          {nameOk
            ? 'Ukládá se jen přezdívka a čas. Žádný e-mail, žádné osobní údaje.'
            : '2–20 znaků: písmena, číslice, mezera, _ . - (jinak se hraje jen lokálně)'}
        </span>
      </label>

      <button
        type="button"
        onClick={onStart}
        className="rounded-2xl bg-linear-to-r from-amber-400 to-orange-500 px-6 py-4 text-lg font-black text-slate-950 shadow-lg shadow-amber-900/40 transition hover:brightness-110 active:scale-[0.98]"
      >
        Start {bestScore !== null && <span className="font-semibold">· rekord {formatMs(bestScore)}</span>}
      </button>

      <SprintLeaderboard mode={mode} />
    </div>
  );
}

function Results({
  result,
  mode,
  onAgain,
  onMenu,
}: {
  result: Result;
  mode: SprintMode;
  onAgain: () => void;
  onMenu: () => void;
}) {
  const diff = result.prevBest === null ? null : result.score - result.prevBest;
  const o = result.online;
  return (
    <div className="mt-6 flex w-full max-w-xl flex-col items-center gap-5 animate-fade-up">
      {result.newBest && (
        <div className="rounded-full bg-amber-400 px-4 py-1 text-sm font-black text-slate-950 animate-pop-in">
          🏆 Nový osobní rekord!
        </div>
      )}
      <div className="text-center tabular-nums">
        <div className="text-6xl font-black text-white">{formatMs(result.score)}</div>
        <div className="mt-1 text-sm text-slate-400">
          čas {formatMs(result.timeMs)} · chyby {result.errors}
          {diff !== null && (
            <span className={diff <= 0 ? 'text-emerald-400' : 'text-rose-400'}>
              {' '}
              · {diff <= 0 ? '−' : '+'}
              {formatMs(Math.abs(diff))} vs. rekord
            </span>
          )}
        </div>
      </div>

      <div className="text-sm">
        {o === 'pending' && <span className="text-slate-400">Odesílám do online žebříčku…</span>}
        {o !== 'pending' && o !== 'off' && o.ok && (
          <span className="font-semibold text-emerald-400">
            Online pořadí: #{o.rank} z {o.total}
          </span>
        )}
        {o !== 'pending' && o !== 'off' && !o.ok && (
          <span className="text-rose-400">Online žebříček teď nepřijal výsledek ({o.error}). Uloženo lokálně.</span>
        )}
      </div>

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onAgain}
          autoFocus
          className="rounded-2xl bg-linear-to-r from-amber-400 to-orange-500 px-6 py-3 font-black text-slate-950 shadow-lg shadow-amber-900/40 transition hover:brightness-110 active:scale-[0.98]"
        >
          Ještě jednou ↵
        </button>
        <button
          type="button"
          onClick={onMenu}
          className="rounded-2xl bg-white/10 px-5 py-3 font-semibold text-white ring-1 ring-white/15 transition hover:bg-white/15"
        >
          Menu
        </button>
      </div>

      <SprintLeaderboard mode={mode} refreshKey={o === 'pending' ? 0 : 1} />
    </div>
  );
}

function SprintLeaderboard({ mode, refreshKey = 0 }: { mode: SprintMode; refreshKey?: number }) {
  const [online, setOnline] = useState<OnlineEntry[] | null | 'loading'>(onlineEnabled ? 'loading' : null);

  useEffect(() => {
    if (!onlineEnabled) return;
    let alive = true;
    setOnline('loading');
    void fetchTop(SPRINT_GAME_ID, mode).then((e) => alive && setOnline(e));
    return () => {
      alive = false;
    };
  }, [mode, refreshKey]);

  const local = store.loadLocalBoard(mode);
  const rows: { name: string; score: number; errors: number }[] =
    Array.isArray(online) ? online : local.slice(0, 10);
  const title = Array.isArray(online) ? 'Světový žebříček' : 'Tvoje nejlepší hry (lokálně)';

  return (
    <div className="w-full rounded-3xl border border-white/10 bg-white/[0.03] p-4">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-sm font-bold text-white">{title}</h2>
        <span className="text-[11px] text-slate-500">{SPRINT_MODES[mode].label}</span>
      </div>
      {online === 'loading' ? (
        <p className="py-4 text-center text-sm text-slate-500">Načítám…</p>
      ) : rows.length === 0 ? (
        <p className="py-4 text-center text-sm text-slate-500">Zatím prázdno. Buď první!</p>
      ) : (
        <ol className="divide-y divide-white/5 text-sm tabular-nums">
          {rows.map((r, i) => (
            <li key={`${r.name}-${i}`} className="flex items-center gap-3 py-1.5">
              <span className={`w-6 text-right font-bold ${i < 3 ? 'text-amber-400' : 'text-slate-500'}`}>{i + 1}</span>
              <span className="flex-1 truncate text-slate-200">{r.name}</span>
              <span className="text-[11px] text-slate-500">{r.errors} ch.</span>
              <span className="w-16 text-right font-semibold text-white">{formatMs(r.score)}</span>
            </li>
          ))}
        </ol>
      )}
      {onlineEnabled && online === null && (
        <p className="mt-2 text-[11px] text-slate-500">Online žebříček je nedostupný, zobrazuji lokální výsledky.</p>
      )}
    </div>
  );
}
