import { useEffect, useState } from 'react';
import { useT } from '../core/i18n';
import { fmt } from '../screens/kit';
import { DIFFICULTIES, DIFFICULTY_CONFIG } from '../data/gameConfig';
import type { Difficulty, LeaderboardEntry } from '../types/game';

type Filter = Difficulty | 'all';

interface LeaderboardProps {
  entries: LeaderboardEntry[];
  /** Fixed filter (no tabs) when provided. */
  difficulty?: Difficulty;
  highlightId?: string;
  limit?: number;
  onClear?: () => void;
}

const MEDALS = ['🥇', '🥈', '🥉'];

export function Leaderboard({ entries, difficulty, highlightId, limit = 10, onClear }: LeaderboardProps) {
  const [filter, setFilter] = useState<Filter>(difficulty ?? 'all');
  const [confirming, setConfirming] = useState(false);
  const t = useT();
  const active: Filter = difficulty ?? filter;

  // Two-step "clear" that resets itself (no blocking confirm() dialogs).
  useEffect(() => {
    if (!confirming) return;
    const id = window.setTimeout(() => setConfirming(false), 3000);
    return () => window.clearTimeout(id);
  }, [confirming]);

  const rows = entries.filter((e) => active === 'all' || e.difficulty === active).slice(0, limit);

  return (
    <div>
      {!difficulty && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl bg-white/5 p-1 ring-1 ring-white/10" role="tablist">
            {(['all', ...DIFFICULTIES] as Filter[]).map((f) => (
              <button
                key={f}
                type="button"
                role="tab"
                aria-selected={active === f}
                onClick={() => setFilter(f)}
                className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                  active === f ? 'bg-white text-slate-900 shadow' : 'text-slate-300 hover:text-white'
                }`}
              >
                {f === 'all' ? t('Vše', 'All') : t.pick(DIFFICULTY_CONFIG[f].label)}
              </button>
            ))}
          </div>
          {onClear && entries.length > 0 && (
            <button
              type="button"
              onClick={() => (confirming ? (onClear(), setConfirming(false)) : setConfirming(true))}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                confirming ? 'bg-rose-500 text-white' : 'text-slate-400 hover:bg-white/10 hover:text-white'
              }`}
            >
              {confirming ? t('Klepni znovu pro smazání', 'Tap again to clear') : t('Smazat výsledky', 'Clear scores')}
            </button>
          )}
        </div>
      )}

      {rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 px-4 py-10 text-center text-slate-400">
          <div className="emoji mb-2 text-4xl">🏁</div>
          {t('Zatím žádné výsledky. Buď první!', 'No scores yet — be the first!')}
        </div>
      ) : (
        <ol className="space-y-2">
          {rows.map((entry, i) => {
            const cfg = DIFFICULTY_CONFIG[entry.difficulty];
            const highlighted = entry.id === highlightId;
            return (
              <li
                key={entry.id}
                className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 ring-1 transition sm:px-4 ${
                  highlighted ? 'bg-fuchsia-500/20 ring-fuchsia-400/60' : 'bg-white/[0.04] ring-white/10'
                }`}
              >
                <span className="emoji w-8 text-center text-lg font-bold text-slate-300">{MEDALS[i] ?? i + 1}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-semibold text-white">{entry.player}</span>
                    {active === 'all' && (
                      <span
                        className={`rounded-full bg-linear-to-r px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white ${cfg.accent}`}
                      >
                        {t.pick(cfg.label)}
                      </span>
                    )}
                    {highlighted && <span className="text-[10px] font-bold uppercase text-fuchsia-300">{t('Ty', 'You')}</span>}
                  </div>
                  <div className="text-xs text-slate-400">
                    {entry.rounds} {t('kol', entry.rounds === 1 ? 'round' : 'rounds')} · {Math.round(entry.accuracy * 100)}%{' '}
                    {t('přesnost', 'accuracy')} · {new Date(entry.date).toLocaleDateString(t.lang === 'cs' ? 'cs-CZ' : 'en-US')}
                  </div>
                </div>
                <span className="font-mono text-lg font-bold tabular-nums text-white">
                  {fmt(entry.score)}
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
