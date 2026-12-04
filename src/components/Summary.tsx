import { motion } from 'framer-motion';
import { RotateCcw, Target, Trophy, Zap, type LucideIcon } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { celebrate, useCountUp } from '../lib/hooks';
import { sfx } from '../lib/sound';

export interface SummaryStat {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  tone?: string;
}

export function Summary({
  title,
  subtitle,
  xp,
  accuracy,
  stats = [],
  onAgain,
  onDone,
  doneLabel = 'Continue',
  children,
}: {
  title: string;
  subtitle?: string;
  xp: number;
  accuracy?: number;
  stats?: SummaryStat[];
  onAgain: () => void;
  onDone: () => void;
  doneLabel?: string;
  children?: ReactNode;
}) {
  useEffect(() => {
    sfx.complete();
    if (accuracy === undefined || accuracy >= 0.9) celebrate(accuracy === 1);
  }, [accuracy]);
  const xpShown = useCountUp(xp, 1100);
  const accShown = useCountUp(Math.round((accuracy ?? 0) * 100), 1100);
  const great = accuracy === undefined || accuracy >= 0.9;

  const tiles: SummaryStat[] = [
    { icon: Zap, label: 'XP earned', value: `+${xpShown}`, tone: 'var(--accent)' },
    ...(accuracy !== undefined ? [{ icon: Target, label: 'Accuracy', value: `${accShown}%`, tone: accuracy >= 0.8 ? 'var(--good)' : 'var(--bad)' }] : []),
    ...stats,
  ];

  return (
    <div className="summary page narrow">
      <motion.div
        className={`summary-badge ${great ? 'great' : ''}`}
        initial={{ scale: 0, rotate: -25 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 220, damping: 14, delay: 0.1 }}
      >
        <Trophy size={44} strokeWidth={1.8} />
        <span className="badge-glow" />
      </motion.div>
      <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
        {title}
      </motion.h1>
      {subtitle && (
        <motion.p className="muted" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }}>
          {subtitle}
        </motion.p>
      )}
      <div className="summary-stats">
        {tiles.map((t, i) => (
          <motion.div
            key={t.label}
            className="summary-tile"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 + i * 0.08, type: 'spring', stiffness: 260, damping: 22 }}
            style={{ ['--tone' as string]: t.tone ?? 'var(--text-2)' }}
          >
            <span className="summary-tile-label">
              <t.icon size={14} />
              {t.label}
            </span>
            <span className="summary-tile-value">{t.value}</span>
          </motion.div>
        ))}
      </div>
      {children && (
        <motion.div className="summary-extra" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }}>
          {children}
        </motion.div>
      )}
      <motion.div className="summary-actions" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }}>
        <button className="btn btn-ghost btn-lg" onClick={onAgain}>
          <RotateCcw size={18} /> Again
        </button>
        <button className="btn btn-primary btn-lg" onClick={onDone} autoFocus>
          {doneLabel}
        </button>
      </motion.div>
    </div>
  );
}
