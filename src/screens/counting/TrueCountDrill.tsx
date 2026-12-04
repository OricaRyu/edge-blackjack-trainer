import { AnimatePresence, motion } from 'framer-motion';
import { Check, Info, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { Summary } from '../../components/Summary';
import { ProgressBar } from '../../components/ui';
import { fmtSigned, rand, randInt, shuffle } from '../../lib/cards';
import { useKeys } from '../../lib/hooks';
import { navigate } from '../../lib/router';
import { buzz, sfx } from '../../lib/sound';
import { awardXp, bumpStats } from '../../lib/store';

const ROUNDS = 12;
const SHOE = 6;

type Q =
  | { kind: 'calc'; rc: number; decks: number; answer: number; options: number[]; id: number }
  | { kind: 'tray'; dealt: number; fill: number; answer: number; options: number[]; id: number }
  | { kind: 'full'; rc: number; dealt: number; fill: number; answer: number; options: number[]; id: number };

let qid = 0;
const fmtDecks = (d: number) => (Number.isInteger(d) ? String(d) : d.toFixed(1));
const tc = (rc: number, decks: number) => Math.trunc(rc / decks);

function intOptions(answer: number): number[] {
  // Always include the off-by-one neighbours (the classic rounding mistakes).
  const set = new Set([answer, answer - 1, answer + 1, answer + rand([-2, 2])]);
  return [...set].sort((a, b) => a - b);
}

function makeQ(n: number): Q {
  const kind = n % 3 === 0 ? 'calc' : n % 3 === 1 ? 'tray' : 'full';
  if (kind === 'calc') {
    const decks = rand([1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5]);
    let rc = 0;
    while (rc === 0) rc = randInt(-12, 16);
    const answer = tc(rc, decks);
    return { kind, rc, decks, answer, options: intOptions(answer), id: ++qid };
  }
  const dealt = rand([0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5]);
  const fill = Math.max(0.2, Math.min(SHOE - 0.3, dealt + (Math.random() - 0.5) * 0.3));
  const remaining = SHOE - dealt;
  if (kind === 'tray') {
    const set = new Set([remaining]);
    for (const d of shuffle([-0.5, 0.5, -1, 1, 1.5, -1.5])) {
      if (set.size >= 4) break;
      const v = remaining + d;
      if (v >= 0.5 && v <= 5.5) set.add(v);
    }
    return { kind, dealt, fill, answer: remaining, options: [...set].sort((a, b) => a - b), id: ++qid };
  }
  let rc = 0;
  while (rc === 0) rc = randInt(-10, 14);
  const answer = tc(rc, remaining);
  return { kind, rc, dealt, fill, answer, options: intOptions(answer), id: ++qid };
}

function Tray({ fill }: { fill: number }) {
  const h = 200;
  const per = h / SHOE;
  const fh = fill * per;
  return (
    <div className="tray">
      <svg viewBox="0 0 120 230" width="120" height="230" aria-label="Discard tray">
        <defs>
          <pattern id="cardEdges" width="6" height="3" patternUnits="userSpaceOnUse">
            <rect width="6" height="3" fill="var(--tray-card)" />
            <rect y="2.2" width="6" height="0.8" fill="var(--tray-edge)" />
          </pattern>
        </defs>
        <rect x="18" y="10" width="84" height={h + 6} rx="8" fill="var(--tray-bg)" stroke="var(--border-strong)" strokeWidth="2" />
        <motion.rect
          x="24"
          width="72"
          rx="3"
          fill="url(#cardEdges)"
          initial={{ height: 0, y: 13 + h }}
          animate={{ height: fh, y: 13 + h - fh }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        />
        {Array.from({ length: SHOE - 1 }, (_, i) => (
          <line key={i} x1="104" x2="112" y1={13 + h - (i + 1) * per} y2={13 + h - (i + 1) * per} stroke="var(--text-3)" strokeWidth="2" />
        ))}
      </svg>
      <span className="tray-label">Discard tray · {SHOE}-deck shoe</span>
    </div>
  );
}

export function TrueCountDrill() {
  const [run, setRun] = useState(0);
  return <Game key={run} onAgain={() => setRun((r) => r + 1)} />;
}

function Game({ onAgain }: { onAgain: () => void }) {
  const [n, setN] = useState(0);
  const [q, setQ] = useState(() => makeQ(0));
  const [picked, setPicked] = useState<number | null>(null);
  const [phase, setPhase] = useState<'play' | 'summary'>('play');
  const stats = useRef({ correct: 0, xp: 0 });

  const pick = (v: number) => {
    if (picked !== null) return;
    const right = v === q.answer;
    if (right) {
      stats.current.correct++;
      sfx.correct();
    } else {
      sfx.wrong();
      buzz(70);
    }
    setPicked(v);
  };
  const next = () => {
    if (picked === null) return;
    if (n + 1 >= ROUNDS) {
      const s = stats.current;
      s.xp = s.correct * 3 + (s.correct === ROUNDS ? 15 : 0);
      awardXp(s.xp);
      bumpStats((st) => ({ drills: st.drills + 1, countCorrect: st.countCorrect + s.correct, countAttempts: st.countAttempts + ROUNDS }));
      setPhase('summary');
      return;
    }
    setN(n + 1);
    setQ(makeQ(n + 1));
    setPicked(null);
  };

  const keys: Record<string, () => void> = { Enter: next, ' ': next };
  q.options.forEach((o, i) => (keys[String(i + 1)] = () => pick(o)));
  useKeys(keys, phase === 'play');

  if (phase === 'summary') {
    const s = stats.current;
    return (
      <Summary
        title={s.correct === ROUNDS ? 'Math machine!' : 'True count complete'}
        subtitle="True count = running count ÷ decks remaining. Bet more as it climbs."
        xp={s.xp}
        accuracy={s.correct / ROUNDS}
        onAgain={onAgain}
        onDone={() => navigate('/counting')}
      />
    );
  }

  const isDecks = q.kind === 'tray';
  const explanation =
    q.kind === 'calc'
      ? `${fmtSigned(q.rc)} ÷ ${fmtDecks(q.decks)} = ${(q.rc / q.decks).toFixed(2)} → round toward zero → ${fmtSigned(q.answer)}`
      : q.kind === 'tray'
        ? `About ${fmtDecks(q.dealt)} decks are in the tray, so ${fmtDecks(q.answer)} of ${SHOE} remain. Estimate to the nearest half deck.`
        : `${fmtDecks(q.dealt)} dealt → ${fmtDecks(SHOE - q.dealt)} remain. ${fmtSigned(q.rc)} ÷ ${fmtDecks(SHOE - q.dealt)} = ${(q.rc / (SHOE - q.dealt)).toFixed(2)} → ${fmtSigned(q.answer)}`;

  return (
    <div className="drill">
      <div className="lesson-top">
        <button className="icon-btn" onClick={() => navigate('/counting')} aria-label="Quit">
          <X size={22} />
        </button>
        <ProgressBar value={(n + (picked !== null ? 1 : 0)) / ROUNDS} />
        <span className="pill pill-muted">
          {n + 1}/{ROUNDS}
        </span>
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={q.id} className="tc-q" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }}>
          <h2>{q.kind === 'tray' ? 'How many decks remain?' : 'What is the true count?'}</h2>
          <div className="tc-body">
            {q.kind !== 'calc' && <Tray fill={q.fill} />}
            <div className="tc-facts">
              {q.kind !== 'tray' && (
                <div className="tc-fact">
                  <span>Running count</span>
                  <b className={q.rc > 0 ? 'pos' : 'neg'}>{fmtSigned(q.rc)}</b>
                </div>
              )}
              {q.kind === 'calc' && (
                <div className="tc-fact">
                  <span>Decks remaining</span>
                  <b>{fmtDecks(q.decks)}</b>
                </div>
              )}
              {q.kind === 'full' && (
                <div className="tc-fact">
                  <span>Decks remaining</span>
                  <b>?</b>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      <div className="choice-grid">
        {q.options.map((o, i) => {
          const state = picked === null ? '' : o === q.answer ? 'correct' : o === picked ? 'wrong' : 'dim';
          return (
            <motion.button key={`${q.id}-${o}`} className={`choice ${state}`} whileTap={{ scale: 0.95 }} onClick={() => pick(o)}>
              {isDecks ? fmtDecks(o) : fmtSigned(o)}
              <kbd>{i + 1}</kbd>
            </motion.button>
          );
        })}
      </div>

      <AnimatePresence>
        {picked !== null && (
          <motion.div className={`fsheet ${picked === q.answer ? 'good' : 'bad'}`} initial={{ y: '105%' }} animate={{ y: 0 }} exit={{ y: '105%' }} transition={{ type: 'spring', stiffness: 360, damping: 34 }}>
            <div className="fsheet-inner">
              <div className="fsheet-head">
                <span className="fsheet-icon">{picked === q.answer ? <Check size={22} strokeWidth={3} /> : <X size={22} strokeWidth={3} />}</span>
                <div className="fsheet-titles">
                  <div className="fsheet-title">{picked === q.answer ? 'Correct!' : `Answer: ${isDecks ? fmtDecks(q.answer) : fmtSigned(q.answer)}`}</div>
                </div>
              </div>
              <div className="callout tip">
                <Info size={16} />
                <span>{explanation}</span>
              </div>
              <div className="fsheet-actions">
                <button className={`btn btn-block btn-lg ${picked === q.answer ? 'btn-good' : 'btn-bad'}`} onClick={next}>
                  Continue
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
