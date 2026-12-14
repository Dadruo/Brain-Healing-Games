export type TaskSpec =
  | { kind: 'dots'; count: number; flashMs: number }
  | { kind: 'angle'; target: number; k: number }
  | { kind: 'split'; percent: number; fromRight: boolean; k: number };

export interface TaskResult {
  score: number; // 0‥100
  detail: string;
  /** Time from when the task became answerable to the answer. */
  ms: number;
}

/** Answer faster than this for a speed bonus (max SPEED_MAX per task). */
export const TARGET_MS: Record<TaskSpec['kind'], number> = { dots: 5000, angle: 6000, split: 5000 };
export const SPEED_MAX = 25;

const rnd = (lo: number, hi: number) => lo + Math.floor(Math.random() * (hi - lo + 1));

export function makeLevel(level: number): TaskSpec[] {
  const L = Math.max(1, level);
  let percent = rnd(3, 97);
  while ([25, 50, 75].includes(percent)) percent = rnd(3, 97);
  let target = rnd(5, 355);
  while (target % 90 === 0) target = rnd(5, 355);
  const tasks: TaskSpec[] = [
    { kind: 'dots', count: Math.min(60, rnd(4 + L, 8 + 2 * L)), flashMs: Math.max(200, 900 - 50 * (L - 1)) },
    { kind: 'angle', target, k: Math.min(8, 2.5 + 0.25 * (L - 1)) },
    { kind: 'split', percent, fromRight: Math.random() < 0.5, k: Math.min(15, 6 + 0.5 * (L - 1)) },
  ];
  for (let i = tasks.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [tasks[i], tasks[j]] = [tasks[j], tasks[i]];
  }
  return tasks;
}

/** Average task score needed to keep your life. */
export const passThreshold = (level: number) => Math.min(80, 50 + 3 * (level - 1));
export const levelMultiplier = (level: number) => Math.round((1 + 0.15 * (level - 1)) * 100) / 100;
export const START_LIVES = 3;

export const scoreFromError = (error: number, k: number) => Math.max(0, Math.round(100 - error * k));
