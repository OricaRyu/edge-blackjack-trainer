import { AnimatePresence, motion } from 'framer-motion';
import { Check, Gauge, Layers, Play, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Keypad } from '../../components/Keypad';
import { PlayingCard } from '../../components/PlayingCard';
import { Summary } from '../../components/Summary';
import { ProgressBar, Segmented, TopBar } from '../../components/ui';
import { fmtSigned, hiLo, makeDeck, shuffle, type Card } from '../../lib/cards';
import { navigate } from '../../lib/router';
import { buzz, sfx } from '../../lib/sound';
import { awardXp, bumpStats, useStore } from '../../lib/store';

const SPEEDS = [
  { value: 1500, label: 'Relaxed', bonus: 0 },
  { value: 1000, label: 'Steady', bonus: 3 },
  { value: 650, label: 'Quick', bonus: 6 },
  { value: 400, label: 'Casino', bonus: 10 },
];
const COUNTS = [10, 20, 30, 52];

type Phase = 'setup' | 'countdown' | 'deal' | 'answer' | 'result';

export function RunningDrill() {
  const passed = useStore().stats.runningPassed;
  const [phase, setPhase] = useState<Phase>('setup');
  const [n, setN] = useState(20);
  const [ms, setMs] = useState(1000);
  const [per, setPer] = useState(1);
  const [cards, setCards] = useState<Card[]>([]);
  const [idx, setIdx] = useState(0);
  const [cd, setCd] = useState(3);
  const [guess, setGuess] = useState(0);
  const [xp, setXp] = useState(0);

  const actual = useMemo(() => cards.reduce((a, c) => a + hiLo(c.rank), 0), [cards]);

  const start = () => {
    setCards(shuffle(makeDeck()).slice(0, n));
    setIdx(0);
    setCd(3);
    setPhase('countdown');
  };

  useEffect(() => {
    if (phase !== 'countdown') return;
    sfx.tick();
    const t = setTimeout(() => {
      if (cd <= 1) setPhase('deal');
      else setCd(cd - 1);
    }, 650);
    return () => clearTimeout(t);
  }, [phase, cd]);

  useEffect(() => {
    if (phase !== 'deal') return;
    sfx.deal();
    const t = setTimeout(() => {
      if (idx + per >= cards.length) setPhase('answer');
      else setIdx(idx + per);
    }, ms);
    return () => clearTimeout(t);
  }, [phase, idx, ms, per, cards.length]);

  const submit = (g: number) => {
    const right = g === actual;
    const bonus = SPEEDS.find((s) => s.value === ms)?.bonus ?? 0;
    const earned = right ? Math.round(5 + n / 4 + bonus + (per === 2 ? 3 : 0)) : 2;
    setGuess(g);
    setXp(earned);
    awardXp(earned);
    const key = `${n}-${ms}-${per}`;
    bumpStats((st) => ({
      cardsCounted: st.cardsCounted + n,
      drills: st.drills + 1,
      countCorrect: st.countCorrect + (right ? 1 : 0),
      countAttempts: st.countAttempts + 1,
      runningPassed: right ? { ...st.runningPassed, [key]: (st.runningPassed[key] ?? 0) + 1 } : st.runningPassed,
    }));
    if (!right) {
      sfx.wrong();
      buzz([60, 40, 60]);
    }
    setPhase('result');
  };

  if (phase === 'setup') {
    return (
      <div className="page narrow">
        <TopBar title="Running Count" onBack={() => navigate('/counting')} />
        <motion.div className="card setup-card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <p className="muted">Cards will flash one after another. Keep the Hi-Lo running count in your head, then enter it at the end.</p>
          <div className="setup-field">
            <label>Cards</label>
            <Segmented id="n" value={n} onChange={setN} options={COUNTS.map((c) => ({ value: c, label: c === 52 ? 'Deck' : String(c) }))} />
          </div>
          <div className="setup-field">
            <label>Speed</label>
            <Segmented id="ms" value={ms} onChange={setMs} options={SPEEDS.map((s) => ({ value: s.value, label: s.label }))} />
            <small className="muted">{(ms / 1000).toFixed(2)}s per flash</small>
          </div>
          <div className="setup-field">
            <label>Cards per flash</label>
            <Segmented
              id="per"
              value={per}
              onChange={setPer}
              options={[
                { value: 1, label: 'One' },
                { value: 2, label: 'Two (pairs)' },
              ]}
            />
          </div>
          {passed[`${n}-${ms}-${per}`] ? (
            <div className="callout good">
              <Check size={16} /> You've passed this setup {passed[`${n}-${ms}-${per}`]}×. Try going faster!
            </div>
          ) : null}
          <motion.button whileTap={{ scale: 0.97 }} className="btn btn-primary btn-block btn-lg" onClick={start}>
            <Play size={18} fill="currentColor" /> Start
          </motion.button>
        </motion.div>
      </div>
    );
  }

  if (phase === 'result') {
    const right = guess === actual;
    let rc = 0;
    return (
      <Summary
        title={right ? 'Spot on!' : 'Not quite'}
        subtitle={right ? `You kept a perfect count over ${n} cards.` : `You said ${fmtSigned(guess)} — the count was ${fmtSigned(actual)}.`}
        xp={xp}
        accuracy={right ? 1 : 0}
        stats={[
          { icon: Layers, label: 'Cards', value: n, tone: 'var(--double)' },
          { icon: Gauge, label: 'Speed', value: `${(ms / 1000).toFixed(2)}s`, tone: 'var(--split)' },
        ]}
        onAgain={start}
        onDone={() => setPhase('setup')}
        doneLabel="Change setup"
      >
        <div className="section-label">The run · count after each card</div>
        <div className="review-strip">
          {cards.map((c) => {
            rc += hiLo(c.rank);
            return (
              <div className="review-item" key={c.id}>
                <PlayingCard card={c} size="xs" />
                <span className={rc > 0 ? 'pos' : rc < 0 ? 'neg' : ''}>{fmtSigned(rc)}</span>
              </div>
            );
          })}
        </div>
      </Summary>
    );
  }

  return (
    <div className="drill">
      <div className="lesson-top">
        <button className="icon-btn" onClick={() => setPhase('setup')} aria-label="Stop">
          <X size={22} />
        </button>
        <ProgressBar value={phase === 'answer' ? 1 : phase === 'deal' ? (idx + per) / cards.length : 0} />
        <span className="pill pill-muted">
          {Math.min(cards.length, idx + per)}/{cards.length}
        </span>
      </div>

      {phase === 'countdown' && (
        <div className="drill-stage">
          <AnimatePresence mode="popLayout">
            <motion.div key={cd} className="countdown" initial={{ scale: 2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.4, opacity: 0 }}>
              {cd}
            </motion.div>
          </AnimatePresence>
        </div>
      )}

      {phase === 'deal' && (
        <div className="drill-stage">
          <AnimatePresence mode="popLayout">
            <motion.div key={idx} className="flash-group" initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.08 } }} transition={{ duration: Math.min(0.18, ms / 3000) }}>
              {cards.slice(idx, idx + per).map((c) => (
                <PlayingCard key={c.id} card={c} size="xl" />
              ))}
            </motion.div>
          </AnimatePresence>
        </div>
      )}

      {phase === 'answer' && (
        <motion.div className="drill-answer" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h2>What's the running count?</h2>
          <Keypad onSubmit={submit} label="Running count" />
        </motion.div>
      )}
    </div>
  );
}
