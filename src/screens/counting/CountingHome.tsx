import { motion } from 'framer-motion';
import { Brain, Calculator, ChevronRight, Gauge, Layers, Timer, type LucideIcon } from 'lucide-react';
import { PlayingCard } from '../../components/PlayingCard';
import { TopBar } from '../../components/ui';
import { makeCard, type Rank } from '../../lib/cards';
import { fmtTime } from '../../lib/hooks';
import { navigate } from '../../lib/router';
import { useStore } from '../../lib/store';

interface Drill {
  id: string;
  title: string;
  desc: string;
  icon: LucideIcon;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  tone: string;
}
const DRILLS: Drill[] = [
  { id: 'values', title: 'Card Values', desc: 'Tag each card +1, 0 or −1 as fast as you can.', icon: Brain, level: 'Beginner', tone: 'var(--good)' },
  { id: 'clusters', title: 'Card Clusters', desc: 'Count several cards at a glance. Cancel the pairs.', icon: Layers, level: 'Intermediate', tone: 'var(--double)' },
  { id: 'running', title: 'Running Count', desc: 'Cards fly by — keep the count in your head.', icon: Gauge, level: 'Intermediate', tone: 'var(--split)' },
  { id: 'true', title: 'True Count', desc: 'Read the discard tray and convert to true count.', icon: Calculator, level: 'Advanced', tone: 'var(--accent)' },
  { id: 'deck', title: 'Deck Countdown', desc: 'Count down a full deck against the clock.', icon: Timer, level: 'Advanced', tone: 'var(--hit)' },
];

const GROUPS: { tag: string; label: string; ranks: Rank[]; tone: string }[] = [
  { tag: '+1', label: 'Low cards', ranks: ['2', '4', '6'], tone: 'var(--good)' },
  { tag: '0', label: 'Neutral', ranks: ['7', '8', '9'], tone: 'var(--text-2)' },
  { tag: '−1', label: 'High cards', ranks: ['10', 'K', 'A'], tone: 'var(--bad)' },
];
const DEMO = GROUPS.map((g) => g.ranks.map((r, i) => makeCard(r, (['s', 'h', 'd'] as const)[i])));

export function CountingHome() {
  const s = useStore();
  const acc = s.stats.countAttempts ? Math.round((s.stats.countCorrect / s.stats.countAttempts) * 100) : null;
  return (
    <div className="page narrow">
      <TopBar title="Card Counting" onBack={() => navigate('/')} />

      <motion.section className="card hilo" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="hilo-head">
          <h2>The Hi-Lo system</h2>
          <p className="muted">
            Add each card's tag to a running total. A high count means the shoe is rich in 10s and Aces — good for you, bad for the dealer.
          </p>
        </div>
        <div className="hilo-groups">
          {GROUPS.map((g, gi) => (
            <div className="hilo-group" key={g.tag}>
              <div className="hilo-fan">
                {DEMO[gi].map((c, i) => (
                  <motion.div
                    key={c.id}
                    className="hilo-fan-card"
                    initial={{ opacity: 0, y: 20, rotate: 0 }}
                    animate={{ opacity: 1, y: 0, rotate: (i - 1) * 10 }}
                    transition={{ delay: 0.15 + gi * 0.1 + i * 0.05, type: 'spring', stiffness: 260, damping: 20 }}
                  >
                    <PlayingCard card={c} size="sm" />
                  </motion.div>
                ))}
              </div>
              <span className="hilo-tag" style={{ color: g.tone }}>
                {g.tag}
              </span>
              <span className="hilo-label">{g.label}</span>
              <span className="hilo-range">{['2–6', '7–9', '10–A'][gi]}</span>
            </div>
          ))}
        </div>
        <div className="hilo-stats">
          <span>
            <b>{s.stats.cardsCounted.toLocaleString()}</b> cards counted
          </span>
          <span>
            <b>{acc === null ? '—' : `${acc}%`}</b> accuracy
          </span>
          <span>
            <b>{s.stats.bestDeckTime ? fmtTime(s.stats.bestDeckTime) : '—'}</b> best deck
          </span>
        </div>
      </motion.section>

      <div className="section-label">Drills</div>
      <div className="drill-list">
        {DRILLS.map((d, i) => (
          <motion.button
            key={d.id}
            className="card drill-card"
            onClick={() => navigate(`/counting/${d.id}`)}
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 + i * 0.06 }}
            whileTap={{ scale: 0.98 }}
            style={{ ['--tone' as string]: d.tone }}
          >
            <span className="drill-icon">
              <d.icon size={22} />
            </span>
            <span className="drill-text">
              <span className="drill-title">
                {d.title} <span className={`level-tag ${d.level.toLowerCase()}`}>{d.level}</span>
              </span>
              <span className="drill-desc">{d.desc}</span>
            </span>
            <ChevronRight size={20} className="muted" />
          </motion.button>
        ))}
      </div>
    </div>
  );
}
