import type { Text } from './i18n';

export type GameId = 'ring' | 'flash' | 'nback' | 'corsi' | 'stroop' | 'precision' | 'kim';

export interface GameMeta {
  id: GameId;
  emoji: string;
  title: Text;
  skill: Text;
  short: Text;
  how: Text[];
  accent: string; // tailwind gradient stops
  /** Short note on the research behind the game type, with a source. */
  science?: { text: Text; url: string };
}

export const GAMES: GameMeta[] = [
  {
    id: 'ring',
    emoji: '🌀',
    title: { cs: 'Vír čísel', en: 'Number Vortex' },
    skill: { cs: 'Pozornost · zrakové vyhledávání', en: 'Attention · visual search' },
    short: { cs: 'Najdi čísla popořadě v točících se kruzích.', en: 'Find the numbers in order on spinning rings.' },
    how: [
      {
        cs: 'Klepej na čísla od 1 výš. Správné číslo se potvrdí zlatým kroužkem.',
        en: 'Tap the numbers from 1 upwards. A correct number is confirmed with a gold ring.',
      },
      { cs: 'Každý level má časový limit. Špatné klepnutí ti ubere 2 s.', en: 'Every level has a time limit. A wrong tap costs you 2 s.' },
      {
        cs: 'Čím vyšší level, tím víc čísel, návnad a rychlejší točení.',
        en: 'Higher levels bring more numbers, decoys and faster spinning.',
      },
    ],
    accent: 'from-amber-400 to-orange-500',
    science: {
      text: {
        cs: 'Vychází ze Schulteho tabulek, klasického cvičení na rychlost zrakového vyhledávání a udržení pozornosti.',
        en: 'Based on Schulte tables, a classic exercise for visual search speed and sustained attention.',
      },
      url: 'https://en.wikipedia.org/wiki/Schulte_table',
    },
  },
  {
    id: 'flash',
    emoji: '⚡',
    title: { cs: 'Bleskové oko', en: 'Lightning Eye' },
    skill: { cs: 'Rychlost zpracování · periferní vidění', en: 'Processing speed · peripheral vision' },
    short: { cs: 'Zachyť střed i okraj za zlomek sekundy.', en: 'Catch the centre and the edge in a split second.' },
    how: [
      {
        cs: 'Uprostřed i na okraji na okamžik blikne obrázek, pak ho překryje šum.',
        en: 'A picture flashes in the centre and at the edge, then noise covers it.',
      },
      {
        cs: 'Řekni, co bylo uprostřed, a klepni, kde bylo auto na okraji.',
        en: 'Say what was in the centre, then tap where the car at the edge was.',
      },
      {
        cs: 'Každý level je záblesk kratší, později přibývají rušivé trojúhelníky.',
        en: 'Each level the flash gets shorter, later distracting triangles appear.',
      },
    ],
    accent: 'from-yellow-300 to-amber-500',
    science: {
      text: {
        cs: 'Tento typ tréninku (Useful Field of View) se zkoumal ve velké studii ACTIVE. Účastníci s tréninkem rychlosti zpracování měli za 10 let nižší riziko demence.',
        en: 'This kind of training (Useful Field of View) was studied in the large ACTIVE trial. People who did speed-of-processing training had a lower dementia risk 10 years later.',
      },
      url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5700828',
    },
  },
  {
    id: 'nback',
    emoji: '🔁',
    title: { cs: 'Ozvěna mysli', en: 'Mind Echo' },
    skill: { cs: 'Pracovní paměť', en: 'Working memory' },
    short: {
      cs: 'Hlídej, jestli se čtverec rozsvítil tam, kde před N kroky.',
      en: 'Watch whether a square lights up where it was N steps ago.',
    },
    how: [
      { cs: 'Čtverce se rozsvěcují jeden po druhém.', en: 'Squares light up one after another.' },
      {
        cs: 'Klepni na SHODA, když je poloha stejná jako před N kroky.',
        en: 'Tap MATCH when the position is the same as N steps back.',
      },
      { cs: 'Každé 3 levely se N zvýší, mezitím se zrychluje tempo.', en: 'Every 3 levels N goes up; in between the pace speeds up.' },
    ],
    accent: 'from-sky-400 to-indigo-500',
    science: {
      text: {
        cs: 'N-back je nejčastěji zkoumaný trénink pracovní paměti. Metaanalýzy ukazují jasné zlepšení v pracovní paměti, přenos na obecnou inteligenci je sporný.',
        en: 'N-back is the most studied working-memory training. Meta-analyses show clear gains in working memory; transfer to general intelligence is debated.',
      },
      url: 'https://pubmed.ncbi.nlm.nih.gov/25102926/',
    },
  },
  {
    id: 'corsi',
    emoji: '✨',
    title: { cs: 'Světelná stezka', en: 'Light Trail' },
    skill: { cs: 'Vizuálně-prostorová paměť', en: 'Visuospatial memory' },
    short: { cs: 'Zapamatuj si pořadí rozsvícených dlaždic a zopakuj ho.', en: 'Remember the order the tiles light up and repeat it.' },
    how: [
      { cs: 'Dlaždice se rozsvítí v určitém pořadí.', en: 'Tiles light up in a certain order.' },
      { cs: 'Naťukej je ve stejném pořadí.', en: 'Tap them in the same order.' },
      {
        cs: 'Každý level je řada o jednu delší, později přibývají dlaždice a zrychluje se.',
        en: 'Each level the trail grows by one; later there are more tiles and it gets faster.',
      },
    ],
    accent: 'from-amber-300 to-yellow-500',
    science: {
      text: {
        cs: 'Vychází z Corsiho testu, standardního neuropsychologického měření vizuálně-prostorové paměti.',
        en: 'Based on the Corsi block test, a standard neuropsychological measure of visuospatial memory.',
      },
      url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4151195/',
    },
  },
  {
    id: 'stroop',
    emoji: '🎨',
    title: { cs: 'Barevná past', en: 'Color Trap' },
    skill: { cs: 'Sebeovládání · selektivní pozornost', en: 'Self-control · selective attention' },
    short: { cs: 'Klepni na barvu písma, ne na to, co slovo říká.', en: 'Tap the ink colour, not what the word says.' },
    how: [
      { cs: 'Ukáže se název barvy napsaný jinou barvou.', en: 'A colour name appears, written in a different colour.' },
      {
        cs: 'Klepni na barvu písma. Od 6. levelu občas platí pravidlo SLOVO.',
        en: 'Tap the ink colour. From level 6 the WORD rule sometimes applies.',
      },
      { cs: 'Čím vyšší level, tím méně času a víc barev.', en: 'Higher levels mean less time and more colours.' },
    ],
    accent: 'from-rose-400 to-fuchsia-500',
    science: {
      text: {
        cs: 'Stroopův efekt je klasické měření inhibiční kontroly, tedy schopnosti potlačit automatickou reakci.',
        en: 'The Stroop effect is a classic measure of inhibitory control, the ability to suppress an automatic response.',
      },
      url: 'https://en.wikipedia.org/wiki/Stroop_effect',
    },
  },
  {
    id: 'precision',
    emoji: '🦅',
    title: { cs: 'Sokolí oko', en: 'Hawk Eye' },
    skill: { cs: 'Vnímání · odhad · rychlý zrakový záznam', en: 'Perception · estimation · quick visual snapshot' },
    short: {
      cs: 'Spočítej bleskově ukázané tečky, nastav úhel, rozřízni úsečku.',
      en: 'Count flashed dots, set an angle, split a line.',
    },
    how: [
      { cs: 'Každý level má 3 úkoly: tečky, úhel a řez.', en: 'Each level has 3 tasks: dots, angle and split.' },
      { cs: 'Čím přesněji, tím víc bodů (0–100 za úkol).', en: 'The more precise, the more points (0–100 per task).' },
      { cs: 'Máš 3 životy. Pod limitem přesnosti jeden ztratíš.', en: 'You have 3 lives. Fall below the accuracy limit and you lose one.' },
    ],
    accent: 'from-cyan-400 to-blue-500',
  },
  {
    id: 'kim',
    emoji: '📸',
    title: { cs: 'Fotopaměť', en: 'Snapshot' },
    skill: { cs: 'Krátkodobá vizuální paměť', en: 'Short-term visual memory' },
    short: { cs: 'Zapamatuj si předměty za pár sekund a pak si je vybav.', en: 'Memorise the items in a few seconds, then recall them.' },
    how: [
      { cs: 'Předměty se na chvíli ukážou a pak zakryjí.', en: 'Items appear for a moment, then get covered.' },
      { cs: 'Vyber nebo napiš, co sis zapamatoval.', en: 'Pick or type what you remember.' },
      {
        cs: 'Každé kolo přibývají předměty. Pro postup potřebuješ aspoň 50 %.',
        en: 'Every round adds items. You need at least 50 % to move on.',
      },
    ],
    accent: 'from-violet-500 to-fuchsia-500',
  },
];

export const gameById = (id: string) => GAMES.find((g) => g.id === id);
