export type GameId = 'ring' | 'precision' | 'kim';

export interface GameMeta {
  id: GameId;
  emoji: string;
  title: string;
  skill: string;
  short: string;
  how: string[];
  accent: string; // tailwind gradient stops
}

export const GAMES: GameMeta[] = [
  {
    id: 'ring',
    emoji: '🎯',
    title: 'Číselný kruh',
    skill: 'Pozornost · zrakové vyhledávání',
    short: 'Najdi čísla popořadě v točících se kruzích.',
    how: [
      'Klepej na čísla od 1 výš. Správné číslo se potvrdí zlatým kroužkem.',
      'Každý level má časový limit. Špatné klepnutí ti ubere 2 s.',
      'Čím vyšší level, tím víc čísel, návnad a rychlejší točení.',
    ],
    accent: 'from-amber-400 to-orange-500',
  },
  {
    id: 'precision',
    emoji: '📐',
    title: 'Přesnost oka',
    skill: 'Vnímání · odhad · rychlý zrakový záznam',
    short: 'Spočítej bleskově ukázané tečky, nastav úhel, rozřízni úsečku.',
    how: [
      'Každý level má 3 úkoly: tečky, úhel a řez.',
      'Čím přesněji, tím víc bodů (0–100 za úkol).',
      'Máš 3 životy. Pod limitem přesnosti jeden ztratíš.',
    ],
    accent: 'from-cyan-400 to-blue-500',
  },
  {
    id: 'kim',
    emoji: '🧠',
    title: "Kim's Game",
    skill: 'Krátkodobá vizuální paměť',
    short: 'Zapamatuj si předměty za pár sekund a pak si je vybav.',
    how: [
      'Předměty se na chvíli ukážou a pak zakryjí.',
      'Vyber nebo napiš, co sis zapamatoval.',
      'Každé kolo přibývají předměty. Pro postup potřebuješ aspoň 50 %.',
    ],
    accent: 'from-violet-500 to-fuchsia-500',
  },
];

export const gameById = (id: string) => GAMES.find((g) => g.id === id);
