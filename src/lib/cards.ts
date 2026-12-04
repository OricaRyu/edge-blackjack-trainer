export type Suit = 's' | 'h' | 'd' | 'c';
export type Rank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';
export interface Card {
  rank: Rank;
  suit: Suit;
  id: string;
}

export const RANKS: Rank[] = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
export const SUITS: Suit[] = ['s', 'h', 'd', 'c'];

let uid = 0;
export const rand = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];
export const randInt = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));
export const randomSuit = (): Suit => rand(SUITS);
export const makeCard = (rank: Rank, suit: Suit = randomSuit()): Card => ({ rank, suit, id: `c${++uid}` });

/** Blackjack value. Ace = 11. */
export function rankValue(r: Rank): number {
  if (r === 'A') return 11;
  if (r === 'K' || r === 'Q' || r === 'J' || r === '10') return 10;
  return Number(r);
}

/** Hi-Lo tag: 2–6 = +1, 7–9 = 0, 10–A = −1. */
export function hiLo(r: Rank): number {
  const v = rankValue(r);
  if (v <= 6) return 1;
  if (v >= 10) return -1;
  return 0;
}

export function rankForValue(v: number): Rank {
  if (v === 11) return 'A';
  if (v === 10) return rand(['10', 'J', 'Q', 'K'] as Rank[]);
  return String(v) as Rank;
}

export function shuffle<T>(a: readonly T[]): T[] {
  const arr = [...a];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function makeDeck(decks = 1): Card[] {
  const out: Card[] = [];
  for (let d = 0; d < decks; d++) for (const s of SUITS) for (const r of RANKS) out.push(makeCard(r, s));
  return out;
}

export const fmtSigned = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '0');
