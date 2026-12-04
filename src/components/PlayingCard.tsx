import { motion } from 'framer-motion';
import type { CSSProperties } from 'react';
import type { Card, Suit } from '../lib/cards';

const PATHS = {
  s: 'M12 1.8C9.6 5.6 3.2 9.2 3.2 14.1c0 2.7 2.1 4.6 4.6 4.6 1.5 0 2.8-.6 3.5-1.6-.3 1.9-1.1 3.4-2.6 4.9h6.6c-1.5-1.5-2.3-3-2.6-4.9.7 1 2 1.6 3.5 1.6 2.5 0 4.6-1.9 4.6-4.6 0-4.9-6.4-8.5-8.8-12.3z',
  h: 'M12 21.2s-8.8-5.6-8.8-11.6C3.2 6.4 5.5 4 8.4 4c1.6 0 2.9.8 3.6 2 .7-1.2 2-2 3.6-2 2.9 0 5.2 2.4 5.2 5.6 0 6-8.8 11.6-8.8 11.6z',
  d: 'M12 1.8 20.2 12 12 22.2 3.8 12z',
};

export function SuitIcon({ suit, className, style }: { suit: Suit; className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 24 24" className={className} style={style} fill="currentColor" aria-hidden>
      {suit === 'c' ? (
        <>
          <circle cx="12" cy="7.2" r="4.5" />
          <circle cx="6.8" cy="13.8" r="4.5" />
          <circle cx="17.2" cy="13.8" r="4.5" />
          <circle cx="12" cy="12.4" r="2.6" />
          <path d="M10.7 13h2.6l1.5 9H9.2z" />
        </>
      ) : (
        <path d={PATHS[suit]} />
      )}
    </svg>
  );
}

// Pip positions (x%, y%) inside the pip area for number cards.
const PIPS: Record<string, [number, number][]> = {
  '2': [[50, 0], [50, 100]],
  '3': [[50, 0], [50, 50], [50, 100]],
  '4': [[0, 0], [100, 0], [0, 100], [100, 100]],
  '5': [[0, 0], [100, 0], [50, 50], [0, 100], [100, 100]],
  '6': [[0, 0], [100, 0], [0, 50], [100, 50], [0, 100], [100, 100]],
  '7': [[0, 0], [100, 0], [50, 25], [0, 50], [100, 50], [0, 100], [100, 100]],
  '8': [[0, 0], [100, 0], [50, 25], [0, 50], [100, 50], [50, 75], [0, 100], [100, 100]],
  '9': [[0, 0], [100, 0], [0, 33.3], [100, 33.3], [50, 50], [0, 66.6], [100, 66.6], [0, 100], [100, 100]],
  '10': [[0, 0], [100, 0], [50, 16.6], [0, 33.3], [100, 33.3], [0, 66.6], [100, 66.6], [50, 83.3], [0, 100], [100, 100]],
};

export type CardSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

interface Props {
  card: Card | null;
  faceDown?: boolean;
  size?: CardSize;
  className?: string;
  style?: CSSProperties;
}

export function PlayingCard({ card, faceDown = false, size = 'md', className = '', style }: Props) {
  const red = card && (card.suit === 'h' || card.suit === 'd');
  const simple = size === 'xs' || size === 'sm';
  return (
    <div className={`pcard pcard-${size} ${className}`} style={style}>
      <motion.div
        className="pcard-inner"
        initial={false}
        animate={{ rotateY: faceDown ? 180 : 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 24 }}
      >
        <div className={`pcard-face ${red ? 'red' : 'black'}`}>
          {card && (
            <>
              <div className="pcard-corner tl">
                <span className="pcard-rank">{card.rank}</span>
                <SuitIcon suit={card.suit} className="pcard-csuit" />
              </div>
              {!simple && (
                <div className="pcard-corner br">
                  <span className="pcard-rank">{card.rank}</span>
                  <SuitIcon suit={card.suit} className="pcard-csuit" />
                </div>
              )}
              {simple ? (
                <SuitIcon suit={card.suit} className="pcard-center-suit" />
              ) : card.rank === 'A' ? (
                <SuitIcon suit={card.suit} className="pcard-ace" />
              ) : PIPS[card.rank] ? (
                <div className="pcard-pips">
                  {PIPS[card.rank].map(([x, y], i) => (
                    <SuitIcon
                      key={i}
                      suit={card.suit}
                      className="pcard-pip"
                      style={{ left: `${x}%`, top: `${y}%`, transform: `translate(-50%, -50%)${y > 50 ? ' rotate(180deg)' : ''}` }}
                    />
                  ))}
                </div>
              ) : (
                <div className="pcard-court">
                  <SuitIcon suit={card.suit} className="court-suit tl" />
                  <span className="court-letter">{card.rank}</span>
                  <SuitIcon suit={card.suit} className="court-suit br" />
                </div>
              )}
            </>
          )}
        </div>
        <div className="pcard-back">
          <div className="pcard-back-inner">
            <SuitIcon suit="s" className="pcard-back-logo" />
          </div>
        </div>
      </motion.div>
    </div>
  );
}
