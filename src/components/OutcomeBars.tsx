import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import type { Action, Outcome } from '../lib/ev';
import { ACTION_NAME, fmtEV } from '../lib/strategy';

const ORDER: Action[] = ['H', 'S', 'D', 'P'];
const w = (x: number) => `${(x * 100).toFixed(1)}%`;

export function OutcomeBars({ analyses, correct, chosen }: { analyses: Partial<Record<Action, Outcome>>; correct: Action; chosen?: Action }) {
  const rows = ORDER.filter((a) => analyses[a]);
  // If two options round to the same number, show an extra decimal so the gap is visible.
  const shown = rows.map((a) => fmtEV(analyses[a]!.ev));
  const precise = new Set(shown).size < shown.length;
  const ev = (x: number) => (precise ? `${x >= 0 ? '+' : '−'}${Math.abs(x * 100).toFixed(2)}%` : fmtEV(x));
  return (
    <div className="obars">
      {rows.map((a, i) => {
        const o = analyses[a]!;
        const cls = a === correct ? 'is-correct' : a === chosen ? 'is-chosen' : '';
        return (
          <div className={`obar-row ${cls}`} key={a}>
            <div className="obar-label">
              <span className={`act-dot act-${a}`} />
              {ACTION_NAME[a]}
              {a === correct && <Check size={14} className="obar-check" />}
            </div>
            <div className="obar-track" title={`Win ${w(o.win)} · Push ${w(o.push)} · Lose ${w(o.lose)}${a === 'P' ? ' (per hand)' : ''}`}>
              <motion.span className="seg win" initial={{ width: 0 }} animate={{ width: w(o.win) }} transition={{ delay: 0.1 + i * 0.07, duration: 0.6, ease: 'easeOut' }} />
              <motion.span className="seg push" initial={{ width: 0 }} animate={{ width: w(o.push) }} transition={{ delay: 0.1 + i * 0.07, duration: 0.6, ease: 'easeOut' }} />
              <motion.span className="seg lose" initial={{ width: 0 }} animate={{ width: w(o.lose) }} transition={{ delay: 0.1 + i * 0.07, duration: 0.6, ease: 'easeOut' }} />
              <span className="obar-win-label">{Math.round(o.win * 100)}%</span>
            </div>
            <div className={`obar-ev ${o.ev >= 0 ? 'pos' : 'neg'}`}>{ev(o.ev)}</div>
          </div>
        );
      })}
      <div className="obar-legend">
        <span>
          <i className="lg win" /> Win
        </span>
        <span>
          <i className="lg push" /> Push
        </span>
        <span>
          <i className="lg lose" /> Lose
        </span>
        <span className="obar-legend-ev">EV = avg. result per bet</span>
      </div>
    </div>
  );
}
