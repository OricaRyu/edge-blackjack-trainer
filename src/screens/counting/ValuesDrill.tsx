import { AnimatePresence, motion } from 'framer-motion';
import { Eye, EyeOff, Flame, Gauge } from 'lucide-react';
import { useRef, useState } from 'react';
import { PlayingCard } from '../../components/PlayingCard';
import { Summary } from '../../components/Summary';
import { ProgressBar } from '../../components/ui';
import { fmtSigned, hiLo, makeDeck, shuffle } from '../../lib/cards';
import { useKeys } from '../../lib/hooks';
import { navigate } from '../../lib/router';
import { buzz, sfx } from '../../lib/sound';
import { awardXp, bumpStats, updateSettings, useStore } from '../../lib/store';

const N = 24;
const BUTTONS = [
  { v: 1, label: '+1', hint: '2–6', key: '←' },
  { v: 0, label: '0', hint: '7–9', key: '↓' },
  { v: -1, label: '−1', hint: '10–A', key: '→' },
];

export function ValuesDrill() {
  const [run, setRun] = useState(0);
  return <Game key={run} onAgain={() => setRun((r) => r + 1)} />;
}

function Game({ onAgain }: { onAgain: () => void }) {
  const hints = useStore().settings.countHints;
  const [cards] = useState(() => shuffle(makeDeck()).slice(0, N));
  const [i, setI] = useState(0);
  const [fb, setFb] = useState<null | { right: boolean }>(null);
  const [phase, setPhase] = useState<'play' | 'summary'>('play');
  const [combo, setCombo] = useState(0);
  const res = useRef<{ right: boolean; ms: number }[]>([]);
  const best = useRef(0);
  const t0 = useRef(performance.now());
  const xp = useRef(0);
  const card = cards[i];

  const answer = (v: number) => {
    if (fb || phase !== 'play') return;
    const right = hiLo(card.rank) === v;
    res.current.push({ right, ms: performance.now() - t0.current });
    if (right) {
      sfx.correct();
      setCombo((c) => {
        best.current = Math.max(best.current, c + 1);
        return c + 1;
      });
    } else {
      sfx.wrong();
      buzz(70);
      setCombo(0);
    }
    setFb({ right });
    const at = i;
    setTimeout(
      () => {
        if (at + 1 >= N) finish();
        else {
          setI(at + 1);
          setFb(null);
          t0.current = performance.now();
        }
      },
      right ? 280 : 1000,
    );
  };

  const finish = () => {
    const r = res.current;
    const correct = r.filter((x) => x.right).length;
    const avg = r.reduce((a, b) => a + b.ms, 0) / r.length;
    const speedBonus = avg < 900 ? 10 : avg < 1400 ? 5 : 0;
    xp.current = correct + (correct === N ? 10 : 0) + speedBonus;
    awardXp(xp.current);
    bumpStats((st) => ({ cardsCounted: st.cardsCounted + N, drills: st.drills + 1, countCorrect: st.countCorrect + correct, countAttempts: st.countAttempts + N }));
    setPhase('summary');
  };

  useKeys({ ArrowLeft: () => answer(1), ArrowDown: () => answer(0), ArrowRight: () => answer(-1), a: () => answer(1), s: () => answer(0), d: () => answer(-1) }, phase === 'play');

  if (phase === 'summary') {
    const r = res.current;
    const correct = r.filter((x) => x.right).length;
    const avg = r.reduce((a, b) => a + b.ms, 0) / r.length;
    return (
      <Summary
        title={correct === N ? 'Perfect recall!' : 'Drill complete'}
        subtitle={avg < 900 ? 'Lightning fast — you’re ready for running counts.' : 'Aim for under 1 second per card.'}
        xp={xp.current}
        accuracy={correct / N}
        stats={[
          { icon: Gauge, label: 'Avg. speed', value: `${(avg / 1000).toFixed(2)}s`, tone: 'var(--double)' },
          { icon: Flame, label: 'Best streak', value: best.current, tone: 'var(--fire)' },
        ]}
        onAgain={onAgain}
        onDone={() => navigate('/counting')}
      />
    );
  }

  const v = hiLo(card.rank);
  return (
    <div className="drill">
      <div className="lesson-top">
        <button className="icon-btn" onClick={() => navigate('/counting')} aria-label="Quit">
          ✕
        </button>
        <ProgressBar value={(i + (fb ? 1 : 0)) / N} />
        <button className="icon-btn" onClick={() => updateSettings({ countHints: !hints })} aria-label="Toggle hints" title="Toggle hints">
          {hints ? <Eye size={20} /> : <EyeOff size={20} />}
        </button>
      </div>
      <div className="drill-prompt">
        <h2>Tag the card</h2>
        <span className={`combo ${combo >= 3 ? 'hot' : ''}`}>
          <Flame size={16} /> {combo}
        </span>
      </div>
      <div className="drill-stage">
        <AnimatePresence mode="popLayout">
          <motion.div
            key={card.id}
            className="stage-card"
            initial={{ x: 160, opacity: 0, rotate: 14 }}
            animate={{ x: 0, opacity: 1, rotate: 0 }}
            exit={{ x: -160, opacity: 0, rotate: -14, transition: { duration: 0.18 } }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
          >
            <motion.div animate={fb && !fb.right ? { x: [0, -12, 12, -8, 8, 0] } : { x: 0 }} transition={{ duration: 0.4 }}>
              <PlayingCard card={card} size="xl" className={fb ? (fb.right ? 'glow-good' : 'glow-bad') : ''} />
            </motion.div>
            <AnimatePresence>
              {fb && (
                <motion.div className={`value-pop ${fb.right ? 'good' : 'bad'}`} initial={{ scale: 0, y: 10 }} animate={{ scale: 1, y: 0 }} exit={{ opacity: 0 }}>
                  {fmtSigned(v)}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="value-buttons">
        {BUTTONS.map((b) => (
          <motion.button key={b.v} whileTap={{ scale: 0.94, y: 2 }} className={`vbtn v${b.v < 0 ? 'neg' : b.v}`} onClick={() => answer(b.v)}>
            <span className="vbtn-num">{b.label}</span>
            {hints && <span className="vbtn-hint">{b.hint}</span>}
            <kbd>{b.key}</kbd>
          </motion.button>
        ))}
      </div>
    </div>
  );
}
