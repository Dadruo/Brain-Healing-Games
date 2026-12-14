import type { Item } from '../types/game';

/**
 * Visual item pool (58 items, 7 categories).
 * - `icon` is a native emoji → renders as Microsoft Fluent emoji on Windows 11,
 *   Apple / Noto emoji elsewhere. No network needed (offline-first).
 * - `color` holds literal Tailwind gradient classes so the JIT picks them up.
 * - `aliases` widen Hard-mode recall (synonyms + Czech names).
 */
export const ITEMS: readonly Item[] = [
  // ── Food ────────────────────────────────────────────────
  { id: 'apple', name: 'Apple', icon: '🍎', category: 'Food', color: 'from-rose-400 to-red-600', aliases: ['jablko'] },
  { id: 'banana', name: 'Banana', icon: '🍌', category: 'Food', color: 'from-yellow-300 to-amber-500', aliases: ['banán'] },
  { id: 'donut', name: 'Donut', icon: '🍩', category: 'Food', color: 'from-pink-400 to-fuchsia-600', aliases: ['doughnut', 'kobliha'] },
  { id: 'pizza', name: 'Pizza', icon: '🍕', category: 'Food', color: 'from-orange-400 to-red-500' },
  { id: 'ice-cream', name: 'Ice cream', icon: '🍦', category: 'Food', color: 'from-sky-300 to-indigo-500', aliases: ['zmrzlina'] },
  { id: 'cheese', name: 'Cheese', icon: '🧀', category: 'Food', color: 'from-amber-300 to-yellow-500', aliases: ['sýr'] },
  { id: 'strawberry', name: 'Strawberry', icon: '🍓', category: 'Food', color: 'from-red-400 to-rose-600', aliases: ['jahoda'] },
  { id: 'carrot', name: 'Carrot', icon: '🥕', category: 'Food', color: 'from-orange-300 to-orange-600', aliases: ['mrkev'] },
  { id: 'croissant', name: 'Croissant', icon: '🥐', category: 'Food', color: 'from-amber-400 to-orange-600', aliases: ['kroasan', 'loupák'] },
  { id: 'avocado', name: 'Avocado', icon: '🥑', category: 'Food', color: 'from-lime-400 to-green-600', aliases: ['avokádo'] },

  // ── Animals ─────────────────────────────────────────────
  { id: 'cat', name: 'Cat', icon: '🐱', category: 'Animals', color: 'from-amber-300 to-orange-500', aliases: ['kitten', 'kočka'] },
  { id: 'dog', name: 'Dog', icon: '🐶', category: 'Animals', color: 'from-amber-500 to-yellow-700', aliases: ['puppy', 'pes'] },
  { id: 'fox', name: 'Fox', icon: '🦊', category: 'Animals', color: 'from-orange-500 to-red-600', aliases: ['liška'] },
  { id: 'panda', name: 'Panda', icon: '🐼', category: 'Animals', color: 'from-slate-300 to-slate-600' },
  { id: 'octopus', name: 'Octopus', icon: '🐙', category: 'Animals', color: 'from-fuchsia-500 to-purple-700', aliases: ['chobotnice'] },
  { id: 'penguin', name: 'Penguin', icon: '🐧', category: 'Animals', color: 'from-cyan-400 to-blue-700', aliases: ['tučňák'] },
  { id: 'butterfly', name: 'Butterfly', icon: '🦋', category: 'Animals', color: 'from-sky-400 to-blue-600', aliases: ['motýl'] },
  { id: 'turtle', name: 'Turtle', icon: '🐢', category: 'Animals', color: 'from-emerald-400 to-green-700', aliases: ['tortoise', 'želva'] },
  { id: 'owl', name: 'Owl', icon: '🦉', category: 'Animals', color: 'from-amber-600 to-stone-700', aliases: ['sova'] },
  { id: 'frog', name: 'Frog', icon: '🐸', category: 'Animals', color: 'from-lime-400 to-emerald-600', aliases: ['žába'] },

  // ── Nature ──────────────────────────────────────────────
  { id: 'sun', name: 'Sun', icon: '☀️', category: 'Nature', color: 'from-yellow-300 to-orange-500', aliases: ['slunce'] },
  { id: 'moon', name: 'Moon', icon: '🌙', category: 'Nature', color: 'from-indigo-400 to-violet-700', aliases: ['měsíc'] },
  { id: 'rainbow', name: 'Rainbow', icon: '🌈', category: 'Nature', color: 'from-pink-400 via-yellow-300 to-sky-400', aliases: ['duha'] },
  { id: 'cactus', name: 'Cactus', icon: '🌵', category: 'Nature', color: 'from-green-400 to-teal-600', aliases: ['kaktus'] },
  { id: 'mushroom', name: 'Mushroom', icon: '🍄', category: 'Nature', color: 'from-red-500 to-rose-700', aliases: ['houba', 'muchomůrka'] },
  { id: 'snowflake', name: 'Snowflake', icon: '❄️', category: 'Nature', color: 'from-cyan-300 to-sky-600', aliases: ['snow', 'vločka', 'sněhová vločka'] },
  { id: 'volcano', name: 'Volcano', icon: '🌋', category: 'Nature', color: 'from-orange-500 to-red-700', aliases: ['sopka'] },
  { id: 'sunflower', name: 'Sunflower', icon: '🌻', category: 'Nature', color: 'from-yellow-400 to-lime-500', aliases: ['slunečnice'] },
  { id: 'tree', name: 'Pine tree', icon: '🌲', category: 'Nature', color: 'from-emerald-500 to-green-800', aliases: ['tree', 'pine', 'strom', 'smrk'] },

  // ── Objects ─────────────────────────────────────────────
  { id: 'key', name: 'Key', icon: '🔑', category: 'Objects', color: 'from-yellow-400 to-amber-600', aliases: ['klíč'] },
  { id: 'light-bulb', name: 'Light bulb', icon: '💡', category: 'Objects', color: 'from-yellow-200 to-amber-500', aliases: ['bulb', 'lamp', 'žárovka'] },
  { id: 'umbrella', name: 'Umbrella', icon: '☂️', category: 'Objects', color: 'from-violet-400 to-purple-700', aliases: ['deštník'] },
  { id: 'glasses', name: 'Glasses', icon: '👓', category: 'Objects', color: 'from-slate-400 to-zinc-700', aliases: ['spectacles', 'brýle'] },
  { id: 'alarm-clock', name: 'Alarm clock', icon: '⏰', category: 'Objects', color: 'from-red-400 to-pink-600', aliases: ['clock', 'budík', 'hodiny'] },
  { id: 'magnet', name: 'Magnet', icon: '🧲', category: 'Objects', color: 'from-red-500 to-blue-600' },
  { id: 'camera', name: 'Camera', icon: '📷', category: 'Objects', color: 'from-zinc-400 to-slate-700', aliases: ['foťák', 'fotoaparát'] },
  { id: 'scissors', name: 'Scissors', icon: '✂️', category: 'Objects', color: 'from-sky-400 to-cyan-600', aliases: ['nůžky'] },
  { id: 'books', name: 'Books', icon: '📚', category: 'Objects', color: 'from-teal-400 to-cyan-700', aliases: ['book', 'kniha', 'knihy'] },
  { id: 'gift', name: 'Gift', icon: '🎁', category: 'Objects', color: 'from-rose-400 to-fuchsia-600', aliases: ['present', 'dárek'] },
  { id: 'crown', name: 'Crown', icon: '👑', category: 'Objects', color: 'from-yellow-300 to-amber-500', aliases: ['koruna'] },
  { id: 'hourglass', name: 'Hourglass', icon: '⌛', category: 'Objects', color: 'from-amber-300 to-orange-500', aliases: ['přesýpací hodiny'] },

  // ── Transport ───────────────────────────────────────────
  { id: 'rocket', name: 'Rocket', icon: '🚀', category: 'Transport', color: 'from-indigo-500 to-purple-700', aliases: ['raketa'] },
  { id: 'bicycle', name: 'Bicycle', icon: '🚲', category: 'Transport', color: 'from-emerald-400 to-teal-600', aliases: ['bike', 'kolo'] },
  { id: 'airplane', name: 'Airplane', icon: '✈️', category: 'Transport', color: 'from-sky-400 to-blue-600', aliases: ['plane', 'aeroplane', 'letadlo'] },
  { id: 'sailboat', name: 'Sailboat', icon: '⛵', category: 'Transport', color: 'from-cyan-400 to-blue-600', aliases: ['boat', 'loď', 'plachetnice'] },
  { id: 'car', name: 'Car', icon: '🚗', category: 'Transport', color: 'from-red-500 to-rose-700', aliases: ['auto'] },
  { id: 'train', name: 'Train', icon: '🚂', category: 'Transport', color: 'from-slate-500 to-indigo-700', aliases: ['locomotive', 'vlak', 'lokomotiva'] },
  { id: 'helicopter', name: 'Helicopter', icon: '🚁', category: 'Transport', color: 'from-lime-400 to-green-600', aliases: ['vrtulník', 'helikoptéra'] },

  // ── Sports ──────────────────────────────────────────────
  { id: 'soccer-ball', name: 'Soccer ball', icon: '⚽', category: 'Sports', color: 'from-emerald-500 to-green-700', aliases: ['football', 'ball', 'soccer', 'fotbal', 'fotbalový míč'] },
  { id: 'basketball', name: 'Basketball', icon: '🏀', category: 'Sports', color: 'from-orange-400 to-amber-700', aliases: ['basketbal'] },
  { id: 'trophy', name: 'Trophy', icon: '🏆', category: 'Sports', color: 'from-yellow-300 to-amber-600', aliases: ['cup', 'pohár'] },
  { id: 'tennis', name: 'Tennis ball', icon: '🎾', category: 'Sports', color: 'from-lime-300 to-yellow-500', aliases: ['tennis', 'tenis', 'tenisák'] },

  // ── Music ───────────────────────────────────────────────
  { id: 'guitar', name: 'Guitar', icon: '🎸', category: 'Music', color: 'from-orange-500 to-rose-600', aliases: ['kytara'] },
  { id: 'trumpet', name: 'Trumpet', icon: '🎺', category: 'Music', color: 'from-amber-400 to-yellow-600', aliases: ['trumpeta'] },
  { id: 'drum', name: 'Drum', icon: '🥁', category: 'Music', color: 'from-red-500 to-orange-600', aliases: ['buben', 'bubny'] },
  { id: 'violin', name: 'Violin', icon: '🎻', category: 'Music', color: 'from-orange-600 to-red-700', aliases: ['fiddle', 'housle'] },
  { id: 'piano', name: 'Piano', icon: '🎹', category: 'Music', color: 'from-slate-500 to-slate-800', aliases: ['keyboard', 'klavír'] },
  { id: 'microphone', name: 'Microphone', icon: '🎤', category: 'Music', color: 'from-fuchsia-400 to-pink-600', aliases: ['mic', 'mikrofon'] },
];

export const ITEMS_BY_ID: ReadonlyMap<string, Item> = new Map(ITEMS.map((item) => [item.id, item]));

/** Czech display names (English is `item.name`). */
export const CS_NAMES: Record<string, string> = {
  'apple': 'Jablko',
  'banana': 'Banán',
  'donut': 'Kobliha',
  'pizza': 'Pizza',
  'ice-cream': 'Zmrzlina',
  'cheese': 'Sýr',
  'strawberry': 'Jahoda',
  'carrot': 'Mrkev',
  'croissant': 'Croissant',
  'avocado': 'Avokádo',
  'cat': 'Kočka',
  'dog': 'Pes',
  'fox': 'Liška',
  'panda': 'Panda',
  'octopus': 'Chobotnice',
  'penguin': 'Tučňák',
  'butterfly': 'Motýl',
  'turtle': 'Želva',
  'owl': 'Sova',
  'frog': 'Žába',
  'sun': 'Slunce',
  'moon': 'Měsíc',
  'rainbow': 'Duha',
  'cactus': 'Kaktus',
  'mushroom': 'Houba',
  'snowflake': 'Vločka',
  'volcano': 'Sopka',
  'sunflower': 'Slunečnice',
  'tree': 'Smrk',
  'key': 'Klíč',
  'light-bulb': 'Žárovka',
  'umbrella': 'Deštník',
  'glasses': 'Brýle',
  'alarm-clock': 'Budík',
  'magnet': 'Magnet',
  'camera': 'Fotoaparát',
  'scissors': 'Nůžky',
  'books': 'Knihy',
  'gift': 'Dárek',
  'crown': 'Koruna',
  'hourglass': 'Přesýpací hodiny',
  'rocket': 'Raketa',
  'bicycle': 'Kolo',
  'airplane': 'Letadlo',
  'sailboat': 'Plachetnice',
  'car': 'Auto',
  'train': 'Vlak',
  'helicopter': 'Vrtulník',
  'soccer-ball': 'Fotbalový míč',
  'basketball': 'Basketbalový míč',
  'trophy': 'Pohár',
  'tennis': 'Tenisák',
  'guitar': 'Kytara',
  'trumpet': 'Trumpeta',
  'drum': 'Buben',
  'violin': 'Housle',
  'piano': 'Klavír',
  'microphone': 'Mikrofon',
};

export const itemName = (item: Item, lang: 'cs' | 'en'): string => (lang === 'cs' ? (CS_NAMES[item.id] ?? item.name) : item.name);

/** All strings a typed answer may match for a given item. */
export const itemSearchKeys = (item: Item): string[] => [item.name, ...(CS_NAMES[item.id] ? [CS_NAMES[item.id]] : []), ...(item.aliases ?? [])];
