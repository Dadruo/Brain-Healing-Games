interface TimerBarProps {
  remainingMs: number;
  totalMs: number;
  label: string;
}

export function TimerBar({ remainingMs, totalMs, label }: TimerBarProps) {
  const ratio = totalMs > 0 ? Math.min(1, Math.max(0, remainingMs / totalMs)) : 0;
  const urgent = ratio <= 0.3;
  const seconds = Math.ceil(remainingMs / 1000);

  return (
    <div className="w-full">
      <div className="mb-2 flex items-baseline justify-between text-sm">
        <span className="font-medium text-slate-300">{label}</span>
        <span
          className={`font-mono text-lg font-bold tabular-nums transition-colors ${urgent ? 'text-rose-400' : 'text-white'}`}
          aria-live="off"
        >
          {seconds}s
        </span>
      </div>
      <div
        className="h-3 w-full overflow-hidden rounded-full bg-white/10 ring-1 ring-white/10"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={Math.round(totalMs / 1000)}
        aria-valuenow={seconds}
      >
        <div
          className={`h-full rounded-full bg-linear-to-r transition-[width] duration-100 ease-linear ${
            urgent ? 'from-rose-500 to-orange-400' : 'from-emerald-400 via-cyan-400 to-violet-400'
          }`}
          style={{ width: `${ratio * 100}%` }}
        />
      </div>
    </div>
  );
}
