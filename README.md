# Brain Healing Games

Krátké hry na trénink pozornosti a paměti: účty, nekonečné levely, body, celkový žebříček a žebříček každé hry.
React + TypeScript + Tailwind (Vite), hostované na GitHub Pages. Navrženo hlavně pro telefony.

> **Zatím bez databáze:** účty i výsledky se ukládají jen v prohlížeči (localStorage).
> Hesla se ukládají jen jako solený hash PBKDF2-SHA256. Napojení na Google Sheets přijde později
> (`src/core/auth.ts` a `src/core/scores.ts` jsou jediná místa, která se vymění).

| Hra | Trasa | Co trénuje | Levely |
|---|---|---|---|
| Číselný kruh | `#/hraj/ring` | pozornost, zrakové vyhledávání | 1→10, +5 čísel za level (max 60), pak návnady, točení kruhů, natočená čísla, kratší limit |
| Přesnost oka | `#/hraj/precision` | odhad počtu, úhlu a poměru | 3 úkoly za level, přísnější hodnocení, 3 životy |
| Bleskový pohled | `#/hraj/flash` | rychlost zpracování, periferní vidění (typ UFOV, studie ACTIVE) | kratší záblesk ×0,8 za level, rušivé trojúhelníky |
| Ozvěna (N-zpět) | `#/hraj/nback` | pracovní paměť | N roste každé 3 levely, mezitím rychlejší tempo |
| Světelné dlaždice | `#/hraj/corsi` | vizuálně-prostorová paměť (Corsi) | řada +1 za level, víc dlaždic, rychlejší |
| Barevný zmatek | `#/hraj/stroop` | inhibiční kontrola (Stroop) | méně času, 6 barev, od L6 střídání pravidel |
| Kim's Game | `#/hraj/kim` | krátkodobá vizuální paměť | přibývají předměty |

**Body:** Číselný kruh = (čísla × 10 + 5 za každou zbylou sekundu + 50 bez chyby) × (1 + 0,15 × (level − 1)).
Přesnost oka = součet bodů úkolů (0–100) × stejný násobič. Celkový žebříček = součet nejlepších výsledků hráče ze všech her.

### Barvy
Tmavě modré pozadí (méně únavy očí při delším hraní) a jediný teplý akcent (jantarová/zlatá) jen pro to,
co se má hledat, a pro odměny. Červená = chyba / dochází čas, zelená = úspěch.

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
