export type GameId = 'ring' | 'flash' | 'nback' | 'corsi' | 'stroop' | 'precision' | 'kim';

export interface GameMeta {
  id: GameId;
  emoji: string;
  title: string;
  skill: string;
  short: string;
  how: string[];
  accent: string; // tailwind gradient stops
  /** Short note on the research behind the game type, with a source. */
  science?: { text: string; url: string };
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
    id: 'flash',
    emoji: '⚡',
    title: 'Bleskový pohled',
    skill: 'Rychlost zpracování · periferní vidění',
    short: 'Zachyť střed i okraj za zlomek sekundy.',
    how: [
      'Uprostřed i na okraji na okamžik blikne obrázek, pak ho překryje šum.',
      'Řekni, co bylo uprostřed, a klepni, kde bylo auto na okraji.',
      'Každý level je záblesk kratší, později přibývají rušivé trojúhelníky.',
    ],
    accent: 'from-yellow-300 to-amber-500',
    science: {
      text: 'Tento typ tréninku (Useful Field of View) se zkoumal ve velké studii ACTIVE. Účastníci s tréninkem rychlosti zpracování měli za 10 let nižší riziko demence.',
      url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5700828',
    },
  },
  {
    id: 'nback',
    emoji: '🔁',
    title: 'Ozvěna (N-zpět)',
    skill: 'Pracovní paměť',
    short: 'Hlídej, jestli se čtverec rozsvítil tam, kde před N kroky.',
    how: [
      'Čtverce se rozsvěcují jeden po druhém.',
      'Klepni na SHODA, když je poloha stejná jako před N kroky.',
      'Každé 3 levely se N zvýší, mezitím se zrychluje tempo.',
    ],
    accent: 'from-sky-400 to-indigo-500',
    science: {
      text: 'N-back je nejčastěji zkoumaný trénink pracovní paměti. Metaanalýzy ukazují jasné zlepšení v pracovní paměti, přenos na obecnou inteligenci je sporný.',
      url: 'https://pubmed.ncbi.nlm.nih.gov/25102926/',
    },
  },
  {
    id: 'corsi',
    emoji: '🟨',
    title: 'Světelné dlaždice',
    skill: 'Vizuálně-prostorová paměť',
    short: 'Zapamatuj si pořadí rozsvícených dlaždic a zopakuj ho.',
    how: [
      'Dlaždice se rozsvítí v určitém pořadí.',
      'Naťukej je ve stejném pořadí.',
      'Každý level je řada o jednu delší, později přibývají dlaždice a zrychluje se.',
    ],
    accent: 'from-amber-300 to-yellow-500',
    science: {
      text: 'Vychází z Corsiho testu, standardního neuropsychologického měření vizuálně-prostorové paměti.',
      url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4151195/',
    },
  },
  {
    id: 'stroop',
    emoji: '🎨',
    title: 'Barevný zmatek',
    skill: 'Sebeovládání · selektivní pozornost',
    short: 'Klepni na barvu písma, ne na to, co slovo říká.',
    how: [
      'Ukáže se název barvy napsaný jinou barvou.',
      'Klepni na barvu písma. Od 6. levelu občas platí pravidlo SLOVO.',
      'Čím vyšší level, tím méně času a víc barev.',
    ],
    accent: 'from-rose-400 to-fuchsia-500',
    science: {
      text: 'Stroopův efekt je klasické měření inhibiční kontroly, tedy schopnosti potlačit automatickou reakci.',
      url: 'https://en.wikipedia.org/wiki/Stroop_effect',
    },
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
