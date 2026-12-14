import { useCallback, useEffect, useRef, useState } from 'react';
import { OnlineRun, personalBest, saveRun } from '../../core/scores';
import { markPlayedToday } from '../../core/streak';
import { fmt } from '../../screens/kit';
import { GameOver, HUD, PlaySurface } from '../common';
import { useT } from '../../core/i18n';
import { speedBonus } from '../run';
import { levelMultiplier, makeLevel, passThreshold, SPEED_MAX, START_LIVES, TARGET_MS, type TaskResult, type TaskSpec } from './levels';
import { AngleTask, DotsTask, SplitTask } from './tasks';

type Phase = 'intro' | 'task' | 'summary' | 'over';

export function PrecisionGame({ user }: { user: string }) {
  const [level, setLevel] = useState(1);
  const [lives, setLives] = useState(START_LIVES);
  const [score, setScore] = useState(0);
  const [phase, setPhase] = useState<Phase>('intro');
  const [tasks, setTasks] = useState<TaskSpec[]>([]);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<TaskResult[]>([]);
  const [attempt, setAttempt] = useState(0);
  const [prevBest] = useState(() => personalBest('precision', user)?.score ?? null);
  const saved = useRef(false);
  const [online] = useState(() => new OnlineRun('precision'));
  const [attemptNo, setAttemptNo] = useState(0);
  useEffect(() => online.begin(), [online, attemptNo]);
  useEffect(() => online.report(score, level), [online, score, level]);
  const t = useT();

  const finishRun = useCallback(
    (finalScore: number, reached: number) => {
      if (saved.current || finalScore <= 0) return;
      saved.current = true;
      saveRun({ game: 'precision', user, score: finalScore, level: reached });
      markPlayedToday();
    },
    [user],
  );

  const scoreRef = useRef(score);
  scoreRef.current = score;
  const levelRef = useRef(level);
  levelRef.current = level;
  useEffect(() => () => finishRun(scoreRef.current, levelRef.current), [finishRun]);

  const startLevel = () => {
    setTasks(makeLevel(level));
    setIndex(0);
    setResults([]);
    setAttempt((a) => a + 1);
    setPhase('task');
  };

  const onResult = (r: TaskResult) => {
    const all = [...results, r];
    setResults(all);
    if (all.length < tasks.length) {
      setIndex((i) => i + 1);
      return;
    }
    setScore((s) => s + levelGain(all, tasks, level));
    setPhase('summary');
  };

  const avg = results.length ? Math.round(results.reduce((a, b) => a + b.score, 0) / results.length) : 0;
  const passed = avg >= passThreshold(level);
  const speed = passed ? speedTotal(results, tasks) : 0;
  const gained = levelGain(results, tasks, level);

  const continueRun = () => {
    if (passed) {
      setLevel((l) => l + 1);
      setPhase('intro');
      return;
    }
    const left = lives - 1;
    setLives(left);
    if (left <= 0) {
      setPhase('over');
      finishRun(score, level);
    } else setPhase('intro');
  };

  const restart = () => {
    saved.current = false;
    setAttemptNo((n) => n + 1);
    setScore(0);
    setLevel(1);
    setLives(START_LIVES);
    setPhase('intro');
  };

  const hearts = (
    <span className="rounded-full bg-white/5 px-3 py-1.5 text-sm ring-1 ring-white/10" aria-label={`${t('Životy', 'Lives')}: ${lives}`}>
      {Array.from({ length: START_LIVES }, (_, i) => (i < lives ? '❤️' : '🖤')).join('')}
    </span>
  );

  const task = tasks[index];
  const NAMES: Record<TaskSpec['kind'], string> = {
    dots: t('⚫ Tečky', '⚫ Dots'),
    angle: t('📐 Úhel', '📐 Angle'),
    split: t('✂️ Řez', '✂️ Split'),
  };

  return (
    <PlaySurface>
      <HUD game="precision" level={level} score={score} extra={hearts} onQuit={() => finishRun(score, level)} />

      {phase === 'intro' && (
        <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center animate-fade-up">
          <div className="text-sm font-bold uppercase tracking-widest text-slate-400">Level {level}</div>
          <div className="text-4xl font-black">{t('3 úkoly přesnosti', '3 precision tasks')}</div>
          <p className="max-w-xs text-slate-400">
            {t('Abys neztratil život, potřebuješ průměr aspoň', 'To keep your life you need an average of at least')}{' '}
            <span className="font-bold text-amber-400">{passThreshold(level)} b</span>. {t('Body násobí', 'Points are multiplied')} ×
            {levelMultiplier(level)}. {t('⚡ Rychlá odpověď = bonus.', '⚡ Quick answers earn a bonus.')}
          </p>
          <button
            type="button"
            onClick={startLevel}
            autoFocus
            className="w-full max-w-xs rounded-2xl bg-linear-to-r from-amber-400 to-orange-500 py-4 text-xl font-black text-slate-950 shadow-lg active:scale-[0.97]"
          >
            {level === 1 && results.length === 0 ? 'Start' : t('Pokračovat', 'Continue')}
          </button>
        </div>
      )}

      {phase === 'task' && task && (
        <div className="mt-3 flex flex-1 flex-col">
          <div className="mb-3 flex justify-center gap-1.5">
            {tasks.map((t, i) => (
              <span
                key={i}
                className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                  i === index ? 'bg-amber-400 text-slate-950' : i < index ? 'bg-white/15 text-slate-300' : 'bg-white/5 text-slate-500'
                }`}
              >
                {NAMES[t.kind]}
              </span>
            ))}
          </div>
          <div key={`${attempt}-${index}`} className="flex flex-1 flex-col animate-fade-up">
            {task.kind === 'dots' && <DotsTask spec={task} onResult={onResult} />}
            {task.kind === 'angle' && <AngleTask spec={task} onResult={onResult} />}
            {task.kind === 'split' && <SplitTask spec={task} onResult={onResult} />}
          </div>
        </div>
      )}

      {phase === 'summary' && (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center animate-fade-up">
          <div className={`text-3xl font-black ${passed ? 'text-emerald-400' : 'text-rose-400'}`}>
            {passed ? `Level ${level} ✓` : lives - 1 > 0 ? t('Ztrácíš život 💔', 'You lose a life 💔') : t('Poslední život pryč 💔', 'Last life gone 💔')}
          </div>
          <div className="w-full max-w-xs space-y-1 rounded-2xl bg-white/5 p-4 text-sm tabular-nums ring-1 ring-white/10">
            {tasks.map((t, i) => (
              <div key={i} className="flex justify-between text-slate-300">
                <span>{NAMES[t.kind]}</span>
                <span>{results[i]?.score ?? 0} b</span>
              </div>
            ))}
            {passed && (
              <div className="flex justify-between text-slate-300">
                <span>{t('⚡ Rychlostní bonus', '⚡ Speed bonus')}</span>
                <span>+{speed}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-white/10 pt-1 text-slate-300">
              <span>{t('Průměr', 'Average')} (limit {passThreshold(level)})</span>
              <span className={passed ? 'text-emerald-400' : 'text-rose-400'}>{avg} b</span>
            </div>
            <div className="flex justify-between text-base font-black text-amber-300">
              <span>{t('Body', 'Points')} ×{levelMultiplier(level)}</span>
              <span>+{fmt(gained)}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={continueRun}
            autoFocus
            className="w-full max-w-xs rounded-2xl bg-linear-to-r from-amber-400 to-orange-500 py-4 text-xl font-black text-slate-950 shadow-lg active:scale-[0.97]"
          >
            {passed ? t('Další level →', 'Next level →') : lives - 1 > 0 ? t('Zkusit level znovu', 'Retry level') : t('Výsledek', 'Result')}
          </button>
        </div>
      )}

      {phase === 'over' && (
        <GameOver game="precision" title={t('💔 Došly životy', '💔 Out of lives')} score={score} level={level} previousBest={prevBest} onAgain={restart} />
      )}
    </PlaySurface>
  );
}

const speedTotal = (results: TaskResult[], tasks: TaskSpec[]) =>
  results.reduce((a, r, i) => a + (tasks[i] ? speedBonus(r.ms, TARGET_MS[tasks[i].kind], SPEED_MAX) : 0), 0);

/** Task points (+ speed bonus when the level is passed) × level multiplier. */
function levelGain(results: TaskResult[], tasks: TaskSpec[], level: number): number {
  const sum = results.reduce((a, b) => a + b.score, 0);
  const avg = results.length ? Math.round(sum / results.length) : 0;
  const bonus = avg >= passThreshold(level) ? speedTotal(results, tasks) : 0;
  return Math.round((sum + bonus) * levelMultiplier(level));
}
