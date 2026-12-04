import { AnimatePresence, motion } from 'framer-motion';
import { HelpCircle, Play, Timer, Trophy } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Keypad } from '../../components/Keypad';
import { PlayingCard } from '../../components/PlayingCard';
import { Summary } from '../../components/Summary';
import { Toggle, TopBar } from '../../components/ui';
import { fmtSigned, hiLo, makeDeck, shuffle, type Card } from '../../lib/cards';
import { fmtTime, useKeys } from '../../lib/hooks';
import { navigate } from '../../lib/router';
import { buzz, sfx } from '../../lib/sound';
import { awardXp, bumpStats, useStore } from '../../lib/store';

type Phase = 'ready' | 'play' | 'answer' | 'result';

export function DeckDrill() {
  const best = useStore().stats.bestDeckTime;
  const [phase, setPhase] = useState<Phase>('ready');
  const [removeOne, setRemoveOne] = useState(true);
  const [cards, setCards] = useState<Card[]>([]);
  const [missing, setMissing] = useState<Card | null>(null);
  const [idx, setIdx] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [result, setResult] = useState<{ guess: number; right: boolean; time: number; record: boolean; xp: number } | null>(null);
  const t0 = useRef(0);
  const raf = useRef(0);

  const start = () => {
    const d = shuffle(makeDeck());
    if (removeOne) {
      setMissing(d[51]);
      setCards(d.slice(0, 51));
    } else {
      setMissing(null);
      setCards(d);
    }
    setIdx(0);
    setElapsed(0);
    setResult(null);
    t0.current = performance.now();
    setPhase('play');
  };

  useEffect(() => {
    if (phase !== 'play') return;
    const loop = () => {
      setElapsed(performance.now() - t0.current);
      raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf.current);
  }, [phase]);

  const flip = () => {
    if (phase !== 'play') return;
    sfx.flip();
    if (idx + 1 >= cards.length) {
      cancelAnimationFrame(raf.current);
      setElapsed(performance.now() - t0.current);
      setPhase('answer');
    } else setIdx(idx + 1);
  };
  useKeys({ ' ': flip, ArrowRight: flip, Enter: flip }, phase === 'play');

  const actual = cards.reduce((a, c) => a + hiLo(c.rank), 0);
  const submit = (g: number) => {
    const right = g === actual;
    const record = right && (best === null || elapsed < best);
    const xp = right ? 25 + (elapsed < 30000 ? 25 : elapsed < 45000 ? 15 : elapsed < 60000 ? 8 : 0) : 5;
    awardXp(xp);
    bumpStats((st) => ({
      cardsCounted: st.cardsCounted + cards.length,
      drills: st.drills + 1,
      countCorrect: st.countCorrect + (right ? 1 : 0),
      countAttempts: st.countAttempts + 1,
      bestDeckTime: record ? elapsed : st.bestDeckTime,
    }));
    if (!right) {
      sfx.wrong();
      buzz([60, 40, 60]);
    }
    setResult({ guess: g, right, time: elapsed, record, xp });
    setPhase('result');
  };

  if (phase === 'ready')
    return (
      <div className="page narrow">
        <TopBar title="Deck Countdown" onBack={() => navigate('/counting')} />
        <motion.div className="card setup-card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <div className="deck-hero">
            <div className="deck-stack">
              {[0, 1, 2, 3].map((i) => (
                <PlayingCard key={i} card={null} faceDown size="md" style={{ position: 'absolute', transform: `translate(${i * 3}px, ${-i * 3}px)` }} />
              ))}
            </div>
            <div>
              <h2>Count down a deck</h2>
              <p className="muted">Flip through as fast as you can while keeping the count. Pros do it in under 25 seconds.</p>
            </div>
          </div>
          <Toggle
            checked={removeOne}
            onChange={setRemoveOne}
            icon={HelpCircle}
            label="Hide one card"
            desc="A full deck always ends at 0. With one card hidden, your final count reveals what's missing."
          />
          {best !== null && (
            <div className="callout good">
              <Trophy size={16} /> Personal best: <b>{fmtTime(best)}</b>
            </div>
          )}
          <motion.button whileTap={{ scale: 0.97 }} className="btn btn-primary btn-block btn-lg" onClick={start}>
            <Play size={18} fill="currentColor" /> Start the clock
          </motion.button>
          <p className="muted small center">Tap the card, or press Space / → to flip.</p>
        </motion.div>
      </div>
    );

  if (phase === 'result' && result) {
    const missTag = missing ? hiLo(missing.rank) : 0;
    return (
      <Summary
        title={result.record ? 'New record!' : result.right ? 'Deck cleared!' : 'Count slipped'}
        subtitle={result.right ? `Final count ${fmtSigned(actual)} — correct.` : `You said ${fmtSigned(result.guess)}; the count was ${fmtSigned(actual)}.`}
        xp={result.xp}
        accuracy={result.right ? 1 : 0}
        stats={[{ icon: Timer, label: 'Time', value: fmtTime(result.time), tone: 'var(--double)' }]}
        onAgain={start}
        onDone={() => navigate('/counting')}
      >
        {missing && (
          <div className="missing-card">
            <PlayingCard card={missing} size="md" />
            <p>
              The hidden card was a <b>{missing.rank}</b> ({fmtSigned(missTag)}). A full deck sums to 0, so the cards you saw sum to{' '}
              <b>{fmtSigned(-missTag)}</b>
              {missTag === 0 ? ' — a neutral card was missing.' : missTag > 0 ? ' — a low card was missing.' : ' — a high card was missing.'}
            </p>
          </div>
        )}
      </Summary>
    );
  }

  return (
    <div className="drill">
      <div className="lesson-top">
        <button className="icon-btn" onClick={() => setPhase('ready')} aria-label="Stop">
          ✕
        </button>
        <div className="deck-timer">
          <Timer size={18} /> {fmtTime(elapsed)}
        </div>
        <span className="pill pill-muted">{cards.length - idx - (phase === 'answer' ? 1 : 0)} left</span>
      </div>
      {phase === 'play' ? (
        <button className="drill-stage tap-stage" onClick={flip} aria-label="Next card">
          <AnimatePresence mode="popLayout">
            <motion.div
              key={cards[idx].id}
              initial={{ rotateY: 90, scale: 0.95 }}
              animate={{ rotateY: 0, scale: 1 }}
              exit={{ x: -260, rotate: -25, opacity: 0, transition: { duration: 0.16 } }}
              transition={{ duration: 0.12 }}
            >
              <PlayingCard card={cards[idx]} size="xl" />
            </motion.div>
          </AnimatePresence>
        </button>
      ) : (
        <motion.div className="drill-answer" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h2>Final running count?</h2>
          <Keypad onSubmit={submit} label="Running count" />
        </motion.div>
      )}
    </div>
  );
}
