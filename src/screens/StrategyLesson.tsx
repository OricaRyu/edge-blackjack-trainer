import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Check, ChevronDown, Clock, Flame, Lightbulb, PartyPopper, X } from 'lucide-react';
import { forwardRef, useMemo, useRef, useState } from 'react';
import { PlayingCard } from '../components/PlayingCard';
import { OutcomeBars } from '../components/OutcomeBars';
import { Summary } from '../components/Summary';
import { ProgressBar } from '../components/ui';
import { analyze, type Action, type Outcome } from '../lib/ev';
import { useKeys } from '../lib/hooks';
import { navigate } from '../lib/router';
import { buzz, sfx } from '../lib/sound';
import { pickNext } from '../lib/srs';
import { awardXp, bumpStats, getState, recordAnswer, useStore } from '../lib/store';
import {
  ACTION_NAME,
  availableActions,
  correctAction,
  dealSituation,
  explain,
  getUnit,
  handState,
  RULES_TEXT,
  SIT_BY_ID,
  sitLabel,
  totalLabel,
  type Deal,
  type Explanation,
  type Situation,
  type Unit,
} from '../lib/strategy';

interface Question {
  sit: Situation;
  deal: Deal;
  key: number;
}
interface Answer {
  chosen: Action;
  correct: Action;
  right: boolean;
  xp: number;
  analyses: Partial<Record<Action, Outcome>>;
  expl: Explanation;
}

const PRAISE = ['Nice!', 'Correct!', 'Sharp!', 'Textbook.', 'Exactly right', 'Nailed it'];
const KEYMAP: Record<Action, string> = { H: 'h', S: 's', D: 'd', P: 'p' };

export function StrategyLesson({ unitId }: { unitId: string }) {
  // Unit (and the mistakes pool) is frozen when the lesson starts.
  const unit = useMemo(() => getUnit(unitId, getState().srs), [unitId]);
  const [run, setRun] = useState(0);
  if (!unit) {
    navigate('/strategy');
    return null;
  }
  if (unit.pool.length === 0)
    return (
      <div className="page narrow empty-state">
        <PartyPopper size={56} className="empty-icon" />
        <h1>Nothing to review</h1>
        <p className="muted">You don't have any weak spots right now. Play some lessons and the hands you miss will show up here.</p>
        <button className="btn btn-primary btn-lg" onClick={() => navigate('/strategy')}>
          Back to lessons
        </button>
      </div>
    );
  return <Lesson key={run} unit={unit} onAgain={() => setRun((r) => r + 1)} />;
}

function Lesson({ unit, onAgain }: { unit: Unit; onAgain: () => void }) {
  const settings = useStore().settings;
  const base = settings.lessonLength;
  const ses = useRef({
    answered: 0,
    correct: 0,
    bestCombo: 0,
    xp: 0,
    start: Date.now(),
    missed: new Map<string, Action>(),
    recent: [] as string[],
    retries: [] as { id: string; due: number }[],
    extra: 0,
    key: 0,
  });
  const [total, setTotal] = useState(base);
  const [combo, setCombo] = useState(0);
  const [ans, setAns] = useState<Answer | null>(null);
  const [phase, setPhase] = useState<'play' | 'summary'>('play');
  const [toast, setToast] = useState<string | null>(null);

  const pick = (remaining: number): Situation => {
    const s = ses.current;
    let idx = s.retries.findIndex((r) => r.due <= s.answered);
    if (idx < 0 && s.retries.length && remaining <= s.retries.length) idx = 0;
    if (idx >= 0) {
      const [r] = s.retries.splice(idx, 1);
      return SIT_BY_ID.get(r.id)!;
    }
    const st = getState();
    return SIT_BY_ID.get(pickNext(unit.pool, st.srs, st.clock, s.recent))!;
  };
  const makeQ = (sit: Situation): Question => ({ sit, deal: dealSituation(sit), key: ++ses.current.key });
  const [q, setQ] = useState<Question>(() => makeQ(pick(base)));

  const actions = availableActions(q.sit, unit.actions);

  const answer = (a: Action) => {
    if (ans || phase !== 'play' || !actions.includes(a)) return;
    const s = ses.current;
    const correct = correctAction(q.sit, unit.actions);
    const right = a === correct;
    const analyses = analyze(handState(q.sit), q.sit.up, actions);
    const expl = explain(q.sit, correct, a, analyses);
    recordAnswer(q.sit.id, right);
    s.answered++;
    s.recent = [q.sit.id, ...s.recent].slice(0, 4);
    let xp = 0;
    let nextCombo = 0;
    if (right) {
      s.correct++;
      nextCombo = combo + 1;
      xp = 10 + (nextCombo >= 5 ? 5 : 0);
      s.xp += xp;
      sfx.correct();
      if ([3, 5, 10, 15, 20, 30].includes(nextCombo)) {
        setTimeout(() => sfx.combo(), 180);
        setToast(`${nextCombo} in a row!`);
        setTimeout(() => setToast(null), 1500);
      }
    } else {
      sfx.wrong();
      buzz(90);
      s.missed.set(q.sit.id, correct);
      if (s.extra < 5) {
        s.retries.push({ id: q.sit.id, due: s.answered + 2 });
        s.extra++;
        setTotal((t) => t + 1);
      }
    }
    s.bestCombo = Math.max(s.bestCombo, nextCombo);
    bumpStats((st) => ({ hands: st.hands + 1, handsCorrect: st.handsCorrect + (right ? 1 : 0) }));
    setCombo(nextCombo);
    setAns({ chosen: a, correct, right, xp, analyses, expl });
  };

  const next = () => {
    if (!ans) return;
    const s = ses.current;
    if (s.answered >= total) {
      const perfect = s.correct === s.answered;
      s.xp += 20 + (perfect ? 20 : 0);
      awardXp(s.xp);
      bumpStats((st) => ({ lessons: st.lessons + 1, bestCombo: Math.max(st.bestCombo, s.bestCombo) }));
      setPhase('summary');
      return;
    }
    setAns(null);
    setQ(makeQ(pick(total - s.answered)));
  };

  const keys: Record<string, () => void> = { Enter: next, ' ': next };
  for (const a of actions) keys[KEYMAP[a]] = () => answer(a);
  useKeys(keys, phase === 'play');

  if (phase === 'summary') {
    const s = ses.current;
    const acc = s.answered ? s.correct / s.answered : 0;
    const mins = Math.max(1, Math.round((Date.now() - s.start) / 60000));
    return (
      <Summary
        title={acc === 1 ? 'Flawless!' : acc >= 0.8 ? 'Lesson complete!' : 'Good practice!'}
        subtitle={acc === 1 ? 'Perfect lesson — bonus XP awarded.' : acc >= 0.8 ? 'Your accuracy is climbing.' : 'Missed hands will come back more often until they stick.'}
        xp={s.xp}
        accuracy={acc}
        stats={[
          { icon: Flame, label: 'Best streak', value: s.bestCombo, tone: 'var(--fire)' },
          { icon: Clock, label: 'Time', value: `${mins} min`, tone: 'var(--double)' },
        ]}
        onAgain={onAgain}
        onDone={() => navigate('/strategy')}
      >
        {s.missed.size > 0 && (
          <div className="missed-list">
            <div className="section-label">To review</div>
            {[...s.missed.entries()].map(([id, a]) => (
              <div className="missed-row" key={id}>
                <span>{sitLabel(SIT_BY_ID.get(id)!)}</span>
                <span className={`act-chip act-${a}`}>{ACTION_NAME[a]}</span>
              </div>
            ))}
          </div>
        )}
      </Summary>
    );
  }

  return (
    <div className="lesson">
      <div className="lesson-top">
        <button className="icon-btn" onClick={() => navigate('/strategy')} aria-label="Quit lesson">
          <X size={22} />
        </button>
        <ProgressBar value={ses.current.answered / total} />
        <motion.div className={`combo ${combo >= 3 ? 'hot' : ''}`} key={combo} initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 15 }}>
          <Flame size={18} />
          {combo}
        </motion.div>
      </div>

      <div className="lesson-prompt">
        <span className="unit-tag" style={{ color: unit.tone }}>
          <unit.icon size={14} /> {unit.title}
        </span>
        <h2>What's the play?</h2>
      </div>

      <Table q={q} showTotals={settings.showTotals} />

      <div className={`action-bar n${actions.length}`}>
        {actions.map((a) => {
          const state = ans ? (a === ans.correct ? 'correct' : a === ans.chosen ? 'wrong' : 'dim') : '';
          return (
            <motion.button
              key={a}
              className={`act-btn act-${a} ${state}`}
              whileTap={{ scale: 0.95, y: 2 }}
              onClick={() => answer(a)}
              disabled={!!ans}
            >
              <span>{ACTION_NAME[a]}</span>
              <kbd>{KEYMAP[a].toUpperCase()}</kbd>
            </motion.button>
          );
        })}
      </div>

      <AnimatePresence>
        {toast && (
          <motion.div className="combo-toast" initial={{ opacity: 0, y: 20, scale: 0.8 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -20 }}>
            <Flame size={20} /> {toast}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>{ans && <Feedback key={q.key} ans={ans} sit={q.sit} showEV={settings.showEV} onNext={next} />}</AnimatePresence>
    </div>
  );
}

function Table({ q, showTotals }: { q: Question; showTotals: boolean }) {
  const dealt = useRef(0);
  if (dealt.current !== q.key) {
    dealt.current = q.key;
    [0, 0.14, 0.28, 0.42].forEach((d) => sfx.deal(d));
  }
  return (
    <div className="felt">
      <div className="felt-rail" />
      <div className="seat">
        <div className="seat-label">Dealer</div>
        <div className="hand">
          <AnimatePresence mode="popLayout">
            <DealtCard key={`u${q.key}`} delay={0.14}>
              <PlayingCard card={q.deal.up} size="lg" />
            </DealtCard>
            <DealtCard key={`h${q.key}`} delay={0.42}>
              <PlayingCard card={null} faceDown size="lg" />
            </DealtCard>
          </AnimatePresence>
        </div>
      </div>

      <div className="felt-rules">
        <span>Blackjack pays 3 to 2</span>
        <small>{RULES_TEXT}</small>
      </div>

      <div className="seat">
        <div className="hand">
          <AnimatePresence mode="popLayout">
            {q.deal.player.map((c, i) => (
              <DealtCard key={c.id} delay={i * 0.28}>
                <PlayingCard card={c} size="lg" />
              </DealtCard>
            ))}
          </AnimatePresence>
        </div>
        <div className="seat-foot">
          <span className="seat-label">You</span>
          {showTotals && (
            <motion.span className="total-chip" key={q.key} initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.6 }}>
              {totalLabel(q.sit)}
            </motion.span>
          )}
        </div>
      </div>
    </div>
  );
}

const DealtCard = forwardRef<HTMLDivElement, { children: React.ReactNode; delay: number }>(function DealtCard({ children, delay }, ref) {
  return (
    <motion.div
      ref={ref}
      className="dealt"
      initial={{ opacity: 0, x: 180, y: -260, rotate: 35, scale: 0.85 }}
      animate={{ opacity: 1, x: 0, y: 0, rotate: 0, scale: 1, transition: { delay, type: 'spring', stiffness: 240, damping: 24 } }}
      exit={{ opacity: 0, x: -220, y: 30, rotate: -20, transition: { duration: 0.25, ease: 'easeIn' } }}
    >
      {children}
    </motion.div>
  );
});

function Feedback({ ans, sit, showEV, onNext }: { ans: Answer; sit: Situation; showEV: boolean; onNext: () => void }) {
  const [open, setOpen] = useState(!ans.right);
  const [praise] = useState(() => PRAISE[Math.floor(Math.random() * PRAISE.length)]);
  const { expl, right, correct, chosen, analyses } = ans;
  const engineDisagrees = (analyses[chosen]?.ev ?? -9) > (analyses[correct]?.ev ?? -9);
  return (
    <motion.div
      className={`fsheet ${right ? 'good' : 'bad'}`}
      initial={{ y: '105%' }}
      animate={{ y: 0 }}
      exit={{ y: '105%', transition: { duration: 0.18 } }}
      transition={{ type: 'spring', stiffness: 360, damping: 34 }}
    >
      <div className="fsheet-inner">
        <div className="fsheet-head">
          <motion.span className="fsheet-icon" initial={{ scale: 0, rotate: -45 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.08, type: 'spring', stiffness: 400, damping: 14 }}>
            {right ? <Check size={22} strokeWidth={3} /> : <X size={22} strokeWidth={3} />}
          </motion.span>
          <div className="fsheet-titles">
            <div className="fsheet-title">{right ? praise : `The play is ${ACTION_NAME[correct]}`}</div>
            <div className="fsheet-sub">{sitLabel(sit)}</div>
          </div>
          {right && (
            <motion.span className="xp-pill" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
              +{ans.xp} XP
            </motion.span>
          )}
        </div>

        <p className="fsheet-reason">{expl.reason}</p>

        <AnimatePresence initial={false}>
          {open ? (
            <motion.div className="fsheet-details" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
              <div className="fact-row">
                {expl.facts.map((f) => (
                  <div className="fact" key={f.label}>
                    <span className="fact-value">{f.value}</span>
                    <span className="fact-label">{f.label}</span>
                  </div>
                ))}
              </div>
              {showEV && <OutcomeBars analyses={analyses} correct={correct} chosen={chosen} />}
              {!right && expl.close && (
                <div className="callout warn">
                  <AlertTriangle size={16} />
                  <span>
                    {engineDisagrees
                      ? `Razor-thin call. In this simplified infinite-deck math ${ACTION_NAME[chosen]} edges ahead, but in a real 6-deck shoe the cards already dealt tip it to ${ACTION_NAME[correct]}.`
                      : `Close call — the difference is under 1.2% of your bet. Still, ${ACTION_NAME[correct]} is the long-run winner.`}
                  </span>
                </div>
              )}
              {!right && !expl.close && expl.cost !== undefined && (
                <div className="callout bad">
                  <span>
                    Playing <b>{ACTION_NAME[chosen]}</b> here costs about <b>${expl.cost.toFixed(0)}</b> per 100 hands at $10 a hand.
                  </span>
                </div>
              )}
              <div className="callout tip">
                <Lightbulb size={16} />
                <span>{expl.tip}</span>
              </div>
            </motion.div>
          ) : (
            <motion.button className="link-btn" onClick={() => setOpen(true)} exit={{ opacity: 0 }}>
              Show the math <ChevronDown size={16} />
            </motion.button>
          )}
        </AnimatePresence>

        <div className="fsheet-actions">
          <motion.button whileTap={{ scale: 0.97 }} className={`btn btn-block btn-lg ${right ? 'btn-good' : 'btn-bad'}`} onClick={onNext}>
            {right ? 'Continue' : 'Got it'}
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
}
