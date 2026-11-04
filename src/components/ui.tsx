import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'primary' | 'secondary' | 'ghost';

const VARIANTS: Record<Variant, string> = {
  primary:
    'bg-linear-to-r from-violet-500 via-fuchsia-500 to-rose-500 text-white shadow-lg shadow-fuchsia-900/40 hover:brightness-110 hover:shadow-fuchsia-700/50',
  secondary: 'bg-white/10 text-white ring-1 ring-white/15 hover:bg-white/15',
  ghost: 'text-slate-300 hover:bg-white/10 hover:text-white',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

export function Button({ variant = 'primary', className = '', type = 'button', ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 font-semibold transition duration-200 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/50 disabled:pointer-events-none disabled:opacity-40 ${VARIANTS[variant]} ${className}`}
      {...rest}
    />
  );
}

export function Pill({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-slate-200 ring-1 ring-white/10 ${className}`}
    >
      {children}
    </span>
  );
}

export function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`relative rounded-3xl border border-white/10 bg-white/[0.04] p-4 shadow-2xl shadow-black/40 backdrop-blur-xl sm:p-6 ${className}`}
    >
      {children}
    </div>
  );
}

/** Grid column classes that keep each phase above the fold for its item count. */
export function gridColsFor(count: number): string {
  if (count <= 8) return 'grid-cols-3 sm:grid-cols-4';
  if (count <= 12) return 'grid-cols-3 sm:grid-cols-4 md:grid-cols-6';
  if (count <= 20) return 'grid-cols-4 sm:grid-cols-5 md:grid-cols-7';
  return 'grid-cols-4 sm:grid-cols-6 lg:grid-cols-8';
}
