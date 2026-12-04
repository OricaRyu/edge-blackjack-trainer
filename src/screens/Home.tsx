import { motion } from 'framer-motion';
import { ArrowRight, Flame, Hand, LayoutGrid, Layers, RotateCcw, Settings as SettingsIcon, Target, Timer, Zap, type LucideIcon } from 'lucide-react';
import { PlayingCard } from '../components/PlayingCard';
import { Logo, Pill, ProgressRing, StatTile } from '../components/ui';
import { makeCard } from '../lib/cards';
import { fmtTime } from '../lib/hooks';
import { navigate } from '../lib/router';
import { mastery } from '../lib/srs';
import { dayKey, displayStreak, levelInfo, useStore } from '../lib/store';
import { ALL_IDS, mistakesPool, UNITS } from '../lib/strategy';

const STRAT_CARDS = [makeCard('A', 's'), makeCard('7', 'h')];
const COUNT_CARDS = [makeCard('5', 'd'), makeCard('K', 'c'), makeCard('9', 'h')];

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? 'Late night session' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

function week(daily: Record<string, number>) {
  const out: { label: string; xp: number; today: boolean }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    out.push({ label: d.toLocaleDateString(undefined, { weekday: 'narrow' }), xp: daily[dayKey(d)] ?? 0, today: i === 0 });
  }
  return out;
}

export function Home() {
  const s = useStore();
  const streak = displayStreak(s.profile);
  const lvl = levelInfo(s.profile.xp);
  const today = s.profile.daily[dayKey()] ?? 0;
  const goal = s.settings.dailyGoal;
  const stratM = mastery(ALL_IDS, s.srs);
  const next = UNITS.find((u) => mastery(u.pool, s.srs) < 0.8) ?? UNITS[UNITS.length - 1];
  const mistakes = mistakesPool(s.srs).length;
  const acc = s.stats.hands ? Math.round((s.stats.handsCorrect / s.stats.hands) * 100) : null;
  const days = week(s.profile.daily);
  const maxDay = Math.max(goal, ...days.map((d) => d.xp));
  const goalHit = today >= goal;

  return (
    <div className="page home">
      <header className="home-head">
        <div className="brand">
          <Logo size={34} />
          <span>Edge</span>
        </div>
        <div className="head-pills">
          <Pill icon={Flame} tone={streak ? 'fire' : 'muted'} title="Day streak">
            {streak}
          </Pill>
          <Pill icon={Zap} tone="gold" title="Total XP">
            {s.profile.xp.toLocaleString()}
          </Pill>
          <button className="icon-btn" onClick={() => navigate('/settings')} aria-label="Settings">
            <SettingsIcon size={20} />
          </button>
        </div>
      </header>

      <motion.section className="card hero" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
        <div className="hero-main">
          <p className="eyebrow">{greeting()}</p>
          <h1>{goalHit ? 'Daily goal smashed.' : streak ? `Keep your ${streak}-day streak alive.` : 'Ready to find your edge?'}</h1>
          <div className="level">
            <span className="level-badge">Lv {lvl.level}</span>
            <div className="level-bar">
              <motion.span initial={{ width: 0 }} animate={{ width: `${lvl.progress * 100}%` }} transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }} />
            </div>
            <span className="level-next">{lvl.toNext} XP to Lv {lvl.level + 1}</span>
          </div>
        </div>
        <div className="hero-side">
          <ProgressRing value={today / goal} size={104} stroke={9} color={goalHit ? 'var(--good)' : 'var(--accent)'}>
            <div className="goal-center">
              <b>{today}</b>
              <span>/ {goal} XP</span>
            </div>
          </ProgressRing>
          <div className="week">
            {days.map((d, i) => (
              <div key={i} className={`week-day ${d.today ? 'today' : ''}`}>
                <div className="week-bar">
                  <motion.span
                    className={d.xp >= goal ? 'hit' : ''}
                    initial={{ height: 0 }}
                    animate={{ height: `${(d.xp / maxDay) * 100}%` }}
                    transition={{ delay: 0.2 + i * 0.05, type: 'spring', stiffness: 200, damping: 22 }}
                  />
                </div>
                <span>{d.label}</span>
              </div>
            ))}
          </div>
        </div>
      </motion.section>

      <section className="modes">
        <ModeCard
          to="/strategy"
          variant="strategy"
          title="Basic Strategy"
          desc="Hit, stand, double or split — drill every decision until it's automatic."
          progress={stratM}
          meta={`Next up: ${next.title}`}
          cards={STRAT_CARDS}
          delay={0.12}
        />
        <ModeCard
          to="/counting"
          variant="counting"
          title="Card Counting"
          desc="Learn Hi-Lo, keep a running count at casino speed, convert to true count."
          meta={`${s.stats.drills} drill${s.stats.drills === 1 ? '' : 's'} completed`}
          cards={COUNT_CARDS}
          delay={0.18}
        />
      </section>

      <section className="quick">
        <QuickAction icon={RotateCcw} tone="var(--bad)" label="Review mistakes" sub={mistakes ? `${mistakes} to review` : 'All clear'} to="/strategy/lesson/mistakes" disabled={!mistakes} />
        <QuickAction icon={LayoutGrid} tone="var(--double)" label="Strategy chart" sub="Mastery map" to="/strategy/chart" />
        <QuickAction icon={Timer} tone="var(--hit)" label="Deck countdown" sub={s.stats.bestDeckTime ? `Best ${fmtTime(s.stats.bestDeckTime)}` : 'Set a record'} to="/counting/deck" />
      </section>

      <section className="stats-strip">
        <StatTile icon={Hand} label="Hands played" value={s.stats.hands.toLocaleString()} tone="var(--stand)" />
        <StatTile icon={Target} label="Accuracy" value={acc === null ? '—' : `${acc}%`} tone="var(--double)" />
        <StatTile icon={Flame} label="Best combo" value={s.stats.bestCombo} tone="var(--fire)" />
        <StatTile icon={Layers} label="Cards counted" value={s.stats.cardsCounted.toLocaleString()} tone="var(--split)" />
      </section>
    </div>
  );
}

function ModeCard({
  to,
  variant,
  title,
  desc,
  progress,
  meta,
  cards,
  delay,
}: {
  to: string;
  variant: string;
  title: string;
  desc: string;
  progress?: number;
  meta: string;
  cards: ReturnType<typeof makeCard>[];
  delay: number;
}) {
  return (
    <motion.button
      className={`mode-card mode-${variant}`}
      onClick={() => navigate(to)}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, type: 'spring', stiffness: 220, damping: 24 }}
      whileHover="hover"
      whileTap={{ scale: 0.985 }}
    >
      <div className="mode-fan" aria-hidden>
        {cards.map((c, i) => {
          const mid = (cards.length - 1) / 2;
          return (
            <motion.div
              key={c.id}
              className="mode-fan-card"
              style={{ rotate: (i - mid) * 14, x: (i - mid) * 30, y: Math.abs(i - mid) * 8 }}
              variants={{ hover: { rotate: (i - mid) * 20, x: (i - mid) * 40, y: Math.abs(i - mid) * 10 - 6 } }}
              transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            >
              <PlayingCard card={c} size="md" />
            </motion.div>
          );
        })}
      </div>
      <div className="mode-body">
        <h2>{title}</h2>
        <p>{desc}</p>
        {progress !== undefined && (
          <div className="mode-progress">
            <div className="mode-bar">
              <motion.span initial={{ width: 0 }} animate={{ width: `${Math.max(2, progress * 100)}%` }} transition={{ delay: delay + 0.2, duration: 0.9 }} />
            </div>
            <span>{Math.round(progress * 100)}%</span>
          </div>
        )}
        <div className="mode-foot">
          <span>{meta}</span>
          <span className="mode-go">
            <ArrowRight size={18} />
          </span>
        </div>
      </div>
    </motion.button>
  );
}

function QuickAction({ icon: Icon, label, sub, to, tone, disabled }: { icon: LucideIcon; label: string; sub: string; to: string; tone: string; disabled?: boolean }) {
  return (
    <motion.button className="card quick-card" onClick={() => navigate(to)} disabled={disabled} whileTap={{ scale: 0.97 }}>
      <span className="quick-icon" style={{ color: tone }}>
        <Icon size={20} />
      </span>
      <span className="quick-text">
        <b>{label}</b>
        <small>{sub}</small>
      </span>
    </motion.button>
  );
}
