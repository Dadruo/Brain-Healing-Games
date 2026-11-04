import { itemCountForRound } from '../data/gameConfig';
import { ITEMS } from '../data/items';
import type { Difficulty, Item } from '../types/game';
import { sample, shuffle } from './random';

export interface RoundSetup {
  targets: Item[];
  candidates: Item[];
}

/** Share of decoys drawn from the same categories as the targets (harder to tell apart). */
const SAME_CATEGORY_DECOY_SHARE = 0.6;

/**
 * Picks the items for a round.
 * - Avoids repeating last round's targets when the pool allows it.
 * - Normal mode gets an equal number of decoys, ~60 % from the same categories.
 */
export function buildRound(
  difficulty: Difficulty,
  round: number,
  excludeIds: readonly string[] = [],
): RoundSetup {
  const count = itemCountForRound(difficulty, round);
  const excluded = new Set(excludeIds);
  const fresh = ITEMS.filter((item) => !excluded.has(item.id));
  const targets = sample(fresh.length >= count ? fresh : ITEMS, count);

  if (difficulty === 'hard') return { targets, candidates: [] };

  const targetIds = new Set(targets.map((t) => t.id));
  const targetCategories = new Set(targets.map((t) => t.category));
  const rest = shuffle(ITEMS.filter((item) => !targetIds.has(item.id)));
  const sameCategory = rest.filter((item) => targetCategories.has(item.category));
  const otherCategory = rest.filter((item) => !targetCategories.has(item.category));

  const decoyCount = Math.min(count, rest.length);
  const wantSame = Math.ceil(decoyCount * SAME_CATEGORY_DECOY_SHARE);
  const decoys = sameCategory.slice(0, wantSame);
  const filler = [...otherCategory, ...sameCategory.slice(wantSame)];
  decoys.push(...filler.slice(0, decoyCount - decoys.length));

  return { targets, candidates: shuffle([...targets, ...decoys]) };
}
