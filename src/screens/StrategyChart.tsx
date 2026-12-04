import { motion } from 'framer-motion';
import { Lightbulb } from 'lucide-react';
import { useState } from 'react';
import { OutcomeBars } from '../components/OutcomeBars';
import { Segmented, Sheet, TopBar } from '../components/ui';
import { analyze } from '../lib/ev';
import { navigate } from '../lib/router';
import { useStore } from '../lib/store';
import {
  ACTION_NAME,
  availableActions,
  chartCode,
  codeLabel,
  correctAction,
  explain,
  handState,
  rowLabel,
  SIT_BY_ID,
  sitLabel,
  UPCARDS,
  upLabel,
  type Category,
  type Situation,
} from '../lib/strategy';

const ROWS: Record<Category, number[]> = {
  hard: [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19],
  soft: [2, 3, 4, 5, 6, 7, 8, 9],
  pair: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
};
const ALL: ('H' | 'S' | 'D' | 'P')[] = ['H', 'S', 'D', 'P'];
const BOX_COLORS = ['var(--bad)', '#fb923c', '#facc15', '#a3e635', 'var(--good)', 'var(--good)'];

export function StrategyChart() {
  const s = useStore();
  const [tab, setTab] = useState<Category>('hard');
  const [mode, setMode] = useState<'chart' | 'mastery'>('chart');
  const [sel, setSel] = useState<Situation | null>(null);

  return (
    <div className="page">
      <TopBar title="Strategy Chart" onBack={() => navigate('/strategy')} />
      <div className="chart-controls">
        <Segmented
          id="cat"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'hard', label: 'Hard' },
            { value: 'soft', label: 'Soft' },
            { value: 'pair', label: 'Pairs' },
          ]}
        />
        <Segmented
          id="mode"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'chart', label: 'Chart' },
            { value: 'mastery', label: 'My mastery' },
          ]}
        />
      </div>

      <motion.div className="chart-wrap card" key={tab + mode} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
        <div className="chart-grid" style={{ gridTemplateColumns: `minmax(44px, auto) repeat(10, minmax(0, 1fr))` }}>
          <div className="chart-corner">
            <span>You</span>
            <span>Dealer</span>
          </div>
          {UPCARDS.map((u) => (
            <div key={u} className="chart-head">
              {upLabel(u)}
            </div>
          ))}
          {ROWS[tab].map((k, ri) => (
            <Row key={k} cat={tab} k={k} ri={ri} mode={mode} srs={s.srs} onPick={setSel} />
          ))}
        </div>
      </motion.div>

      {mode === 'chart' ? (
        <div className="chart-legend">
          <span>
            <i className="cell-H" /> Hit
          </span>
          <span>
            <i className="cell-S" /> Stand
          </span>
          <span>
            <i className="cell-D" /> Double (else hit)
          </span>
          <span>
            <i className="cell-X" /> Ds: Double (else stand)
          </span>
          <span>
            <i className="cell-P" /> Split
          </span>
        </div>
      ) : (
        <div className="chart-legend">
          <span>
            <i style={{ background: 'var(--surface-3)' }} /> Not seen
          </span>
          <span>
            <i style={{ background: BOX_COLORS[0] }} /> Shaky
          </span>
          <span>
            <i style={{ background: BOX_COLORS[2] }} /> Learning
          </span>
          <span>
            <i style={{ background: BOX_COLORS[4] }} /> Mastered
          </span>
        </div>
      )}
      <p className="muted center small">Tap any cell for the math behind it.</p>

      <Sheet open={!!sel} onClose={() => setSel(null)} title={sel ? sitLabel(sel) : ''}>
        {sel && <CellDetail sit={sel} />}
      </Sheet>
    </div>
  );
}

function Row({
  cat,
  k,
  ri,
  mode,
  srs,
  onPick,
}: {
  cat: Category;
  k: number;
  ri: number;
  mode: 'chart' | 'mastery';
  srs: Record<string, { box: number; seen: number; correct: number }>;
  onPick: (s: Situation) => void;
}) {
  return (
    <>
      <div className="chart-rowhead">{rowLabel(cat, k)}</div>
      {UPCARDS.map((u, ci) => {
        const sit = SIT_BY_ID.get(`${cat[0]}${k}v${u}`)!;
        const code = chartCode(sit);
        const it = srs[sit.id];
        const style = mode === 'mastery' ? { background: it ? BOX_COLORS[it.box] : 'var(--surface-3)', color: it ? '#111' : 'var(--text-3)' } : undefined;
        return (
          <motion.button
            key={u}
            className={`chart-cell cell-${code}`}
            style={style}
            onClick={() => onPick(sit)}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: Math.min(0.5, (ri + ci) * 0.012) }}
            whileHover={{ scale: 1.12, zIndex: 2 }}
            aria-label={`${sitLabel(sit)}: ${codeLabel(code)}`}
          >
            {codeLabel(code)}
          </motion.button>
        );
      })}
    </>
  );
}

function CellDetail({ sit }: { sit: Situation }) {
  const s = useStore();
  const acts = availableActions(sit, ALL);
  const correct = correctAction(sit, ALL);
  const an = analyze(handState(sit), sit.up, acts);
  const ex = explain(sit, correct, correct, an);
  const it = s.srs[sit.id];
  return (
    <div className="cell-detail">
      <div className="cell-answer">
        <span className="muted">The play</span>
        <span className={`act-chip big act-${correct}`}>{ACTION_NAME[correct]}</span>
        {chartCode(sit) === 'X' && <span className="muted small">(stand if you can't double)</span>}
        {chartCode(sit) === 'D' && <span className="muted small">(hit if you can't double)</span>}
      </div>
      <p>{ex.reason}</p>
      <div className="fact-row">
        {ex.facts.map((f) => (
          <div className="fact" key={f.label}>
            <span className="fact-value">{f.value}</span>
            <span className="fact-label">{f.label}</span>
          </div>
        ))}
        <div className="fact">
          <span className="fact-value">{it ? `${it.correct}/${it.seen}` : '—'}</span>
          <span className="fact-label">Your record</span>
        </div>
      </div>
      <OutcomeBars analyses={an} correct={correct} />
      <div className="callout tip">
        <Lightbulb size={16} />
        <span>{ex.tip}</span>
      </div>
    </div>
  );
}
