import { useT } from '../core/i18n';
import { fmt } from '../screens/kit';
import { useKimGame } from '../hooks/useKimGame';
import { MemorizeScreen } from './MemorizeScreen';
import { RecallHard } from './RecallHard';
import { RecallNormal } from './RecallNormal';
import { ResultsScreen } from './ResultsScreen';
import { StartScreen } from './StartScreen';
import { Pill } from './ui';

function Backdrop() {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden>
      <div className="absolute -left-32 -top-40 h-[28rem] w-[28rem] rounded-full bg-fuchsia-600/25 blur-3xl animate-blob" />
      <div
        className="absolute -right-24 top-1/3 h-[26rem] w-[26rem] rounded-full bg-violet-600/25 blur-3xl animate-blob"
        style={{ animationDelay: '-6s' }}
      />
      <div
        className="absolute -bottom-40 left-1/4 h-[24rem] w-[24rem] rounded-full bg-cyan-500/15 blur-3xl animate-blob"
        style={{ animationDelay: '-12s' }}
      />
      <div
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.6) 1px, transparent 1px)',
          backgroundSize: '44px 44px',
          maskImage: 'radial-gradient(ellipse at center, black 30%, transparent 75%)',
        }}
      />
    </div>
  );
}

export default function KimGameApp() {
  const { state, config, timeLeftMs, phaseTotalMs, leaderboard, itemsById, nextRoundItemCount, actions } =
    useKimGame();
  const t = useT();

  const isStage = state.phase === 'ready' || state.phase === 'memorize' || state.phase === 'covering';
  // Screens that share a key keep their DOM (so the curtain can animate across phases).
  const screenKey = `${state.run.runId}-${state.round}-${isStage ? 'stage' : state.phase}`;

  return (
    <div className="relative min-h-screen bg-slate-950 font-sans text-slate-100 antialiased selection:bg-fuchsia-500/40">
      <Backdrop />
      <main className="relative mx-auto flex min-h-screen w-full max-w-5xl flex-col px-4 py-6 sm:px-6 sm:py-10">
        {state.phase === 'menu' ? (
          <StartScreen
            player={state.player}
            difficulty={state.difficulty}
            leaderboard={leaderboard}
            onPlayerChange={actions.setPlayer}
            onDifficultyChange={actions.setDifficulty}
            onStart={actions.startRun}
            onClearLeaderboard={actions.clearLeaderboard}
          />
        ) : (
          <>
            <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="emoji grid h-10 w-10 place-items-center rounded-xl bg-linear-to-br from-violet-500 to-fuchsia-600 text-xl shadow-lg">
                  📸
                </div>
                <div className="leading-tight">
                  <div className="text-xs text-slate-400">{t('Fotopaměť', 'Snapshot')}</div>
                  <div className="font-semibold text-white">{state.player}</div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Pill className={`bg-linear-to-r text-white ring-0 ${config.accent}`}>
                  {config.icon} {t.pick(config.label)}
                </Pill>
                <Pill>{t('Kolo', 'Round')} {state.round}</Pill>
                <Pill>
                  {state.targets.length} {t('předmětů', 'items')}
                </Pill>
                <Pill>⭐ {fmt(state.run.totalScore)}</Pill>
                <button
                  type="button"
                  onClick={actions.backToMenu}
                  className="rounded-full px-3 py-1 text-xs font-semibold text-slate-400 transition hover:bg-white/10 hover:text-white"
                >
                  ✕ {t('Ukončit', 'Quit')}
                </button>
              </div>
            </header>

            <section key={screenKey} className="flex flex-1 flex-col animate-fade-up">
              {isStage && (
                <MemorizeScreen
                  phase={state.phase}
                  items={state.targets}
                  config={config}
                  timeLeftMs={timeLeftMs}
                  phaseTotalMs={phaseTotalMs}
                />
              )}

              {state.phase === 'recall' && state.difficulty === 'normal' && (
                <RecallNormal
                  candidates={state.candidates}
                  selectedIds={state.selectedIds}
                  limit={state.targets.length}
                  timeLeftMs={timeLeftMs}
                  phaseTotalMs={phaseTotalMs}
                  onToggle={actions.toggleItem}
                  onSubmit={actions.submitRecall}
                />
              )}

              {state.phase === 'recall' && state.difficulty === 'hard' && (
                <RecallHard
                  answers={state.typedAnswers}
                  itemsById={itemsById}
                  limit={state.targets.length}
                  timeLeftMs={timeLeftMs}
                  phaseTotalMs={phaseTotalMs}
                  onAdd={actions.addAnswers}
                  onRemove={actions.removeAnswer}
                  onSubmit={actions.submitRecall}
                />
              )}

              {state.phase === 'results' && state.lastResult && (
                <ResultsScreen
                  result={state.lastResult}
                  run={state.run}
                  targets={state.targets}
                  itemsById={itemsById}
                  leaderboard={leaderboard}
                  nextRoundItemCount={nextRoundItemCount}
                  onNextRound={actions.nextRound}
                  onRestart={actions.startRun}
                  onMenu={actions.backToMenu}
                />
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
