import { useMemo } from 'react';
import { GAMES } from '../core/games';
import { overallBoard, personalBest } from '../core/scores';
import { getStreak } from '../core/streak';
import { href } from '../router';
import { fmt, Leaderboard, Page, TopBar } from './kit';

export function Home({ user, onLogout }: { user: string; onLogout: () => void }) {
  const board = useMemo(overallBoard, []);
  const streak = useMemo(getStreak, []);
  const myRank = board.findIndex((r) => r.user === user);

  return (
    <Page>
      <TopBar user={user} onLogout={onLogout} />

      <div className="grid grid-cols-3 gap-2">
        <Stat label="Pořadí" value={myRank >= 0 ? `#${myRank + 1}` : '–'} />
        <Stat label="Celkem bodů" value={myRank >= 0 ? fmt(board[myRank].total) : '0'} />
        <Stat label="Série dní" value={`🔥 ${streak.count}`} hint={streak.playedToday ? 'dnes ✓' : 'zahraj dnes'} />
      </div>

      <div className="mt-5">
        <Leaderboard
          title="Celkový žebříček"
          empty="Zatím nikdo nehrál. Buď první!"
          rows={board.slice(0, 20).map((r) => ({
            key: r.user,
            name: r.user,
            value: fmt(r.total),
            me: r.user === user,
            sub: GAMES.filter((g) => r.perGame[g.id])
              .map((g) => `${g.emoji} ${fmt(r.perGame[g.id]!)}`)
              .join('  '),
          }))}
        />
        <p className="mt-2 px-2 text-[11px] text-slate-500">Celkové skóre = součet tvých nejlepších výsledků ze všech her.</p>
      </div>

      <h2 className="mb-3 mt-8 text-sm font-bold uppercase tracking-widest text-slate-400">Hry</h2>
      <div className="flex flex-col gap-3">
        {GAMES.map((g) => {
          const pb = personalBest(g.id, user);
          return (
            <a
              key={g.id}
              href={href.game(g.id)}
              className="flex items-center gap-4 rounded-3xl border border-white/10 bg-white/[0.04] p-4 transition active:scale-[0.98] hover:border-amber-400/40"
            >
              <div className={`emoji grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-linear-to-br text-3xl shadow-lg ${g.accent}`}>
                {g.emoji}
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-bold text-white">{g.title}</div>
                <div className="text-xs font-semibold text-amber-300/80">{g.skill}</div>
                <div className="mt-0.5 text-xs text-slate-400">
                  {pb ? `Tvůj rekord: ${fmt(pb.score)} b · level ${pb.level}` : 'Ještě jsi nehrál'}
                </div>
              </div>
              <span className="text-2xl text-slate-500">›</span>
            </a>
          );
        })}
      </div>
    </Page>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl bg-white/[0.04] px-3 py-3 text-center ring-1 ring-white/10">
      <div className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">{label}</div>
      <div className="mt-0.5 truncate text-xl font-black text-white">{value}</div>
      {hint && <div className="text-[10px] text-slate-500">{hint}</div>}
    </div>
  );
}
