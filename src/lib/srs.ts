/**
 * Lightweight Leitner-style spaced repetition, clocked by "questions answered"
 * rather than wall time, so it works whether you play 5 minutes or 5 hours.
 * Box 0 = just missed (shows up a lot), box 5 = rock solid (rare).
 */
export interface SrsItem {
  box: number;
  seen: number;
  correct: number;
  last: number;
}

const BOX_WEIGHT = [9, 4, 2, 1, 0.45, 0.2];
const INTERVAL = [2, 4, 9, 20, 45, 100];
const NEW_WEIGHT = 2.2;

export function weightOf(it: SrsItem | undefined, clock: number): number {
  if (!it) return NEW_WEIGHT;
  const since = clock - it.last;
  const overdue = Math.min(3, Math.max(0.08, since / INTERVAL[it.box]));
  return BOX_WEIGHT[it.box] * overdue;
}

export function pickNext(pool: string[], items: Record<string, SrsItem>, clock: number, recent: string[]): string {
  const ws = pool.map((id) => weightOf(items[id], clock) * (recent.includes(id) ? 0.02 : 1));
  const sum = ws.reduce((a, b) => a + b, 0);
  let r = Math.random() * sum;
  for (let i = 0; i < pool.length; i++) {
    r -= ws[i];
    if (r <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

export function grade(it: SrsItem | undefined, correct: boolean, clock: number): SrsItem {
  const base = it ?? { box: 0, seen: 0, correct: 0, last: clock };
  // Getting something right the very first time suggests you already know it.
  const box = correct ? Math.min(5, it ? base.box + 1 : 2) : 0;
  return { box, seen: base.seen + 1, correct: base.correct + (correct ? 1 : 0), last: clock };
}

/** 0..1 — average progress toward box 4 across the pool (unseen = 0). */
export function mastery(pool: string[], items: Record<string, SrsItem>): number {
  if (!pool.length) return 0;
  let s = 0;
  for (const id of pool) {
    const it = items[id];
    if (it) s += Math.min(it.box, 4) / 4;
  }
  return s / pool.length;
}

export function masteredCount(pool: string[], items: Record<string, SrsItem>): number {
  return pool.filter((id) => (items[id]?.box ?? 0) >= 3).length;
}
