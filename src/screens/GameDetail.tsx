import type { GameMeta } from '../core/games';
import { useBoards } from '../core/scores';
import { href } from '../router';
import { useT } from '../core/i18n';
import { fmt, Leaderboard, Page, TopBar } from './kit';

export function GameDetail({ game, user }: { game: GameMeta; user: string }) {
  const boards = useBoards();
  const board = boards.games[game.id] ?? [];
  const mine = board.findIndex((r) => r.user === user);
  const t = useT();

  return (
    <Page className="flex min-h-dvh flex-col">
      <TopBar user={user} back={href.home} />

      <div className="flex items-center gap-4">
        <div className={`emoji grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-linear-to-br text-4xl shadow-lg ${game.accent}`}>
          {game.emoji}
        </div>
        <div>
          <h1 className="text-2xl font-black">{t.pick(game.title)}</h1>
          <div className="text-sm font-semibold text-amber-300/80">{t.pick(game.skill)}</div>
        </div>
      </div>

      <ul className="mt-4 space-y-1.5 text-sm text-slate-300">
        {game.how.map((h) => (
          <li key={h.en} className="flex gap-2">
            <span className="text-amber-400">•</span>
            {t.pick(h)}
          </li>
        ))}
      </ul>

      {game.science && (
        <p className="mt-4 rounded-2xl bg-white/[0.03] p-3 text-xs leading-relaxed text-slate-400 ring-1 ring-white/10">
          🔬 {t.pick(game.science.text)}{' '}
          <a href={game.science.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-amber-300 underline-offset-2 hover:underline">
            {t('Zdroj', 'Source')}
          </a>
        </p>
      )}

      <div className="mt-5 flex-1">
        <Leaderboard
          title={t('Žebříček hry', 'Game leaderboard')}
          empty={t('Zatím prázdno. Buď první!', 'Empty so far. Be the first!')}
          rows={board.slice(0, 20).map((r) => ({
            key: r.user,
            name: r.user,
            value: fmt(r.score),
            sub: `level ${r.level}`,
            me: r.user === user,
          }))}
        />
        {mine >= 20 && (
          <p className="mt-2 text-center text-sm text-slate-400">
            {t(`Ty jsi #${mine + 1} s ${fmt(board[mine].score)} body.`, `You are #${mine + 1} with ${fmt(board[mine].score)} points.`)}
          </p>
        )}
      </div>

      <div className="sticky bottom-0 -mx-4 mt-6 bg-linear-to-t from-[#070b1a] via-[#070b1a] to-transparent px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-6">
        <a
          href={href.play(game.id)}
          className="block rounded-2xl bg-linear-to-r from-amber-400 to-orange-500 py-4 text-center text-xl font-black text-slate-950 shadow-lg shadow-amber-900/40 transition active:scale-[0.97]"
        >
          ▶ {t('Hrát', 'Play')}
        </a>
      </div>
    </Page>
  );
}
