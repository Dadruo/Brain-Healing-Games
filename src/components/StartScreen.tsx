import { useState } from 'react';
import { useT } from '../core/i18n';
import { DIFFICULTIES, DIFFICULTY_CONFIG, MAX_NAME_LENGTH } from '../data/gameConfig';
import { ITEMS } from '../data/items';
import type { Difficulty, LeaderboardEntry } from '../types/game';
import { Leaderboard } from './Leaderboard';
import { Button, Panel } from './ui';

interface StartScreenProps {
  player: string;
  difficulty: Difficulty;
  leaderboard: LeaderboardEntry[];
  onPlayerChange: (name: string) => void;
  onDifficultyChange: (d: Difficulty) => void;
  onStart: () => void;
  onClearLeaderboard: () => void;
}

type Tab = 'play' | 'leaderboard';

const HERO_ITEMS = ['donut', 'rocket', 'fox', 'rainbow', 'guitar', 'crown'].map(
  (id) => ITEMS.find((i) => i.id === id)!,
);

const STEPS = [
  { icon: '👁️', title: { cs: 'Dívej se', en: 'Look' }, text: { cs: 'Předměty se ukážou na pár sekund.', en: 'Items appear for a few seconds.' } },
  { icon: '🙈', title: { cs: 'Zakrytí', en: 'Cover' }, text: { cs: 'Opona je schová.', en: 'A curtain hides them.' } },
  { icon: '🧠', title: { cs: 'Vybav si', en: 'Recall' }, text: { cs: 'Napiš nebo vyber, co jsi viděl.', en: 'Name or pick what you saw.' } },
];

export function StartScreen({
  player,
  difficulty,
  leaderboard,
  onPlayerChange,
  onDifficultyChange,
  onStart,
  onClearLeaderboard,
}: StartScreenProps) {
  const [tab, setTab] = useState<Tab>('play');
  const canStart = player.trim().length > 0;
  const t = useT();

  return (
    <div className="flex flex-1 flex-col items-center animate-fade-up">
      {/* Hero */}
      <div className="mt-2 flex gap-2 sm:gap-3" aria-hidden>
        {HERO_ITEMS.map((item, i) => (
          <div
            key={item.id}
            className={`grid h-11 w-11 place-items-center rounded-2xl bg-linear-to-br shadow-lg ring-1 ring-white/20 animate-float sm:h-14 sm:w-14 ${item.color}`}
            style={{ animationDelay: `${i * -0.7}s` }}
          >
            <span className="emoji text-2xl sm:text-3xl">{item.icon}</span>
          </div>
        ))}
      </div>
      <h1 className="mt-6 text-center text-5xl font-black tracking-tight sm:text-6xl">
        <span className="bg-linear-to-r from-violet-300 via-fuchsia-300 to-amber-200 bg-clip-text text-transparent">
          {t('Fotopaměť', 'Snapshot')}
        </span>
      </h1>
      <p className="mt-3 max-w-md text-center text-slate-300">
        {t(
          'Trénuj vizuální paměť. Pozorně se dívej, zapamatuj si vše a vybav si to dřív, než vyprší čas.',
          'Train your visual memory. Look closely, remember everything, then recall it before time runs out.',
        )}
      </p>

      {/* Tabs */}
      <div className="mt-8 inline-flex rounded-2xl bg-white/5 p-1 ring-1 ring-white/10" role="tablist">
        {(
          [
            ['play', t('🎮 Hrát', '🎮 Play')],
            ['leaderboard', t('🏆 Žebříček', '🏆 Leaderboard')],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`rounded-xl px-5 py-2 text-sm font-semibold transition ${
              tab === key ? 'bg-white text-slate-900 shadow-lg' : 'text-slate-300 hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <Panel className="mt-6 w-full max-w-2xl">
        {tab === 'play' ? (
          <form
            className="space-y-6"
            onSubmit={(e) => {
              e.preventDefault();
              if (canStart) onStart();
            }}
          >
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-300">{t('Tvoje přezdívka', 'Your nickname')}</span>
              <input
                value={player}
                onChange={(e) => onPlayerChange(e.target.value)}
                maxLength={MAX_NAME_LENGTH}
                placeholder={t('např. Orlí oko', 'e.g. Eagle Eye')}
                autoComplete="nickname"
                className="w-full rounded-2xl border border-white/10 bg-slate-900/70 px-4 py-3 text-lg text-white placeholder:text-slate-500 focus:border-fuchsia-400 focus:outline-none focus:ring-4 focus:ring-fuchsia-500/20"
              />
            </label>

            <fieldset>
              <legend className="mb-2 text-sm font-semibold text-slate-300">{t('Obtížnost', 'Difficulty')}</legend>
              <div className="grid gap-3 sm:grid-cols-2" role="radiogroup">
                {DIFFICULTIES.map((d) => {
                  const cfg = DIFFICULTY_CONFIG[d];
                  const selected = d === difficulty;
                  return (
                    <button
                      key={d}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => onDifficultyChange(d)}
                      className={`relative overflow-hidden rounded-2xl p-4 text-left transition duration-200 ${
                        selected
                          ? 'bg-white/10 ring-2 ring-white shadow-xl'
                          : 'bg-white/[0.03] ring-1 ring-white/10 hover:bg-white/[0.07]'
                      }`}
                    >
                      <span className={`absolute inset-x-0 top-0 h-1 bg-linear-to-r ${cfg.accent}`} />
                      <div className="flex items-center gap-3">
                        <span
                          className={`emoji grid h-11 w-11 place-items-center rounded-xl bg-linear-to-br text-2xl shadow ${cfg.accent}`}
                        >
                          {cfg.icon}
                        </span>
                        <div>
                          <div className="text-lg font-bold text-white">{t.pick(cfg.label)}</div>
                          <div className="text-sm text-slate-400">{t.pick(cfg.tagline)}</div>
                        </div>
                        {selected && (
                          <span className="ml-auto grid h-6 w-6 place-items-center rounded-full bg-white text-xs font-black text-slate-900">
                            ✓
                          </span>
                        )}
                      </div>
                      <ul className="mt-3 space-y-1 text-sm text-slate-300">
                        <li>
                          📦 {cfg.startItems} → {cfg.maxItems} {t('předmětů', 'items')}
                        </li>
                        <li>⏱️ {cfg.exposureMs / 1000} s {t('na zapamatování', 'to memorize')}</li>
                        <li>🎯 {t.pick(cfg.recallLabel)}</li>
                        <li>⚡ {t('rychlá odpověď = bonus', 'quick answer = bonus')}</li>
                        <li>✨ ×{cfg.multiplier} {t('body', 'points')}</li>
                      </ul>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <Button type="submit" disabled={!canStart} className="w-full py-4 text-lg">
              {t('Začít hru', 'Start game')} <span aria-hidden>→</span>
            </Button>
            {!canStart && <p className="-mt-3 text-center text-xs text-slate-400">{t('Pro start zadej přezdívku.', 'Enter a nickname to start.')}</p>}

            <div className="grid grid-cols-3 gap-2 border-t border-white/10 pt-5">
              {STEPS.map((s) => (
                <div key={s.title.en} className="text-center">
                  <div className="emoji text-2xl">{s.icon}</div>
                  <div className="mt-1 text-sm font-semibold text-white">{t.pick(s.title)}</div>
                  <div className="text-xs text-slate-400">{t.pick(s.text)}</div>
                </div>
              ))}
            </div>
          </form>
        ) : (
          <Leaderboard entries={leaderboard} onClear={onClearLeaderboard} limit={15} />
        )}
      </Panel>
    </div>
  );
}
