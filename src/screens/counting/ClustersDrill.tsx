import { AnimatePresence, motion } from 'framer-motion';
import { Flame } from 'lucide-react';
import { useRef, useState } from 'react';
import { PlayingCard } from '../../components/PlayingCard';
import { Summary } from '../../components/Summary';
import { ProgressBar } from '../../components/ui';
import { fmtSigned, hiLo, makeDeck, randInt, shuffle, type Card } from '../../lib/cards';
import { useKeys } from '../../lib/hooks';
import { navigate } from '../../lib/router';
import { buzz, sfx } from '../../lib/sound';
import { awardXp, bumpStats } from '../../lib/store';

const ROUNDS = 15;
interface Round {
  cards: Card[];
  answer: number;
  options: number[];
  id: number;
}
let rid = 0;
function makeRound(n: number): Round {
  const size = Math.min(5, 2 + Math.floor(n / 4) + randInt(0, 1));
  const cards = shuffle(makeDeck()).slice(0, size);
  const answer = cards.reduce((a, c) => a + hiLo(c.rank), 0);
  const opts = new Set([answer]);
  const deltas = shuffle([-2, -1, 1, 2, 3, -3]);
  for (const d of deltas) {
    if (opts.size >= 4) break;
    opts.add(answer + d);
  }
  return { cards, answer, options: [...opts].sort((a, b) => a - b), id: ++rid };
}

export function ClustersDrill() {
  const [run, setRun] = useState(0);
  return <Game key={run} onAgain={() => setRun((r) => r + 1)} />;
}

function Game({ onAgain }: { onAgain: () => void }) {
  const [n, setN] = useState(0);
  const [round, setRound] = useState(() => makeRound(0));
  const [picked, setPicked] = useState<number | null>(null);
  const [phase, setPhase] = useState<'play' | 'summary'>('play');
  const [combo, setCombo] = useState(0);
  const stats = useRef({ correct: 0, cards: 0, best: 0, xp: 0 });

  const pick = (v: number) => {
    if (picked !== null) return;
    const right = v === round.answer;
    const s = stats.current;
    s.cards += round.cards.length;
    if (right) {
      s.correct++;
      sfx.correct();
      setCombo((c) => {
        s.best = Math.max(s.best, c + 1);
        return c + 1;
      });
    } else {
      sfx.wrong();
      buzz(70);
      setCombo(0);
    }
    setPicked(v);
    setTimeout(
      () => {
        if (n + 1 >= ROUNDS) {
          s.xp = s.correct * 2 + (s.correct === ROUNDS ? 15 : 0);
          awardXp(s.xp);
          bumpStats((st) => ({ cardsCounted: st.cardsCounted + s.cards, drills: st.drills + 1, countCorrect: st.countCorrect + s.correct, countAttempts: st.countAttempts + ROUNDS }));
          setPhase('summary');
        } else {
          setN(n + 1);
          setRound(makeRound(n + 1));
          setPicked(null);
        }
      },
      right ? 700 : 1800,
    );
  };

  const keys: Record<string, () => void> = {};
  round.options.forEach((o, i) => (keys[String(i + 1)] = () => pick(o)));
  useKeys(keys, phase === 'play');

  if (phase === 'summary') {
    const s = stats.current;
    return (
      <Summary
        title={s.correct === ROUNDS ? 'Eagle eyes!' : 'Clusters complete'}
        subtitle="Tip: cancel a high and a low card together — they sum to zero."
        xp={s.xp}
        accuracy={s.correct / ROUNDS}
        stats={[{ icon: Flame, label: 'Best streak', value: s.best, tone: 'var(--fire)' }]}
        onAgain={onAgain}
        onDone={() => navigate('/counting')}
      />
    );
  }

  return (
    <div className="drill">
      <div className="lesson-top">
        <button className="icon-btn" onClick={() => navigate('/counting')} aria-label="Quit">
          ✕
        </button>
        <ProgressBar value={(n + (picked !== null ? 1 : 0)) / ROUNDS} />
        <span className={`combo ${combo >= 3 ? 'hot' : ''}`}>
          <Flame size={16} /> {combo}
        </span>
      </div>
      <div className="drill-prompt">
        <h2>What's the net count?</h2>
      </div>
      <div className="drill-stage">
        <AnimatePresence mode="popLayout">
          <motion.div key={round.id} className="cluster" exit={{ opacity: 0, y: -30, transition: { duration: 0.2 } }}>
            {round.cards.map((c, i) => (
              <motion.div
                key={c.id}
                className="cluster-card"
                initial={{ opacity: 0, y: 60, rotate: 0 }}
                animate={{ opacity: 1, y: 0, rotate: (i - (round.cards.length - 1) / 2) * 6 }}
                transition={{ delay: i * 0.05, type: 'spring', stiffness: 320, damping: 24 }}
              >
                <PlayingCard card={c} size="lg" />
                <AnimatePresence>
                  {picked !== null && (
                    <motion.span
                      className={`mini-tag t${hiLo(c.rank) > 0 ? 'pos' : hiLo(c.rank) < 0 ? 'neg' : 'zero'}`}
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: i * 0.06 }}
                    >
                      {fmtSigned(hiLo(c.rank))}
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="choice-grid">
        {round.options.map((o, i) => {
          const state = picked === null ? '' : o === round.answer ? 'correct' : o === picked ? 'wrong' : 'dim';
          return (
            <motion.button key={`${round.id}-${o}`} className={`choice ${state}`} whileTap={{ scale: 0.95 }} onClick={() => pick(o)}>
              {fmtSigned(o)}
              <kbd>{i + 1}</kbd>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
