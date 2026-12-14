import { useT } from '../core/i18n';
import type { Item } from '../types/game';
import { ItemCard } from './ItemCard';
import { TimerBar } from './TimerBar';
import { Button, Panel, gridColsFor } from './ui';

interface RecallNormalProps {
  candidates: Item[];
  selectedIds: string[];
  limit: number;
  timeLeftMs: number;
  phaseTotalMs: number;
  onToggle: (id: string) => void;
  onSubmit: () => void;
}

export function RecallNormal({
  candidates,
  selectedIds,
  limit,
  timeLeftMs,
  phaseTotalMs,
  onToggle,
  onSubmit,
}: RecallNormalProps) {
  const expired = timeLeftMs <= 0;
  const full = selectedIds.length >= limit;
  const selected = new Set(selectedIds);
  const t = useT();

  return (
    <div className="flex flex-1 flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-white sm:text-3xl">{t('Které předměty jsi viděl?', 'Which items did you see?')}</h2>
          <p className="mt-1 text-slate-400">
            {t('Vyber až', 'Pick up to')} <strong className="text-white">{limit}</strong>.{' '}
            {t('Některé jsou návnady.', 'Some of these are decoys.')}
          </p>
        </div>
        <div
          className={`rounded-2xl px-4 py-2 font-mono text-lg font-bold tabular-nums ring-1 transition ${
            full ? 'bg-emerald-500/20 text-emerald-200 ring-emerald-400/40' : 'bg-white/10 text-white ring-white/10'
          }`}
          aria-live="polite"
        >
          {selectedIds.length} / {limit}
        </div>
      </div>

      <TimerBar remainingMs={timeLeftMs} totalMs={phaseTotalMs} label={t('Vybavování', 'Recall')} />

      <Panel>
        <div className={`grid gap-2.5 sm:gap-3 ${gridColsFor(candidates.length)}`}>
          {candidates.map((item, i) => {
            const isSelected = selected.has(item.id);
            return (
              <ItemCard
                key={item.id}
                item={item}
                index={i}
                size="sm"
                state={isSelected ? 'selected' : 'idle'}
                disabled={expired || (full && !isSelected)}
                onClick={() => onToggle(item.id)}
              />
            );
          })}
        </div>
        {full && (
          <p className="mt-4 text-center text-sm text-emerald-300 animate-fade-up">
            {t('Všechna místa jsou plná. Odznač jeden, nebo odešli.', 'All slots used — deselect one to change your mind, or submit.')}
          </p>
        )}
      </Panel>

      <div className="sticky bottom-4 z-20 flex justify-center">
        <Button onClick={onSubmit} disabled={expired} className="min-w-56 py-4 text-lg">
          {t('Odeslat odpovědi ✓', 'Submit answers ✓')}
        </Button>
      </div>
    </div>
  );
}
