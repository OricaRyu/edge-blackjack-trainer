import { Coins, Copy, Feather, Hand, Layers, type LucideIcon } from 'lucide-react';
import { bustOnHit, dealerDist, pCard, type Action, type HandState, type Outcome } from './ev';
import { makeCard, rand, rankForValue, shuffle, SUITS, type Card } from './cards';
import type { SrsItem } from './srs';

export type Category = 'hard' | 'soft' | 'pair';
export interface Situation {
  id: string;
  cat: Category;
  /** hard: total · soft: the non-ace card (A,key) · pair: card value (11 = aces) */
  key: number;
  up: number;
}

export const UPCARDS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
export const upLabel = (u: number) => (u === 11 ? 'A' : String(u));
export const upName = (u: number) => (u === 11 ? 'Ace' : String(u));
const withArticle = (u: number) => (u === 8 || u === 11 ? `an ${upName(u)}` : `a ${upName(u)}`);
export const ACTION_NAME: Record<Action, string> = { H: 'Hit', S: 'Stand', D: 'Double', P: 'Split' };
export const RULES_TEXT = '6 decks · Dealer stands on soft 17 · Double after split · Dealer peeks';

/* ------------------------------------------------------------------ */
/* Basic strategy chart: 4–8 decks, S17, DAS, no surrender.            */
/* Columns: dealer 2 3 4 5 6 7 8 9 10 A                                */
/* D = double (else hit) · X = double (else stand) · P = split         */
/* ------------------------------------------------------------------ */
const HARD: Record<number, string> = {
  8: 'HHHHHHHHHH',
  9: 'HDDDDHHHHH',
  10: 'DDDDDDDDHH',
  11: 'DDDDDDDDDH',
  12: 'HHSSSHHHHH',
  13: 'SSSSSHHHHH',
  14: 'SSSSSHHHHH',
  15: 'SSSSSHHHHH',
  16: 'SSSSSHHHHH',
  17: 'SSSSSSSSSS',
};
const SOFT: Record<number, string> = {
  2: 'HHHDDHHHHH',
  3: 'HHHDDHHHHH',
  4: 'HHDDDHHHHH',
  5: 'HHDDDHHHHH',
  6: 'HDDDDHHHHH',
  7: 'SXXXXSSHHH',
  8: 'SSSSSSSSSS',
  9: 'SSSSSSSSSS',
};
const PAIR: Record<number, string> = {
  2: 'PPPPPPHHHH',
  3: 'PPPPPPHHHH',
  4: 'HHHPPHHHHH',
  5: 'DDDDDDDDHH',
  6: 'PPPPPHHHHH',
  7: 'PPPPPPHHHH',
  8: 'PPPPPPPPPP',
  9: 'PPPPPSPPSS',
  10: 'SSSSSSSSSS',
  11: 'PPPPPPPPPP',
};

export type Code = 'H' | 'S' | 'D' | 'X' | 'P';
const hardCode = (t: number, i: number) => HARD[Math.max(8, Math.min(17, t))][i] as Code;

export function chartCode(s: Situation): Code {
  const i = s.up - 2;
  if (s.cat === 'hard') return hardCode(s.key, i);
  if (s.cat === 'soft') return SOFT[s.key][i] as Code;
  return PAIR[s.key][i] as Code;
}

function resolveCode(code: Code, allowed: Action[]): Action {
  if (code === 'D') return allowed.includes('D') ? 'D' : 'H';
  if (code === 'X') return allowed.includes('D') ? 'D' : 'S';
  return code;
}

export function correctAction(s: Situation, allowed: Action[]): Action {
  let code = chartCode(s);
  if (code === 'P' && !allowed.includes('P')) code = s.key === 11 ? 'H' : hardCode(s.key * 2, s.up - 2);
  return resolveCode(code, allowed);
}

export function availableActions(s: Situation, allowed: Action[]): Action[] {
  return allowed.filter((a) => a !== 'P' || s.cat === 'pair');
}

/* ------------------------------------------------------------------ */
/* Situations & units                                                  */
/* ------------------------------------------------------------------ */
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const mk = (cat: Category, key: number, up: number): Situation => ({ id: `${cat[0]}${key}v${up}`, cat, key, up });

export const ALL_SITUATIONS: Situation[] = [
  ...range(5, 19).flatMap((k) => UPCARDS.map((u) => mk('hard', k, u))),
  ...range(2, 9).flatMap((k) => UPCARDS.map((u) => mk('soft', k, u))),
  ...range(2, 11).flatMap((k) => UPCARDS.map((u) => mk('pair', k, u))),
];
export const SIT_BY_ID = new Map(ALL_SITUATIONS.map((s) => [s.id, s]));
export const ALL_IDS = ALL_SITUATIONS.map((s) => s.id);
const ids = (cat: Category, keys: number[]) => keys.flatMap((k) => UPCARDS.map((u) => mk(cat, k, u).id));

export interface Unit {
  id: string;
  title: string;
  subtitle: string;
  blurb: string;
  icon: LucideIcon;
  actions: Action[];
  pool: string[];
  tone: string;
}

export const UNITS: Unit[] = [
  {
    id: 'stiff',
    title: 'Stiff Hands',
    subtitle: 'Hard 12–16',
    blurb: 'The hands that hurt. Learn when to stand and let the dealer bust.',
    icon: Hand,
    actions: ['H', 'S'],
    pool: ids('hard', range(12, 16)),
    tone: 'var(--hit)',
  },
  {
    id: 'double',
    title: 'Doubling Down',
    subtitle: 'Hard 9–11',
    blurb: 'Press your advantage. Know exactly when to put more money out.',
    icon: Coins,
    actions: ['H', 'S', 'D'],
    pool: ids('hard', range(9, 11)),
    tone: 'var(--double)',
  },
  {
    id: 'soft',
    title: 'Soft Hands',
    subtitle: 'A,2 through A,9',
    blurb: 'An Ace gives you a free hit. Use it to double against weak dealers.',
    icon: Feather,
    actions: ['H', 'S', 'D'],
    pool: ids('soft', range(2, 9)),
    tone: 'var(--stand)',
  },
  {
    id: 'pairs',
    title: 'Pairs',
    subtitle: 'To split or not',
    blurb: 'Always split Aces and 8s. Never 5s or 10s. Learn the rest.',
    icon: Copy,
    actions: ['H', 'S', 'D', 'P'],
    pool: ids('pair', range(2, 11)),
    tone: 'var(--split)',
  },
  {
    id: 'full',
    title: 'Full Shoe',
    subtitle: 'Everything, mixed',
    blurb: 'Every hand from the chart, shuffled together. The final exam.',
    icon: Layers,
    actions: ['H', 'S', 'D', 'P'],
    pool: ALL_IDS,
    tone: 'var(--accent)',
  },
];

export const MISTAKES_UNIT_BASE = {
  id: 'mistakes',
  title: 'Review Mistakes',
  subtitle: 'Your weak spots',
  blurb: 'Hands you have been getting wrong.',
  icon: Layers,
  actions: ['H', 'S', 'D', 'P'] as Action[],
  tone: 'var(--bad)',
};

export function mistakesPool(srs: Record<string, SrsItem>): string[] {
  return ALL_IDS.filter((id) => {
    const it = srs[id];
    return it && it.seen > it.correct && (it.box === 0 || it.correct / it.seen < 0.75);
  });
}

export function getUnit(id: string, srs: Record<string, SrsItem>): Unit | undefined {
  if (id === 'mistakes') return { ...MISTAKES_UNIT_BASE, pool: mistakesPool(srs) };
  return UNITS.find((u) => u.id === id);
}

/* ------------------------------------------------------------------ */
/* Hands                                                               */
/* ------------------------------------------------------------------ */
export function handState(s: Situation): HandState {
  if (s.cat === 'hard') return { total: s.key, soft: false };
  if (s.cat === 'soft') return { total: 11 + s.key, soft: true };
  return s.key === 11 ? { total: 12, soft: true, pair: 11 } : { total: s.key * 2, soft: false, pair: s.key };
}

const pairName = (k: number) => (k === 11 ? 'Aces' : `${k}s`);
export function sitLabel(s: Situation): string {
  const up = upName(s.up);
  if (s.cat === 'hard') return `Hard ${s.key} vs ${up}`;
  if (s.cat === 'soft') return `Soft ${11 + s.key} (A,${s.key}) vs ${up}`;
  return `Pair of ${pairName(s.key)} vs ${up}`;
}
export function rowLabel(cat: Category, key: number): string {
  if (cat === 'hard') return String(key);
  if (cat === 'soft') return `A,${key}`;
  const k = key === 11 ? 'A' : String(key);
  return `${k},${k}`;
}
export function totalLabel(s: Situation): string {
  if (s.cat === 'hard') return String(s.key);
  if (s.cat === 'soft') return `Soft ${11 + s.key}`;
  return s.key === 11 ? 'Soft 12' : String(s.key * 2);
}

export interface Deal {
  player: Card[];
  up: Card;
}
export function dealSituation(s: Situation): Deal {
  let vals: number[];
  if (s.cat === 'hard') {
    const opts: number[][] = [];
    for (let a = 2; a <= 10; a++) {
      const b = s.key - a;
      if (b > a && b <= 10) opts.push([a, b]);
    }
    vals = shuffle(rand(opts));
  } else if (s.cat === 'soft') vals = Math.random() < 0.5 ? [11, s.key] : [s.key, 11];
  else vals = [s.key, s.key];
  let player: Card[];
  if (s.cat === 'pair') {
    const r = rankForValue(s.key);
    const [s1, s2] = shuffle(SUITS);
    player = [makeCard(r, s1), makeCard(r, s2)];
  } else player = vals.map((v) => makeCard(rankForValue(v)));
  return { player, up: makeCard(rankForValue(s.up)) };
}

/* ------------------------------------------------------------------ */
/* Explanations                                                        */
/* ------------------------------------------------------------------ */
export const pct = (x: number) => `${Math.round(x * 100)}%`;
export const fmtEV = (x: number) => `${x >= 0 ? '+' : '−'}${Math.abs(x * 100).toFixed(1)}%`;

export interface Explanation {
  reason: string;
  tip: string;
  facts: { label: string; value: string }[];
  /** Expected dollars lost per 100 hands at $10, by choosing `chosen` over `correct`. */
  cost?: number;
  close: boolean;
}

function group(s: Situation): string {
  if (s.cat === 'pair') return 'pair';
  if (s.cat === 'soft') return 'soft';
  if (s.key <= 8) return 'low';
  if (s.key <= 11) return 'double';
  if (s.key <= 16) return 'stiff';
  return 'pat';
}

const TIPS: Record<string, string> = {
  low: 'Hard 8 or less: always hit. No single card can bust you.',
  double: 'Double 11 vs 2–10, 10 vs 2–9, and 9 vs 3–6.',
  stiff: 'Stand on 12–16 vs 2–6 (but hit 12 vs 2 or 3). Hit 12–16 vs 7 through Ace.',
  pat: 'Hard 17 or more: always stand.',
  soft: 'Soft hands: double vs weak dealers (5–6 for A2/A3, 4–6 for A4/A5, 3–6 for A6/A7). Soft 19+ stands.',
  pair: 'Always split Aces and 8s. Never split 5s or 10s. Split 2s, 3s, 7s vs 2–7.',
};

function reasonFor(s: Situation, correct: Action, h: HandState, bust: number, pb: number, an: Partial<Record<Action, Outcome>>): string {
  const U = withArticle(s.up);
  const weak = s.up >= 2 && s.up <= 6;
  const tenP = pct(pCard(10));
  if (s.cat === 'hard') {
    const t = s.key;
    if (t <= 8) return `You can't bust a hard ${t} with one card — the best you can draw only takes you to ${t + 10}. Always take a card.`;
    if (t <= 11) {
      if (correct === 'D') {
        if (t === 11) return `11 is the best doubling hand: ${tenP} of the deck is 10-value and makes 21, and no card can bust you. Get more money on the table while you have the edge.`;
        if (t === 10) return `10 is a strong doubling hand: ${tenP} of cards give you 20, and the dealer's ${upName(s.up)} is weaker than your start. Press the advantage.`;
        return `Double 9 only against the weakest dealer cards. With ${U} showing the dealer busts ${pct(bust)} of the time, so the extra bet is worth it.`;
      }
      return `Doubling ${t} against ${U} is too aggressive — the dealer's card is strong enough that you want the option to keep drawing. Hit (you can't bust with one card).`;
    }
    if (t <= 16) {
      if (correct === 'S')
        return `Dealer shows ${U} — a "bust card". They bust ${pct(bust)} of the time. Hitting your ${t} busts you ${pct(pb)} of the time, so let the dealer take the risk.`;
      if (t === 12 && weak)
        return `12 vs ${upName(s.up)} is a classic exception. Only 10-value cards bust you (${pct(pb)}), and the dealer's ${upName(s.up)} isn't weak enough to wait on — they bust only ${pct(bust)}. Take a card.`;
      return `Dealer shows ${U} and will finish with 17+ about ${pct(1 - bust)} of the time. Standing on ${t} only wins when they bust (${pct(bust)}). Hitting risks a ${pct(pb)} bust, but it still loses less money over time.`;
    }
    return `Hard ${t} is a stand against everything. Hitting busts you ${pct(pb)} of the time.`;
  }
  if (s.cat === 'soft') {
    const tot = h.total;
    if (s.key <= 6) {
      if (correct === 'D')
        return `Soft ${tot} can't bust with one card, and ${U} is a weak dealer card (busts ${pct(bust)}). Doubling gets extra money in when you hold the edge.`;
      return `Soft ${tot} is too weak to stand on, and ${U} isn't weak enough to double against. Take a free card — the Ace can count as 1, so you can't bust.`;
    }
    if (s.key === 7) {
      if (correct === 'D') return `Soft 18 vs ${upName(s.up)}: the dealer busts ${pct(bust)} of the time. Doubling your soft 18 earns more than standing on it.`;
      if (correct === 'S') return `Soft 18 is a decent hand vs ${U}: the dealer often lands on 17 or 18, so standing wins or pushes enough.`;
      return `Soft 18 looks good, but ${U} often makes 19 or 20 — standing on 18 wins only ${pct(an.S?.win ?? 0)}. You can't bust with one card, so hitting improves your odds.`;
    }
    return `Soft ${tot} is a strong made hand. Stand and make the dealer beat it.`;
  }
  // pairs
  const k = s.key;
  if (k === 11) return `Always split Aces. Each Ace starts a hand worth 11 and ${tenP} of the time draws a 10 for 21. One soft 12 is a weak hand by comparison.`;
  if (k === 8) return `Always split 8s. 16 is the worst total in blackjack; two hands starting from 8 lose far less${s.up >= 9 ? ` — even against ${U}` : ''}.`;
  if (k === 10) return `Never split 10s. A 20 wins about ${pct(an.S?.win ?? 0)} of the time against ${U} — don't break up a winning hand.`;
  if (k === 5) return `Never split 5s. Treat them as a hard 10${correct === 'D' ? ' — a great doubling hand here' : ' and just hit'}.`;
  if (k === 9) {
    if (correct === 'P') return `Split 9s vs ${upName(s.up)}: two hands starting at 9 beat a single 18 against this dealer card.`;
    if (s.up === 7) return `Stand: the dealer's 7 most likely ends on 17, which your 18 already beats.`;
    return `Stand: splitting 9s into ${U} just doubles your money at risk against a strong dealer hand.`;
  }
  if (k === 4) {
    if (correct === 'P') return `Split 4s only vs 5 or 6 — with double after split, each 4 can turn into a strong double against a weak dealer.`;
    return `A pair of 4s is just a hard 8. Take a card.`;
  }
  if (k === 6) {
    if (correct === 'P') return `Split 6s vs ${upName(s.up)}: 12 is a weak total, but the dealer is weak too — two hands starting at 6 win more.`;
    return `Hard 12 vs ${U}: don't split into a strong dealer card. Just hit.`;
  }
  if (correct === 'P') return `Split vs a weak dealer (${upName(s.up)}): each small card can grow into a good hand while the dealer struggles.`;
  return `The dealer's ${upName(s.up)} is too strong to split into. Hit and try to improve.`;
}

export function explain(s: Situation, correct: Action, chosen: Action, an: Partial<Record<Action, Outcome>>): Explanation {
  const h = handState(s);
  const bust = dealerDist(s.up)[5];
  const pb = h.soft ? 0 : bustOnHit(h.total);
  const facts = [{ label: `Dealer ${upLabel(s.up)} busts`, value: pct(bust) }];
  if (h.soft) facts.push({ label: 'Bust risk on one hit', value: '0%' });
  else if (h.total >= 12) facts.push({ label: 'You bust if you hit', value: pct(pb) });
  else facts.push({ label: 'Bust risk on one hit', value: '0%' });
  const ec = an[correct]?.ev;
  const eh = an[chosen]?.ev;
  let close = false;
  let cost: number | undefined;
  if (chosen !== correct && ec !== undefined && eh !== undefined) {
    const diff = ec - eh;
    close = diff < 0.012;
    cost = Math.max(0, diff) * 1000;
  }
  return { reason: reasonFor(s, correct, h, bust, pb, an), tip: TIPS[group(s)], facts, cost, close };
}

/** Code shown in the chart grid. */
export const codeLabel = (c: Code) => (c === 'X' ? 'Ds' : c);
