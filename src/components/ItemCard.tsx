import { useT } from '../core/i18n';
import { itemName } from '../data/items';
import type { CSSProperties } from 'react';
import type { Item } from '../types/game';

export type CardState = 'idle' | 'selected' | 'correct' | 'wrong' | 'missed';
export type CardSize = 'sm' | 'md' | 'lg';

interface ItemCardProps {
  item: Item;
  state?: CardState;
  size?: CardSize;
  /** Position in the grid — used to stagger the entrance animation. */
  index?: number;
  disabled?: boolean;
  onClick?: () => void;
}

const STATE_CLASSES: Record<CardState, string> = {
  idle: 'ring-1 ring-white/20',
  selected: 'ring-4 ring-white scale-105 shadow-white/25',
  correct: 'ring-4 ring-emerald-300',
  wrong: 'ring-4 ring-rose-400',
  missed: 'ring-2 ring-white/30 opacity-45 grayscale',
};

const BADGE: Partial<Record<CardState, { icon: string; className: string }>> = {
  selected: { icon: '✓', className: 'bg-white text-slate-900' },
  correct: { icon: '✓', className: 'bg-emerald-400 text-emerald-950' },
  wrong: { icon: '✕', className: 'bg-rose-500 text-white' },
  missed: { icon: '?', className: 'bg-slate-200 text-slate-800' },
};

const EMOJI_SIZE: Record<CardSize, string> = {
  sm: 'text-2xl sm:text-3xl',
  md: 'text-3xl sm:text-4xl',
  lg: 'text-4xl sm:text-5xl',
};

const NAME_SIZE: Record<CardSize, string> = {
  sm: 'text-[10px] sm:text-[11px]',
  md: 'text-[11px] sm:text-xs',
  lg: 'text-xs sm:text-sm',
};

export function ItemCard({ item, state = 'idle', size = 'md', index = 0, disabled, onClick }: ItemCardProps) {
  const badge = BADGE[state];
  const t = useT();
  const name = itemName(item, t.lang);
  const style: CSSProperties = { animationDelay: `${Math.min(index, 30) * 25}ms` };

  const className = [
    'group relative flex aspect-square w-full flex-col items-center justify-center gap-1.5 overflow-hidden rounded-2xl p-2',
    'bg-linear-to-br shadow-lg shadow-black/30 animate-pop-in transition duration-200',
    item.color,
    STATE_CLASSES[state],
    onClick && !disabled
      ? 'cursor-pointer hover:-translate-y-0.5 hover:shadow-xl active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/80'
      : '',
    disabled ? 'cursor-not-allowed opacity-40 saturate-50' : '',
  ].join(' ');

  const content = (
    <>
      {/* glossy highlight */}
      <span className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-linear-to-b from-white/35 to-transparent" />
      <span
        className={`emoji relative drop-shadow-[0_4px_6px_rgba(0,0,0,0.35)] transition-transform duration-200 group-hover:scale-110 ${EMOJI_SIZE[size]}`}
        aria-hidden
      >
        {item.icon}
      </span>
      <span
        className={`relative max-w-full truncate px-1 font-semibold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)] ${NAME_SIZE[size]}`}
      >
        {name}
      </span>
      {badge && (
        <span
          className={`absolute right-1.5 top-1.5 grid h-5 w-5 place-items-center rounded-full text-xs font-black shadow animate-pop-in ${badge.className}`}
          aria-hidden
        >
          {badge.icon}
        </span>
      )}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        className={className}
        style={style}
        onClick={onClick}
        disabled={disabled}
        aria-pressed={state === 'selected'}
        aria-label={name}
      >
        {content}
      </button>
    );
  }

  return (
    <div className={className} style={style} aria-label={name} role="img">
      {content}
    </div>
  );
}
