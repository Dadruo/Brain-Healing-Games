# Brain Healing Games

Krátké hry na trénink mozku s osobními rekordy, sérií dní a online žebříčkem.
Web: React + TypeScript + Tailwind (Vite), hostovaný na GitHub Pages.
Online žebříček: Google Sheets přes Google Apps Script – **návod k nasazení v [docs/NASAZENI.md](docs/NASAZENI.md)**.

| Hra | Trasa | Žebříček |
|---|---|---|
| Číselný sprint – najdi 1 → N popořadě | `#/sprint` | online (pokud je nastaven `LEADERBOARD_URL`) + lokální |
| Kim's Game – vizuální paměť | `#/kim` | lokální |

### Barvy
Tmavé modro-noční pozadí (méně únavy očí při delším hraní, klidný kontrast) a jediný teplý
akcent (jantarová/zlatá) vyhrazený pro to, co se má hledat a pro odměny – teplé
saturované barvy na tmavém pozadí přitahují pozornost nejrychleji. Červená jen pro chyby,
zelená jen pro „vedeš“.

---

# Kim's Game — Visual Memory Trainer

Offline-first memory game built with React + TypeScript + Tailwind CSS v4 (Vite).
No backend: progress and the leaderboard live in `localStorage`.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production build → dist/
```

## Game rules

| | Normal (Visual recognition) | Hard (Active recall) |
|---|---|---|
| Items | 6 → 15 (+1 every 2 rounds) | 8 → 20 (+1 every round) |
| Exposure | 10 s | 5 s |
| Recall | pick from a grid (targets + equal number of decoys, ~60 % same category) | type names, fuzzy matched (typos, diacritics, plurals, Czech aliases) |
| Recall timer | 45 s | 45 s |
| Multiplier | ×1 | ×2 |

**Score** = `correct × 100 × multiplier − round(recallSeconds × 3)`, never below 0.
You need ≥ 50 % accuracy to unlock the next round (`PASS_THRESHOLD`). Answers are capped at the number of targets, so "select everything" doesn't work.

Phase flow: `menu → ready (3 s) → memorize → covering (curtain, 1 s) → recall → results`.

## Structure

```
src/
  types/game.ts          all domain types (Item, GameState, RoundResult, LeaderboardEntry…)
  data/items.ts          58 emoji items, gradients, categories, aliases
  data/gameConfig.ts     difficulty table, timings, scoring constants
  utils/fuzzyMatch.ts    normalize + OSA edit distance + findBestMatch
  utils/round.ts         target/decoy selection
  utils/scoring.ts       score formula
  utils/storage.ts       safe localStorage (kim_game_leaderboard, kim_game_player, kim_game_difficulty)
  hooks/useKimGame.ts    pure reducer (state machine) + timers + persistence
  components/            KimGameApp + screens + ItemCard/TimerBar/Leaderboard
```

### Timing & edge cases
- Every time-sensitive action carries `now`; the reducer rejects clicks/typing/submits after `phaseEndsAt`.
- One `setTimeout` per phase drives transitions; stale timers are ignored (phase check), so quitting or restarting mid-phase is safe.
- The countdown bar uses a throttled `requestAnimationFrame` clock (~20 fps) only while a timed phase runs.
- Each run is upserted into the leaderboard after every round (keyed by run id), so closing the tab never loses a score.
- `prefers-reduced-motion` disables animations.
