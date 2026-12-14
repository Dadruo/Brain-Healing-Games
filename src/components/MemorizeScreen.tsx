import { useT } from '../core/i18n';
import type { DifficultyConfig, GamePhase, Item } from '../types/game';
import { ItemCard } from './ItemCard';
import { TimerBar } from './TimerBar';
import { Panel, gridColsFor } from './ui';

interface MemorizeScreenProps {
  phase: GamePhase; // 'ready' | 'memorize' | 'covering'
  items: Item[];
  config: DifficultyConfig;
  timeLeftMs: number;
  phaseTotalMs: number;
}

const CURTAIN_STRIPES = {
  backgroundImage:
    'repeating-linear-gradient(90deg, rgba(255,255,255,0.08) 0 2px, transparent 2px 46px), radial-gradient(circle at 50% 0%, rgba(255,255,255,0.25), transparent 60%), linear-gradient(to bottom, #7c3aed, #c026d3 55%, #f43f5e)',
};

export function MemorizeScreen({ phase, items, config, timeLeftMs, phaseTotalMs }: MemorizeScreenProps) {
  const ready = phase === 'ready';
  const covered = phase === 'covering';
  const countdown = Math.max(1, Math.ceil(timeLeftMs / 1000));
  const t = useT();

  return (
    <div className="flex flex-1 flex-col gap-5">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-white sm:text-3xl">
          {ready
            ? t('Připrav se…', 'Get ready…')
            : covered
              ? t('Zakryto!', 'Covered!')
              : t(`Zapamatuj si ${items.length} předmětů`, `Memorize ${items.length} items`)}
        </h2>
        <p className="mt-1 text-slate-400">
          {ready
            ? t(
                `${items.length} předmětů · ${config.exposureMs / 1000} s na prohlédnutí`,
                `${items.length} items · ${config.exposureMs / 1000} seconds to look`,
              )
            : covered
              ? t('Drž je v hlavě…', 'Hold them in your mind…')
              : config.multiplier > 1
                ? t('Vyfoť si je očima, budeš psát jejich názvy.', 'Snapshot it — you will need to type their names.')
                : t('Prohlédni si každý předmět a jeho místo v mřížce.', 'Look at each item and its place in the grid.')}
        </p>
      </div>

      {!ready && (
        <TimerBar
          remainingMs={covered ? 0 : timeLeftMs}
          totalMs={covered ? 1 : phaseTotalMs}
          label={covered ? t('Čas vypršel', "Time's up") : t('Prohlížení', 'Exposure')}
        />
      )}

      <Panel className="overflow-hidden">
        {ready ? (
          <div className="grid min-h-72 place-items-center">
            <div className="text-center">
              <div
                key={countdown}
                className="bg-linear-to-br from-violet-300 to-fuchsia-400 bg-clip-text text-9xl font-black text-transparent animate-pop-in"
              >
                {countdown}
              </div>
              <p className="mt-2 text-slate-400">{t('Zaměř oči na hrací plochu', 'Focus your eyes on the board')}</p>
            </div>
          </div>
        ) : (
          <div
            className={`mx-auto grid gap-3 sm:gap-4 ${gridColsFor(items.length)} ${items.length <= 8 ? 'max-w-2xl' : ''}`}
          >
            {items.map((item, i) => (
              <ItemCard key={item.id} item={item} index={i} size={items.length > 12 ? 'md' : 'lg'} />
            ))}
          </div>
        )}

        {/* The curtain: always mounted so the transform transition animates. */}
        <div
          aria-hidden={!covered}
          className={`absolute inset-0 z-10 flex flex-col items-center justify-center rounded-3xl transition-transform duration-700 ease-[cubic-bezier(0.65,0,0.35,1)] ${
            covered ? 'translate-y-0' : '-translate-y-[105%]'
          }`}
          style={CURTAIN_STRIPES}
        >
          <span className="emoji text-7xl drop-shadow-lg">🙈</span>
          <p className="mt-3 text-xl font-bold text-white drop-shadow">{t('Žádné koukání!', 'No peeking!')}</p>
          <span className="absolute inset-x-0 bottom-0 h-3 bg-[radial-gradient(circle_at_12px_0,transparent_10px,rgba(0,0,0,0.25)_11px)] bg-[length:24px_12px]" />
        </div>
      </Panel>
    </div>
  );
}
