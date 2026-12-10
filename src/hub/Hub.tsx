import { useMemo } from 'react';
import { onlineEnabled } from '../online/api';
import { formatMs, SPRINT_MODE_LIST, SPRINT_MODES } from '../sprint/config';
import { loadBest } from '../sprint/storage';
import { getStreak } from './streak';

interface GameCard {
  href?: string;
  emoji: string;
  title: string;
  skill: string;
  text: string;
  accent: string;
  stat?: string;
}

export function Hub() {
  const streak = useMemo(getStreak, []);
  const sprintBest = useMemo(() => {
    const m = SPRINT_MODE_LIST.map((id) => ({ id, b: loadBest(id) })).filter((x) => x.b);
    const last = m[m.length - 1];
    return last?.b ? `Rekord ${SPRINT_MODES[last.id].label}: ${formatMs(last.b.score)}` : undefined;
  }, []);

  const games: GameCard[] = [
    {
      href: '#/sprint',
      emoji: '🔢',
      title: 'Číselný sprint',
      skill: 'Pozornost · zrakové vyhledávání',
      text: 'Najdi čísla popořadě co nejrychleji. Porovnej se se svým rekordem i se světem.',
      accent: 'from-amber-400 to-orange-500',
      stat: sprintBest,
    },
    {
      href: '#/kim',
      emoji: '🧠',
      title: "Kim's Game",
      skill: 'Krátkodobá paměť',
      text: 'Zapamatuj si předměty za pár sekund, pak si je vybav. Každé kolo je těžší.',
      accent: 'from-violet-500 to-fuchsia-500',
    },
    {
      emoji: '📐',
      title: 'Úhloměr',
      skill: 'Prostorový odhad',
      text: 'Nastav přesný úhel bez měřítka. Brzy.',
      accent: 'from-cyan-400 to-blue-500',
    },
    {
      emoji: '✂️',
      title: 'Přesný řez',
      skill: 'Odhad poměrů',
      text: 'Označ přesně 37 % úsečky. Brzy.',
      accent: 'from-emerald-400 to-teal-500',
    },
  ];

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#070b1a] font-sans text-slate-100 antialiased">
      <div
        className="pointer-events-none fixed inset-0"
        aria-hidden
        style={{
          background:
            'radial-gradient(ellipse at 20% 0%, rgba(59,130,246,.18), transparent 55%), radial-gradient(ellipse at 90% 100%, rgba(245,158,11,.10), transparent 50%)',
        }}
      />
      <main className="relative mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-4xl font-black tracking-tight sm:text-5xl">
              Brain <span className="text-amber-400">Healing</span> Games
            </h1>
            <p className="mt-2 max-w-xl text-slate-400">
              Krátké hry na trénink pozornosti a paměti. Pár minut denně, překonávej sám sebe a ostatní.
            </p>
          </div>
          <div className="rounded-2xl bg-white/[0.04] px-4 py-3 ring-1 ring-white/10">
            <div className="text-[11px] uppercase tracking-widest text-slate-500">Série dní</div>
            <div className="text-2xl font-black text-white">
              🔥 {streak.count}
              <span className="ml-2 text-xs font-semibold text-slate-500">rekord {streak.best}</span>
            </div>
            <div className="text-[11px] text-slate-400">
              {streak.playedToday ? 'Dnes splněno ✓' : 'Zahraj si dnes a prodluž sérii'}
            </div>
          </div>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          {games.map((g) => {
            const inner = (
              <>
                <div
                  className={`emoji grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-linear-to-br text-3xl shadow-lg ${g.accent}`}
                >
                  {g.emoji}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-white">{g.title}</h2>
                    {!g.href && (
                      <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-slate-400">
                        BRZY
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-semibold text-amber-300/80">{g.skill}</div>
                  <p className="mt-1 text-sm text-slate-400">{g.text}</p>
                  {g.stat && <p className="mt-2 text-xs font-semibold text-emerald-400">{g.stat}</p>}
                </div>
              </>
            );
            return g.href ? (
              <a
                key={g.title}
                href={g.href}
                className="flex gap-4 rounded-3xl border border-white/10 bg-white/[0.04] p-5 transition hover:-translate-y-0.5 hover:border-amber-400/40 hover:bg-white/[0.06]"
              >
                {inner}
              </a>
            ) : (
              <div key={g.title} className="flex gap-4 rounded-3xl border border-white/5 bg-white/[0.02] p-5 opacity-60">
                {inner}
              </div>
            );
          })}
        </div>

        <footer className="mt-12 text-xs text-slate-500">
          {onlineEnabled ? 'Online žebříček je zapnutý.' : 'Online žebříček zatím není připojený – výsledky se ukládají jen v tomto prohlížeči.'}{' '}
          Ukládáme jen přezdívku a skóre, žádné osobní údaje.
        </footer>
      </main>
    </div>
  );
}
