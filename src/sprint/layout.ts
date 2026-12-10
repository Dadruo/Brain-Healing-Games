import { shuffle } from '../utils/random';

export interface Cell {
  value: number;
  /** Position in % of the board (0‥100). */
  x: number;
  y: number;
  /** Rotation in degrees. */
  rot: number;
  /** Relative font scale. */
  scale: number;
}

/**
 * Places `total` numbers on concentric rings. Ring capacity is proportional to
 * its circumference, so spacing stays roughly even. Each ring gets a random
 * phase and each number a little jitter, so no two boards look alike.
 */
export function buildBoard(total: number, tilt: boolean): Cell[] {
  const rings = total <= 25 ? 3 : total <= 55 ? 4 : 5;
  const radii = Array.from({ length: rings }, (_, i) => 0.2 + (0.8 * i) / (rings - 1)); // 0.2 … 1
  const sum = radii.reduce((a, b) => a + b, 0);
  const caps = radii.map((r) => Math.max(3, Math.round((total * r) / sum)));
  // Fix rounding drift on the outermost ring.
  caps[rings - 1] += total - caps.reduce((a, b) => a + b, 0);

  const values = shuffle(Array.from({ length: total }, (_, i) => i + 1));
  const cells: Cell[] = [];
  const R = 44; // outer radius in % of board size
  let k = 0;
  radii.forEach((r, ring) => {
    const cap = caps[ring];
    const phase = Math.random() * Math.PI * 2;
    for (let j = 0; j < cap; j++) {
      const a = phase + (j / cap) * Math.PI * 2 + (Math.random() - 0.5) * (0.5 / cap) * Math.PI;
      const rr = R * r + (Math.random() - 0.5) * 2.2;
      cells.push({
        value: values[k++],
        x: 50 + Math.cos(a) * rr,
        y: 50 + Math.sin(a) * rr,
        rot: tilt ? Math.round((Math.random() - 0.5) * 100) : Math.round((Math.random() - 0.5) * 10),
        scale: 0.85 + 0.15 * r + Math.random() * 0.12,
      });
    }
  });
  return cells;
}
