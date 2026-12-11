import { useRef, useState, type KeyboardEvent } from 'react';
import { useT, type T } from '../core/i18n';
import { itemName } from '../data/items';
import type { AddAnswerResult, Item, TypedAnswer } from '../types/game';
import { TimerBar } from './TimerBar';
import { Button, Panel } from './ui';

interface RecallHardProps {
  answers: TypedAnswer[];
  itemsById: ReadonlyMap<string, Item>;
  limit: number;
  timeLeftMs: number;
  phaseTotalMs: number;
  onAdd: (raw: string) => AddAnswerResult[];
  onRemove: (answerId: string) => void;
  onSubmit: () => void;
}

type Tone = 'success' | 'warn' | 'error';
interface Feedback {
  tone: Tone;
  text: string;
  key: number;
}

const TONE_CLASS: Record<Tone, string> = {
  success: 'text-emerald-300',
  warn: 'text-amber-300',
  error: 'text-rose-300',
};

function describe(results: AddAnswerResult[], t: T): Omit<Feedback, 'key'> | null {
  const nm = (item: Item) => itemName(item, t.lang);
  if (results.length === 0) return null;
  if (results.length > 1) {
    const added = results.filter((r) => r.status === 'added').length;
    const rejected = results.length - added;
    return {
      tone: rejected ? 'warn' : 'success',
      text: t(
        `Přidáno ${added}${rejected ? ` · ${rejected} nepřidáno` : ''}`,
        `Added ${added}${rejected ? ` · ${rejected} not added` : ''}`,
      ),
    };
  }
  const r = results[0];
  switch (r.status) {
    case 'added':
      return {
        tone: 'success',
        text: r.corrected ? `“${r.raw}” → ${r.item.icon} ${nm(r.item)}` : `${r.item.icon} ${nm(r.item)} ${t('přidáno', 'added')}`,
      };
    case 'duplicate':
      return { tone: 'warn', text: `${r.item.icon} ${nm(r.item)} ${t('už v seznamu máš', 'is already on your list')}` };
    case 'limit':
      return { tone: 'warn', text: t('Všechna místa jsou plná. Jedno odeber, nebo odešli.', 'All answer slots are used — remove one or submit.') };
    case 'unknown':
      return { tone: 'error', text: t(`„${r.raw}“ neznám. Zkus jiný název.`, `“${r.raw}” isn't a known item — try another spelling.`) };
    case 'closed':
      return { tone: 'error', text: t('Čas vypršel!', "Time's up!") };
  }
}

export function RecallHard({
  answers,
  itemsById,
  limit,
  timeLeftMs,
  phaseTotalMs,
  onAdd,
  onRemove,
  onSubmit,
}: RecallHardProps) {
  const [value, setValue] = useState('');
  const t = useT();
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const shakeRef = useRef<HTMLDivElement>(null);
  const expired = timeLeftMs <= 0;
  const full = answers.length >= limit;

  function commit(text: string): string {
    const results = onAdd(text);
    const fb = describe(results, t);
    if (fb) setFeedback({ ...fb, key: Date.now() });
    if (fb?.tone === 'error') shake();
    // Keep only the tokens that were not recognized, so the player can fix the spelling.
    return results
      .filter((r) => r.status === 'unknown')
      .map((r) => r.raw)
      .join(', ');
  }

  // Web Animations API: shakes without remounting the input (keeps focus & caret).
  function shake() {
    shakeRef.current?.animate(
      [
        { transform: 'translateX(0)' },
        { transform: 'translateX(-6px)' },
        { transform: 'translateX(6px)' },
        { transform: 'translateX(-4px)' },
        { transform: 'translateX(0)' },
      ],
      { duration: 360, easing: 'ease-in-out' },
    );
  }

  function handleChange(next: string) {
    // Commit everything before the last comma (supports typing "cat, dog," and pasting lists).
    const cut = Math.max(next.lastIndexOf(','), next.lastIndexOf(';'));
    if (cut === -1) {
      setValue(next);
      return;
    }
    const leftover = commit(next.slice(0, cut));
    const tail = next.slice(cut + 1).trimStart();
    setValue(leftover ? (tail ? `${leftover}, ${tail}` : leftover) : tail);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (value.trim()) setValue(commit(value));
      else if (answers.length) onSubmit();
    } else if (e.key === 'Backspace' && value === '' && answers.length) {
      onRemove(answers[answers.length - 1].id);
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-white sm:text-3xl">{t('Napiš, co si pamatuješ', 'Type what you remember')}</h2>
          <p className="mt-1 text-slate-400">
            {t('Stiskni', 'Press')} <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-xs">Enter</kbd>{' '}
            {t(
              'nebo piš čárky. Malé překlepy nevadí, fungují české i anglické názvy.',
              'or use commas. Small typos are fine — English or Czech names work.',
            )}
          </p>
        </div>
        <div
          className={`rounded-2xl px-4 py-2 font-mono text-lg font-bold tabular-nums ring-1 transition ${
            full ? 'bg-emerald-500/20 text-emerald-200 ring-emerald-400/40' : 'bg-white/10 text-white ring-white/10'
          }`}
        >
          {answers.length} / {limit}
        </div>
      </div>

      <TimerBar remainingMs={timeLeftMs} totalMs={phaseTotalMs} label={t('Vybavování', 'Recall')} />

      <Panel>
        <div ref={shakeRef}>
          <input
            ref={inputRef}
            autoFocus
            value={value}
            disabled={expired}
            onChange={(e) => handleChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={full ? t('Všechna místa plná', 'All slots used') : t('např. kobliha, raketa, tučňák…', 'e.g. donut, rocket, penguin…')}
            aria-label={t('Napiš název předmětu', 'Type an item name')}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="done"
            className="w-full rounded-2xl border border-white/10 bg-slate-900/70 px-5 py-4 text-xl text-white placeholder:text-slate-500 focus:border-fuchsia-400 focus:outline-none focus:ring-4 focus:ring-fuchsia-500/20 disabled:opacity-50"
          />
        </div>
        <p className={`mt-2 min-h-6 text-sm ${feedback ? TONE_CLASS[feedback.tone] : ''}`} aria-live="polite">
          {feedback?.text}
        </p>

        <div className="mt-4 flex min-h-24 flex-wrap content-start gap-2">
          {answers.length === 0 && (
            <p className="w-full py-6 text-center text-slate-500">{t('Tady se objeví tvoje odpovědi.', 'Your answers will appear here as chips.')}</p>
          )}
          {answers.map((a) => {
            const item = itemsById.get(a.itemId);
            if (!item) return null;
            return (
              <span
                key={a.id}
                title={t(`Napsal jsi „${a.raw}“`, `You typed “${a.raw}”`)}
                className={`inline-flex items-center gap-2 rounded-full bg-linear-to-r py-1.5 pl-2 pr-1.5 text-sm font-semibold text-white shadow-lg ring-1 ring-white/20 animate-pop-in ${item.color}`}
              >
                <span className="emoji text-xl">{item.icon}</span>
                <span className="drop-shadow-[0_1px_1px_rgba(0,0,0,0.5)]">{itemName(item, t.lang)}</span>
                <button
                  type="button"
                  onClick={() => {
                    onRemove(a.id);
                    inputRef.current?.focus();
                  }}
                  disabled={expired}
                  className="grid h-6 w-6 place-items-center rounded-full bg-black/25 text-xs transition hover:bg-black/40"
                  aria-label={`${t('Odebrat', 'Remove')} ${itemName(item, t.lang)}`}
                >
                  ✕
                </button>
              </span>
            );
          })}
        </div>
      </Panel>

      <div className="sticky bottom-4 z-20 flex justify-center">
        <Button onClick={onSubmit} disabled={expired} className="min-w-56 py-4 text-lg">
          {t('Odeslat odpovědi ✓', 'Submit answers ✓')}
        </Button>
      </div>
    </div>
  );
}
