/**
 * Infinite-deck expected-value engine.
 * Rules modelled: dealer stands on soft 17, dealer peeks for blackjack
 * (decisions are conditioned on the dealer NOT having blackjack),
 * double on any two cards, double after split, no resplits, no surrender.
 * Infinite-deck numbers are within a fraction of a percent of 6-deck exact values.
 */
export type Action = 'H' | 'S' | 'D' | 'P';
export interface Outcome {
  win: number;
  push: number;
  lose: number;
  /** Expected result per 1 unit initially bet. */
  ev: number;
}
export interface HandState {
  total: number;
  soft: boolean;
  pair?: number;
}

const VALUES = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
export const pCard = (v: number) => (v === 10 ? 4 / 13 : 1 / 13);
const LOSE: Outcome = { win: 0, push: 0, lose: 1, ev: -1 };
const zero = (): Outcome => ({ win: 0, push: 0, lose: 0, ev: 0 });
function mix(acc: Outcome, o: Outcome, p: number) {
  acc.win += p * o.win;
  acc.push += p * o.push;
  acc.lose += p * o.lose;
  acc.ev += p * o.ev;
}

export function addCard(total: number, soft: boolean, v: number): [number, boolean] {
  let t = total;
  let s = soft;
  if (v === 11) {
    if (t + 11 <= 21) return [t + 11, true];
    t += 1;
  } else t += v;
  if (t > 21 && s) {
    t -= 10;
    s = false;
  }
  return [t, s];
}

const dealerCache = new Map<number, number[]>();
/** Dealer final-total distribution: [17, 18, 19, 20, 21, bust]. */
export function dealerDist(up: number): number[] {
  const cached = dealerCache.get(up);
  if (cached) return cached;
  const memo = new Map<string, number[]>();
  const from = (t: number, s: boolean): number[] => {
    if (t > 21) return [0, 0, 0, 0, 0, 1];
    if (t >= 17) {
      const r = [0, 0, 0, 0, 0, 0];
      r[t - 17] = 1;
      return r;
    }
    const k = `${t}${s ? 's' : 'h'}`;
    const m = memo.get(k);
    if (m) return m;
    const r = [0, 0, 0, 0, 0, 0];
    for (const v of VALUES) {
      const [nt, ns] = addCard(t, s, v);
      const d = from(nt, ns);
      const p = pCard(v);
      for (let i = 0; i < 6; i++) r[i] += p * d[i];
    }
    memo.set(k, r);
    return r;
  };
  const st = up === 11 ? 11 : up;
  const ss = up === 11;
  let norm = 0;
  const r = [0, 0, 0, 0, 0, 0];
  for (const v of VALUES) {
    // Dealer peeked: no blackjack.
    if (up === 11 && v === 10) continue;
    if (up === 10 && v === 11) continue;
    const p = pCard(v);
    norm += p;
    const [nt, ns] = addCard(st, ss, v);
    const d = from(nt, ns);
    for (let i = 0; i < 6; i++) r[i] += p * d[i];
  }
  for (let i = 0; i < 6; i++) r[i] /= norm;
  dealerCache.set(up, r);
  return r;
}

export function standOutcome(total: number, up: number): Outcome {
  if (total > 21) return LOSE;
  const d = dealerDist(up);
  let win = d[5];
  let push = 0;
  let lose = 0;
  for (let i = 0; i < 5; i++) {
    const dt = 17 + i;
    if (dt < total) win += d[i];
    else if (dt === total) push += d[i];
    else lose += d[i];
  }
  return { win, push, lose, ev: win - lose };
}

const hitMemo = new Map<string, Outcome>();
export function hitOutcome(total: number, soft: boolean, up: number): Outcome {
  const k = `${up}|${total}|${soft ? 1 : 0}`;
  const m = hitMemo.get(k);
  if (m) return m;
  const acc = zero();
  for (const v of VALUES) {
    const [t, s] = addCard(total, soft, v);
    mix(acc, t > 21 ? LOSE : bestPlay(t, s, up), pCard(v));
  }
  hitMemo.set(k, acc);
  return acc;
}

/** Best of stand / hit (no doubling once you've drawn). */
function bestPlay(total: number, soft: boolean, up: number): Outcome {
  const st = standOutcome(total, up);
  if (total >= 21) return st;
  const h = hitOutcome(total, soft, up);
  return h.ev > st.ev ? h : st;
}

export function doubleOutcome(total: number, soft: boolean, up: number): Outcome {
  const acc = zero();
  for (const v of VALUES) {
    const [t] = addCard(total, soft, v);
    mix(acc, standOutcome(t, up), pCard(v));
  }
  acc.ev *= 2;
  return acc;
}

/** Split EV for both hands combined; win/push/lose are per hand. */
export function splitOutcome(v: number, up: number): Outcome {
  const acc = zero();
  const st = v === 11 ? 11 : v;
  const ss = v === 11;
  for (const c of VALUES) {
    const [t, s] = addCard(st, ss, c);
    let o: Outcome;
    if (v === 11) o = standOutcome(t, up); // split aces get one card
    else {
      const b = bestPlay(t, s, up);
      const d = doubleOutcome(t, s, up);
      o = d.ev > b.ev ? d : b;
    }
    mix(acc, o, pCard(c));
  }
  return { ...acc, ev: acc.ev * 2 };
}

export function analyze(h: HandState, up: number, actions: Action[]): Partial<Record<Action, Outcome>> {
  const r: Partial<Record<Action, Outcome>> = {};
  for (const a of actions) {
    if (a === 'S') r.S = standOutcome(h.total, up);
    if (a === 'H') r.H = hitOutcome(h.total, h.soft, up);
    if (a === 'D') r.D = doubleOutcome(h.total, h.soft, up);
    if (a === 'P' && h.pair) r.P = splitOutcome(h.pair, up);
  }
  return r;
}

/** Chance that one more card busts a hard total. */
export function bustOnHit(total: number): number {
  let p = 0;
  for (const v of VALUES) if (addCard(total, false, v)[0] > 21) p += pCard(v);
  return p;
}
