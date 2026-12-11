# Brain Healing Games

Krátké hry na trénink pozornosti a paměti: účty, nekonečné levely, body, celkový žebříček a žebříček každé hry.
React + TypeScript + Tailwind (Vite), hostované na GitHub Pages. Navrženo hlavně pro telefony.

Web se sám přepne do češtiny nebo angličtiny podle prohlížeče. V menu je přepínač CZ/EN.

**Databáze:** bez nastavení se účty i výsledky ukládají jen v prohlížeči (hesla jako solený hash PBKDF2).
Když je nastavená proměnná `LEADERBOARD_URL`, web používá Google Sheets přes Apps Script: sdílené účty
a žebříčky napříč zařízeními. Návod: [docs/NASAZENI.md](docs/NASAZENI.md).

| Hra (CZ / EN) | Trasa | Co trénuje | Levely |
|---|---|---|---|
| 🌀 Vír čísel / Number Vortex | `#/hraj/ring` | pozornost, zrakové vyhledávání (Schulteho tabulka) | +5 čísel za level (max 60), pak návnady, točení kruhů, kratší limit |
| 🦅 Sokolí oko / Hawk Eye | `#/hraj/precision` | odhad počtu, úhlu a poměru | 3 úkoly za level, přísnější hodnocení, 3 životy |
| ⚡ Bleskové oko / Lightning Eye | `#/hraj/flash` | rychlost zpracování, periferní vidění (UFOV, studie ACTIVE) | kratší záblesk ×0,8 za level, rušivé trojúhelníky |
| 🔁 Ozvěna mysli / Mind Echo | `#/hraj/nback` | pracovní paměť (N-back) | N roste každé 3 levely, mezitím rychlejší tempo |
| ✨ Světelná stezka / Light Trail | `#/hraj/corsi` | vizuálně-prostorová paměť (Corsi) | řada +1 za level, víc dlaždic, rychlejší |
| 🎨 Barevná past / Color Trap | `#/hraj/stroop` | inhibiční kontrola (Stroop) | méně času, 6 barev, od L6 střídání pravidel |
| 📸 Fotopaměť / Snapshot | `#/hraj/kim` | krátkodobá vizuální paměť (Kim's Game) | přibývají předměty |

**Body:** každá hra má základní body × (1 + 0,15 × (level − 1)). Kdo level vyřeší před limitem,
dostane **⚡ rychlostní bonus** (čím rychleji, tím víc; jen za splněný level). Celkový žebříček =
součet nejlepších výsledků hráče ze všech her.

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

**Score** = `correct × 100 × multiplier` + a speed bonus (up to 50 % of the base, only when the round is passed) for answering quickly.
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
