import { useMemo } from 'react';
import { GAMES } from '../core/games';
import { personalBest, useBoards } from '../core/scores';
import { getStreak } from '../core/streak';
import { href } from '../router';
import { useT } from '../core/i18n';
import { fmt, Leaderboard, Page, TopBar } from './kit';

export function Home({ user, onLogout }: { user: string; onLogout: () => void }) {
  const boards = useBoards();
  const board = boards.overall;
  const streak = useMemo(getStreak, []);
  const myRank = board.findIndex((r) => r.user === user);
  const t = useT();

  return (
    <Page>
      <TopBar user={user} onLogout={onLogout} />

      <div className="grid grid-cols-3 gap-2">
        <Stat label={t('Pořadí', 'Rank')} value={myRank >= 0 ? `#${myRank + 1}` : '–'} />
        <Stat label={t('Celkem bodů', 'Total points')} value={myRank >= 0 ? fmt(board[myRank].total) : '0'} />
        <Stat label={t('Série dní', 'Day streak')} value={`🔥 ${streak.count}`} hint={streak.playedToday ? t('dnes ✓', 'today ✓') : t('zahraj dnes', 'play today')} />
      </div>

      <div className="mt-5">
        <Leaderboard
          title={boards.online ? t('Celkový žebříček · online', 'Overall leaderboard · online') : t('Celkový žebříček', 'Overall leaderboard')}
          empty={t('Zatím nikdo nehrál. Buď první!', 'Nobody has played yet. Be the first!')}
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
        <p className="mt-2 px-2 text-[11px] text-slate-500">{t('Celkové skóre = součet tvých nejlepších výsledků ze všech her.', 'Total score = sum of your best results across all games.')}</p>
      </div>

      <h2 className="mb-3 mt-8 text-sm font-bold uppercase tracking-widest text-slate-400">{t('Hry', 'Games')}</h2>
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
                <div className="font-bold text-white">{t.pick(g.title)}</div>
                <div className="text-xs font-semibold text-amber-300/80">{t.pick(g.skill)}</div>
                <div className="mt-0.5 text-xs text-slate-400">
                  {pb ? t(`Tvůj rekord: ${fmt(pb.score)} b · level ${pb.level}`, `Your best: ${fmt(pb.score)} pts · level ${pb.level}`) : t('Ještě jsi nehrál', 'Not played yet')}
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
