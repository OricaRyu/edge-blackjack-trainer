import { AnimatePresence, motion } from 'framer-motion';
import { Crown, LayoutGrid, Play, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { ProgressRing, TopBar } from '../components/ui';
import { navigate } from '../lib/router';
import { sfx } from '../lib/sound';
import { mastery, masteredCount } from '../lib/srs';
import { useStore } from '../lib/store';
import { ALL_IDS, mistakesPool, RULES_TEXT, UNITS } from '../lib/strategy';

const OFFSETS = [0, 64, 0, -64, 0];

export function StrategyHome() {
  const s = useStore();
  const [open, setOpen] = useState<string | null>(null);
  const overall = mastery(ALL_IDS, s.srs);
  const mastered = masteredCount(ALL_IDS, s.srs);
  const recommended = (UNITS.find((u) => mastery(u.pool, s.srs) < 0.8) ?? UNITS[UNITS.length - 1]).id;
  const mistakes = mistakesPool(s.srs).length;

  return (
    <div className="page narrow">
      <TopBar
        title="Basic Strategy"
        onBack={() => navigate('/')}
        right={
          <button className="icon-btn" onClick={() => navigate('/strategy/chart')} aria-label="Strategy chart">
            <LayoutGrid size={20} />
          </button>
        }
      />

      <motion.section className="card strat-hero" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <ProgressRing value={overall} size={84} stroke={8}>
          <span className="ring-pct">{Math.round(overall * 100)}%</span>
        </ProgressRing>
        <div>
          <h2>Chart mastery</h2>
          <p className="muted">
            {mastered} of {ALL_IDS.length} hands mastered
          </p>
          <p className="rules-line">{RULES_TEXT}</p>
        </div>
      </motion.section>

      <div className="path">
        {UNITS.map((u, i) => {
          const m = mastery(u.pool, s.srs);
          const isOpen = open === u.id;
          const rec = recommended === u.id;
          const done = m >= 0.8;
          return (
            <motion.div
              key={u.id}
              className="path-step"
              style={{ ['--ox' as string]: `${OFFSETS[i % OFFSETS.length]}px` }}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 + i * 0.07, type: 'spring', stiffness: 260, damping: 20 }}
            >
              <div className="path-node-wrap">
                {rec && !isOpen && (
                  <motion.div className="path-bubble" animate={{ y: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 1.6, ease: 'easeInOut' }}>
                    {m > 0 ? 'Continue' : 'Start'}
                  </motion.div>
                )}
                <motion.button
                  className={`path-node ${done ? 'done' : ''} ${rec ? 'rec' : ''}`}
                  style={{ ['--tone' as string]: u.tone }}
                  whileTap={{ scale: 0.92, y: 4 }}
                  onClick={() => {
                    sfx.tap();
                    setOpen(isOpen ? null : u.id);
                  }}
                  aria-expanded={isOpen}
                >
                  <ProgressRing value={m} size={92} stroke={7} color={u.tone}>
                    <span className="path-node-face">{done ? <Crown size={30} /> : <u.icon size={30} />}</span>
                  </ProgressRing>
                </motion.button>
              </div>
              <div className="path-label">
                <b>{u.title}</b>
                <span>{u.subtitle}</span>
              </div>
              <AnimatePresence>
                {isOpen && (
                  <motion.div
                    className="path-pop card"
                    style={{ ['--tone' as string]: u.tone }}
                    initial={{ opacity: 0, y: -8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.96 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  >
                    <p>{u.blurb}</p>
                    <div className="path-pop-meta">
                      <span>{u.pool.length} hands</span>
                      <span>·</span>
                      <span>{Math.round(m * 100)}% mastered</span>
                    </div>
                    <button className="btn btn-primary btn-block" onClick={() => navigate(`/strategy/lesson/${u.id}`)}>
                      <Play size={18} fill="currentColor" /> {m > 0 ? 'Practice' : 'Start lesson'}
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>

      <div className="row-actions">
        <button className="card quick-card" disabled={!mistakes} onClick={() => navigate('/strategy/lesson/mistakes')}>
          <span className="quick-icon" style={{ color: 'var(--bad)' }}>
            <RotateCcw size={20} />
          </span>
          <span className="quick-text">
            <b>Review mistakes</b>
            <small>{mistakes ? `${mistakes} weak spot${mistakes === 1 ? '' : 's'}` : 'None yet'}</small>
          </span>
        </button>
        <button className="card quick-card" onClick={() => navigate('/strategy/chart')}>
          <span className="quick-icon" style={{ color: 'var(--double)' }}>
            <LayoutGrid size={20} />
          </span>
          <span className="quick-text">
            <b>Strategy chart</b>
            <small>Reference & mastery map</small>
          </span>
        </button>
      </div>
    </div>
  );
}
