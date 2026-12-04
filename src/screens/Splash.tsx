import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { PlayingCard } from '../components/PlayingCard';
import { makeCard } from '../lib/cards';

const FAN = [
  { card: makeCard('10', 'd'), rotate: -24, x: -78, y: 22 },
  { card: makeCard('K', 'c'), rotate: -8, x: -26, y: 4 },
  { card: makeCard('A', 's'), rotate: 8, x: 26, y: 4 },
  { card: makeCard('J', 'h'), rotate: 24, x: 78, y: 22 },
];

export function Splash({ onDone }: { onDone: () => void }) {
  const [revealed, setRevealed] = useState(false);
  useEffect(() => {
    const r = setTimeout(() => setRevealed(true), 650);
    const t = setTimeout(onDone, 2600);
    return () => {
      clearTimeout(r);
      clearTimeout(t);
    };
  }, [onDone]);

  return (
    <motion.div className="splash" onClick={onDone} exit={{ opacity: 0, scale: 1.04, filter: 'blur(6px)' }} transition={{ duration: 0.45 }}>
      <div className="splash-glow" />
      <div className="splash-fan">
        {FAN.map((f, i) => (
          <motion.div
            key={f.card.id}
            className="splash-card"
            initial={{ y: 260, x: 0, rotate: 0, opacity: 0 }}
            animate={{ y: f.y, x: f.x, rotate: f.rotate, opacity: 1 }}
            transition={{ delay: 0.1 + i * 0.08, type: 'spring', stiffness: 170, damping: 17 }}
            style={{ zIndex: i === 2 ? 5 : i }}
          >
            <PlayingCard card={f.card} faceDown={!revealed} size="lg" />
          </motion.div>
        ))}
      </div>
      <motion.h1 className="splash-title" initial={{ opacity: 0, y: 16, letterSpacing: '0.4em' }} animate={{ opacity: 1, y: 0, letterSpacing: '0.02em' }} transition={{ delay: 0.75, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>
        Edge
      </motion.h1>
      <motion.p className="splash-sub" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1 }}>
        Basic strategy &amp; card counting trainer
      </motion.p>
      <motion.div className="splash-loader" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2 }}>
        <motion.span initial={{ width: '0%' }} animate={{ width: '100%' }} transition={{ delay: 1.2, duration: 1.3, ease: 'easeInOut' }} />
      </motion.div>
    </motion.div>
  );
}
