import { useT } from '../core/i18n';
import { fmt } from '../screens/kit';
import { DIFFICULTY_CONFIG, PASS_THRESHOLD, POINTS_PER_ITEM } from '../data/gameConfig';
import type { Item, LeaderboardEntry, RoundResult, RunStats } from '../types/game';
import { ItemCard } from './ItemCard';
import { Leaderboard } from './Leaderboard';
import { Button, Panel, gridColsFor } from './ui';

interface ResultsScreenProps {
  result: RoundResult;
  run: RunStats;
  targets: Item[];
  itemsById: ReadonlyMap<string, Item>;
  leaderboard: LeaderboardEntry[];
  nextRoundItemCount: number;
  onNextRound: () => void;
  onRestart: () => void;
  onMenu: () => void;
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <div className="rounded-2xl bg-white/[0.05] p-3 text-center ring-1 ring-white/10 sm:p-4">
      <div className={`font-mono text-2xl font-black tabular-nums sm:text-3xl ${accent ?? 'text-white'}`}>{value}</div>
      <div className="mt-1 text-xs font-medium uppercase tracking-wide text-slate-400">{label}</div>
    </div>
  );
}

export function ResultsScreen({
  result,
  run,
  targets,
  itemsById,
  leaderboard,
  nextRoundItemCount,
  onNextRound,
  onRestart,
  onMenu,
}: ResultsScreenProps) {
  const cfg = DIFFICULTY_CONFIG[result.difficulty];
  const correct = new Set(result.correctIds);
  const wrongItems = result.wrongIds.map((id) => itemsById.get(id)).filter((i): i is Item => Boolean(i));
  const accuracyPct = Math.round(result.accuracy * 100);
  const seconds = (result.recallTimeMs / 1000).toFixed(1);
  const perfect = result.correctIds.length === result.targetIds.length && result.wrongIds.length === 0;

  const t = useT();
  const headline = perfect
    ? t('Dokonalá paměť!', 'Perfect recall!')
    : result.passed
      ? t(`Kolo ${result.round} splněno!`, `Round ${result.round} cleared!`)
      : t('Konec hry', 'Run over');
  const emoji = perfect ? '🤩' : result.passed ? '🎉' : '💭';

  return (
    <div className="flex flex-1 flex-col gap-5">
      {/* Hero */}
      <Panel className="overflow-hidden text-center">
        <div
          className={`pointer-events-none absolute -top-24 left-1/2 h-48 w-96 -translate-x-1/2 rounded-full bg-linear-to-r opacity-30 blur-3xl ${cfg.accent}`}
        />
        <div className="emoji relative text-6xl animate-pop-in">{emoji}</div>
        <h2 className="relative mt-2 text-3xl font-black text-white sm:text-4xl">{headline}</h2>
        {result.timedOut && <p className="relative mt-1 text-sm text-amber-300">{t('⏰ Čas vypršel, odpovědi se odeslaly samy.', '⏰ Time ran out — answers were auto-submitted.')}</p>}
        {!result.passed && (
          <p className="relative mt-1 text-sm text-slate-400">
            {t(
              `Pro pokračování potřebuješ aspoň ${Math.round(PASS_THRESHOLD * 100)} % přesnost.`,
              `You need at least ${Math.round(PASS_THRESHOLD * 100)}% accuracy to continue.`,
            )}
          </p>
        )}
        <div className="relative mt-4 bg-linear-to-r from-violet-300 via-fuchsia-300 to-amber-200 bg-clip-text font-mono text-6xl font-black tabular-nums text-transparent">
          +{fmt(result.total)}
        </div>
        <p className="relative mt-1 text-sm text-slate-400">
          {result.correctIds.length} × {POINTS_PER_ITEM} × {cfg.multiplier} = {fmt(result.base)}
          {result.speedBonus > 0 && ` + ⚡ ${t('rychlostní bonus', 'speed bonus')} ${fmt(result.speedBonus)}`}
        </p>
        <p className="relative mt-3 text-slate-300">
          {t('Celkem', 'Run total')}: <strong className="text-white">{fmt(run.totalScore)}</strong> {t('b', 'pts')} ·{' '}
          {run.roundsPlayed} {t('kol', run.roundsPlayed === 1 ? 'round' : 'rounds')}
        </p>
      </Panel>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat
          label={t('Přesnost', 'Accuracy')}
          value={`${accuracyPct}%`}
          accent={accuracyPct >= 80 ? 'text-emerald-300' : accuracyPct >= 50 ? 'text-amber-300' : 'text-rose-300'}
        />
        <Stat label={t('Správně', 'Correct')} value={`${result.correctIds.length}/${result.targetIds.length}`} />
        <Stat label={t('Chybné volby', 'Wrong picks')} value={String(result.wrongIds.length)} accent={result.wrongIds.length ? 'text-rose-300' : undefined} />
        <Stat label={t('Čas vybavení', 'Recall time')} value={`${seconds}s`} />
      </div>

      {/* Answer review */}
      <Panel>
        <h3 className="mb-3 flex items-center gap-3 text-sm font-semibold uppercase tracking-wide text-slate-400">
          {t('Předměty k zapamatování', 'Items to remember')}
          <span className="flex gap-3 text-xs normal-case tracking-normal">
            <span className="text-emerald-300">✓ {t('nalezeno', 'found')}</span>
            <span className="text-slate-400">? {t('chybí', 'missed')}</span>
          </span>
        </h3>
        <div className={`grid gap-2.5 sm:gap-3 ${gridColsFor(targets.length)} ${targets.length <= 8 ? 'max-w-2xl' : ''}`}>
          {targets.map((item, i) => (
            <ItemCard key={item.id} item={item} index={i} size="sm" state={correct.has(item.id) ? 'correct' : 'missed'} />
          ))}
        </div>
        {wrongItems.length > 0 && (
          <>
            <h3 className="mb-3 mt-6 text-sm font-semibold uppercase tracking-wide text-rose-300">✕ {t('Nebylo v sadě', 'Not in the set')}</h3>
            <div className={`grid gap-2.5 sm:gap-3 ${gridColsFor(targets.length)} ${targets.length <= 8 ? 'max-w-2xl' : ''}`}>
              {wrongItems.map((item, i) => (
                <ItemCard key={item.id} item={item} index={i} size="sm" state="wrong" />
              ))}
            </div>
          </>
        )}
      </Panel>

      {/* Actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
        {result.passed ? (
          <Button onClick={onNextRound} className="py-4 text-lg sm:min-w-64" autoFocus>
            {t(`Další kolo · ${nextRoundItemCount} předmětů →`, `Next round · ${nextRoundItemCount} items →`)}
          </Button>
        ) : (
          <Button onClick={onRestart} className="py-4 text-lg sm:min-w-64" autoFocus>
            ↻ {t('Nová hra', 'New run')}
          </Button>
        )}
        {result.passed && (
          <Button variant="secondary" onClick={onRestart}>
            ↻ {t('Znovu od 1. kola', 'Restart from round 1')}
          </Button>
        )}
        <Button variant="ghost" onClick={onMenu}>
          {t('Menu', 'Menu')}
        </Button>
      </div>

      <Panel>
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-400">
          🏆 {t('Nejlepší výsledky', 'Top scores')} · {t.pick(cfg.label)}
        </h3>
        <Leaderboard entries={leaderboard} difficulty={result.difficulty} highlightId={run.runId} limit={5} />
      </Panel>
    </div>
  );
}
