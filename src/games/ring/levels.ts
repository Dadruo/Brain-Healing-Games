export interface RingLevel {
  level: number;
  /** Find 1 → target. */
  target: number;
  /** Numbers on the board (target + distractors above it). */
  total: number;
  /** Base rotation speed in degrees per second (0 = static). */
  speed: number;
  tilt: boolean;
  timeLimitMs: number;
}

/** Endless difficulty curve: more numbers → distractors → faster spin → less time. */
export function ringLevel(level: number): RingLevel {
  const L = Math.max(1, Math.floor(level));
  const target = Math.min(10 + 5 * (L - 1), 60);
  const extra = L <= 2 ? 0 : Math.min(25, (L - 2) * 3);
  const speed = L < 2 ? 0 : Math.min(6 + (L - 2) * 2.5, 40);
  const perNumber = Math.max(1.1, 2.3 - Math.max(0, L - 11) * 0.06);
  return {
    level: L,
    target,
    total: target + extra,
    speed,
    tilt: L >= 7,
    timeLimitMs: Math.round(target * perNumber + 6) * 1000,
  };
}

export const WRONG_PENALTY_MS = 2000;

export interface LevelPoints {
  base: number;
  timeBonus: number;
  perfect: number;
  multiplier: number;
  total: number;
}

export function levelPoints(lv: RingLevel, timeLeftMs: number, errors: number): LevelPoints {
  const base = lv.target * 10;
  const timeBonus = Math.floor(Math.max(0, timeLeftMs) / 1000) * 5;
  const perfect = errors === 0 ? 50 : 0;
  const multiplier = Math.round((1 + 0.15 * (lv.level - 1)) * 100) / 100;
  return { base, timeBonus, perfect, multiplier, total: Math.round((base + timeBonus + perfect) * multiplier) };
}

export interface RingCell {
  value: number;
  ring: number;
  /** Position in % of the board. */
  x: number;
  y: number;
  tilt: number;
}

/** Places numbers on concentric rings; ring capacity ∝ circumference. */
export function buildRingBoard(lv: RingLevel): { cells: RingCell[]; rings: number } {
  const total = lv.total;
  const rings = total <= 15 ? 2 : total <= 30 ? 3 : total <= 55 ? 4 : 5;
  const inner = rings === 2 ? 0.45 : 0.24;
  const radii = Array.from({ length: rings }, (_, i) => inner + ((1 - inner) * i) / (rings - 1));
  const sum = radii.reduce((a, b) => a + b, 0);
  const caps = radii.map((r) => Math.max(3, Math.round((total * r) / sum)));
  caps[rings - 1] += total - caps.reduce((a, b) => a + b, 0);

  const values = Array.from({ length: total }, (_, i) => i + 1);
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }

  const R = 40;
  const cells: RingCell[] = [];
  let k = 0;
  radii.forEach((r, ring) => {
    const cap = caps[ring];
    const phase = Math.random() * Math.PI * 2;
    for (let j = 0; j < cap; j++) {
      const a = phase + (j / cap) * Math.PI * 2;
      cells.push({
        value: values[k++],
        ring,
        x: 50 + Math.cos(a) * R * r,
        y: 50 + Math.sin(a) * R * r,
        tilt: lv.tilt ? Math.round((Math.random() - 0.5) * 90) : 0,
      });
    }
  });
  return { cells, rings };
}
