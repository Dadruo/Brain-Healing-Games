import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from 'react';
import { useT } from '../../core/i18n';
import { scoreFromError, type TaskResult, type TaskSpec } from './levels';

type Props<K extends TaskSpec['kind']> = {
  spec: Extract<TaskSpec, { kind: K }>;
  onResult: (r: TaskResult) => void;
};

function Title({ children }: { children: ReactNode }) {
  return <h2 className="text-center text-2xl font-black leading-tight">{children}</h2>;
}

function NextButton({ onClick }: { onClick: () => void }) {
  const t = useT();
  return (
    <button
      type="button"
      onClick={onClick}
      autoFocus
      className="mx-auto mt-4 w-full max-w-xs rounded-2xl bg-linear-to-r from-amber-400 to-orange-500 py-4 text-lg font-black text-slate-950 shadow-lg active:scale-[0.97]"
    >
      {t('Další →', 'Next →')}
    </button>
  );
}

function Verdict({ score, detail }: { score: number; detail: string }) {
  const color = score >= 80 ? 'text-emerald-400' : score >= 50 ? 'text-amber-400' : 'text-rose-400';
  return (
    <div className="mt-3 text-center animate-pop-in">
      <div className={`text-4xl font-black tabular-nums ${color}`}>{score} b</div>
      <div className="text-sm text-slate-400">{detail}</div>
    </div>
  );
}

/** Maps a pointer event to 0‥100 coordinates of the element. */
function rel(e: RPointerEvent<Element>, el: Element) {
  const r = el.getBoundingClientRect();
  return { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 };
}

// ── Dots ─────────────────────────────────────────────────────

function placeDots(n: number) {
  const pts: { x: number; y: number }[] = [];
  const minD = n > 35 ? 6 : 8;
  for (let i = 0; i < n; i++) {
    let p = { x: 0, y: 0 };
    for (let t = 0; t < 300; t++) {
      p = { x: 6 + Math.random() * 88, y: 6 + Math.random() * 88 };
      if (pts.every((q) => Math.hypot(q.x - p.x, q.y - p.y) >= minD)) break;
    }
    pts.push(p);
  }
  return pts;
}

export function DotsTask({ spec, onResult }: Props<'dots'>) {
  const [phase, setPhase] = useState<'ready' | 'flash' | 'answer' | 'done'>('ready');
  const [value, setValue] = useState('');
  const dots = useMemo(() => placeDots(spec.count), [spec]);
  const result = useRef<TaskResult | null>(null);
  const answerAt = useRef(0);
  const t = useT();

  useEffect(() => {
    if (phase === 'ready') {
      const id = window.setTimeout(() => setPhase('flash'), 1100);
      return () => window.clearTimeout(id);
    }
    if (phase === 'flash') {
      const id = window.setTimeout(() => {
        answerAt.current = performance.now();
        setPhase('answer');
      }, spec.flashMs);
      return () => window.clearTimeout(id);
    }
  }, [phase, spec.flashMs]);

  const submit = () => {
    const a = parseInt(value, 10);
    if (Number.isNaN(a)) return;
    const err = Math.abs(a - spec.count);
    result.current = {
      score: Math.max(0, Math.round(100 - (err / spec.count) * 300)),
      detail: err === 0 ? t(`Přesně ${spec.count}!`, `Exactly ${spec.count}!`) : t(`Bylo jich ${spec.count}, ty: ${a}`, `There were ${spec.count}, you: ${a}`),
      ms: performance.now() - answerAt.current,
    };
    setPhase('done');
  };

  const press = (k: string) => {
    if (phase !== 'answer') return;
    if (k === '⌫') setValue((v) => v.slice(0, -1));
    else if (k === 'OK') submit();
    else setValue((v) => (v.length < 3 ? (v + k).replace(/^0+(?=\d)/, '') : v));
  };

  useEffect(() => {
    if (phase !== 'answer') return;
    const on = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') press('⌫');
      else if (e.key === 'Enter') press('OK');
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  });

  return (
    <div className="flex flex-1 flex-col">
      <Title>{t('Kolik teček uvidíš?', 'How many dots will you see?')}</Title>
      <p className="text-center text-sm text-slate-400">{t('Bliknou jen na', 'They flash for only')} {(spec.flashMs / 1000).toFixed(2)} s</p>
      <div className="relative mx-auto mt-3 aspect-square w-[min(100%,calc(100dvh-420px))] min-w-[180px] rounded-3xl bg-white/[0.03] ring-1 ring-white/10">
        {phase === 'ready' && <div className="absolute inset-0 grid place-items-center text-xl font-bold text-slate-400 animate-pulse">{t('Připrav se…', 'Get ready…')}</div>}
        {(phase === 'flash' || phase === 'done') && (
          <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full">
            {dots.map((d, i) => (
              <circle key={i} cx={d.x} cy={d.y} r="2.3" fill={phase === 'done' ? '#64748b' : '#e2e8f0'} />
            ))}
          </svg>
        )}
        {phase === 'answer' && <div className="absolute inset-0 grid place-items-center text-6xl font-black text-white tabular-nums">{value || '?'}</div>}
      </div>
      {phase === 'answer' && (
        <div className="mx-auto mt-3 grid w-full max-w-xs grid-cols-3 gap-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'OK'].map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => press(k)}
              disabled={k === 'OK' && !value}
              className={`rounded-xl py-3 text-xl font-black active:scale-95 disabled:opacity-30 ${
                k === 'OK' ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-white ring-1 ring-white/10'
              }`}
            >
              {k}
            </button>
          ))}
        </div>
      )}
      {phase === 'done' && result.current && (
        <>
          <Verdict {...result.current} />
          <NextButton onClick={() => onResult(result.current!)} />
        </>
      )}
    </div>
  );
}

// ── Angle ────────────────────────────────────────────────────

const polar = (deg: number, r: number) => ({
  x: 50 + Math.cos((deg * Math.PI) / 180) * r,
  y: 50 - Math.sin((deg * Math.PI) / 180) * r,
});

export function AngleTask({ spec, onResult }: Props<'angle'>) {
  const [angle, setAngle] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [result, setResult] = useState<TaskResult | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const shownAt = useRef(performance.now());
  const t = useT();

  const update = (e: RPointerEvent<SVGSVGElement>) => {
    const p = rel(e, svg.current!);
    if (Math.hypot(p.x - 50, p.y - 50) < 3) return;
    const a = (Math.atan2(50 - p.y, p.x - 50) * 180) / Math.PI;
    setAngle((a + 360) % 360);
  };

  const lock = () => {
    if (!dragging || result) return;
    setDragging(false);
    const diff = Math.abs(angle - spec.target) % 360;
    const err = Math.min(diff, 360 - diff);
    setResult({
      score: scoreFromError(err, spec.k),
      detail: t(
        `Odchylka ${err.toFixed(1)}° (cíl ${spec.target}°, ty ${Math.round(angle)}°)`,
        `Off by ${err.toFixed(1)}° (target ${spec.target}°, you ${Math.round(angle)}°)`,
      ),
      ms: performance.now() - shownAt.current,
    });
  };

  const arm = polar(angle, 38);
  const tgt = polar(spec.target, 38);
  return (
    <div className="flex flex-1 flex-col">
      <Title>
        {t('Nastav úhel', 'Set the angle')} <span className="text-amber-400">{spec.target}°</span>
      </Title>
      <p className="text-center text-sm text-slate-400">{t('proti směru hodinek od vodorovné čáry · táhni a pusť', 'counter-clockwise from the horizontal line · drag and release')}</p>
      <svg
        ref={svg}
        viewBox="0 0 100 100"
        className="mx-auto mt-3 aspect-square w-[min(100%,calc(100dvh-330px))] min-w-[200px] touch-none"
        onPointerDown={(e) => {
          if (result) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragging(true);
          update(e);
        }}
        onPointerMove={(e) => dragging && update(e)}
        onPointerUp={lock}
        onPointerCancel={lock}
      >
        <circle cx="50" cy="50" r="38" fill="none" stroke="rgba(255,255,255,.06)" strokeWidth="0.6" />
        <line x1="50" y1="50" x2="92" y2="50" stroke="#94a3b8" strokeWidth="0.5" strokeDasharray="1.5 1.5" />
        <text x="93" y="47" fontSize="3.4" fill="#64748b" textAnchor="end">
          0°
        </text>
        {result && <line x1="50" y1="50" x2={tgt.x} y2={tgt.y} stroke="#34d399" strokeWidth="1.2" strokeLinecap="round" />}
        <line x1="50" y1="50" x2={arm.x} y2={arm.y} stroke="#22d3ee" strokeWidth="1.4" strokeLinecap="round" />
        <circle cx={arm.x} cy={arm.y} r="4.2" fill="#22d3ee" fillOpacity={dragging ? 0.35 : 0.18} stroke="#22d3ee" strokeWidth="0.8" />
        <circle cx="50" cy="50" r="1.6" fill="#e2e8f0" />
      </svg>
      {result && (
        <>
          <Verdict {...result} />
          <NextButton onClick={() => onResult(result)} />
        </>
      )}
    </div>
  );
}

// ── Split ────────────────────────────────────────────────────

export function SplitTask({ spec, onResult }: Props<'split'>) {
  const [pos, setPos] = useState<number | null>(null); // 0‥100 along the line, from the left
  const [dragging, setDragging] = useState(false);
  const [result, setResult] = useState<TaskResult | null>(null);
  const area = useRef<HTMLDivElement>(null);
  const shownAt = useRef(performance.now());
  const tr = useT();
  const X0 = 6;
  const X1 = 94;

  const update = (e: RPointerEvent<HTMLDivElement>) => {
    const { x } = rel(e, area.current!);
    const t = Math.max(0, Math.min(100, ((x - X0) / (X1 - X0)) * 100));
    setPos(t);
  };

  const lock = () => {
    if (!dragging || result || pos === null) return;
    setDragging(false);
    const fromEnd = spec.fromRight ? 100 - pos : pos;
    const err = Math.abs(fromEnd - spec.percent);
    setResult({
      score: scoreFromError(err, spec.k),
      detail: tr(`Odchylka ${err.toFixed(1)} % (ty ${fromEnd.toFixed(1)} %)`, `Off by ${err.toFixed(1)} % (you ${fromEnd.toFixed(1)} %)`),
      ms: performance.now() - shownAt.current,
    });
  };

  const toX = (t: number) => X0 + (t / 100) * (X1 - X0);
  const targetT = spec.fromRight ? 100 - spec.percent : spec.percent;
  const fillFrom = spec.fromRight ? 100 : 0;

  return (
    <div className="flex flex-1 flex-col">
      <Title>
        {tr('Označ', 'Mark')} <span className="text-amber-400">{spec.percent} %</span>{' '}
        {spec.fromRight ? tr('od pravého konce', 'from the right end') : tr('od levého konce', 'from the left end')}
      </Title>
      <p className="text-center text-sm text-slate-400">{tr('přitiskni, posuň, pusť', 'press, slide, release')}</p>
      <div
        ref={area}
        className="relative mt-6 h-40 w-full touch-none"
        onPointerDown={(e) => {
          if (result) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragging(true);
          update(e);
        }}
        onPointerMove={(e) => dragging && update(e)}
        onPointerUp={lock}
        onPointerCancel={lock}
      >
        <div className="absolute top-1/2 h-0.5 -translate-y-1/2 bg-slate-300" style={{ left: `${X0}%`, right: `${100 - X1}%` }} />
        {[X0, X1].map((x) => (
          <div key={x} className="absolute top-1/2 h-6 w-0.5 -translate-x-1/2 -translate-y-1/2 bg-slate-300" style={{ left: `${x}%` }} />
        ))}
        <div
          className="absolute -translate-y-1/2 text-xs font-bold text-amber-400"
          style={{ left: `${spec.fromRight ? X1 : X0}%`, top: '25%', transform: 'translate(-50%,-50%)' }}
        >
          ▼ {tr('odsud', 'start')}
        </div>
        {pos !== null && (
          <>
            <div
              className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded bg-cyan-400"
              style={{ left: `${toX(Math.min(pos, fillFrom))}%`, width: `${(Math.abs(fillFrom - pos) * (X1 - X0)) / 100}%` }}
            />
            <div className="absolute top-1/2 h-10 w-1 -translate-x-1/2 -translate-y-1/2 rounded bg-cyan-300" style={{ left: `${toX(pos)}%` }} />
          </>
        )}
        {result && (
          <div className="absolute top-1/2 h-14 w-1 -translate-x-1/2 -translate-y-1/2 rounded bg-emerald-400" style={{ left: `${toX(targetT)}%` }} />
        )}
      </div>
      {result && (
        <>
          <Verdict {...result} />
          <NextButton onClick={() => onResult(result)} />
        </>
      )}
    </div>
  );
}
