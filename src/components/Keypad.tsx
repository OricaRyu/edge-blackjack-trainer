import { motion } from 'framer-motion';
import { Delete } from 'lucide-react';
import { useState } from 'react';
import { useKeys } from '../lib/hooks';
import { sfx } from '../lib/sound';

export function Keypad({ onSubmit, label = 'Your count', cta = 'Check' }: { onSubmit: (n: number) => void; label?: string; cta?: string }) {
  const [digits, setDigits] = useState('');
  const [neg, setNeg] = useState(false);

  const press = (d: string) => {
    sfx.tap();
    setDigits((v) => (v === '0' ? d : v.length >= 3 ? v : v + d));
  };
  const back = () => {
    sfx.tap();
    setDigits((v) => v.slice(0, -1));
  };
  const toggle = () => {
    sfx.tap();
    setNeg((n) => !n);
  };
  const submit = () => onSubmit((neg ? -1 : 1) * Number(digits || '0'));

  const keys: Record<string, () => void> = { Backspace: back, Enter: submit, '-': () => setNeg(true), '+': () => setNeg(false), '=': () => setNeg(false) };
  for (let i = 0; i <= 9; i++) keys[String(i)] = () => press(String(i));
  useKeys(keys);

  const n = Number(digits || '0');
  const sign = n === 0 ? '' : neg ? '−' : '+';

  return (
    <div className="keypad">
      <div className="kp-label">{label}</div>
      <motion.div className="kp-display" key={sign + digits} initial={{ scale: 0.96 }} animate={{ scale: 1 }}>
        <span className={`kp-sign ${neg ? 'neg' : 'pos'}`}>{sign}</span>
        {digits || '0'}
      </motion.div>
      <div className="kp-grid">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <motion.button whileTap={{ scale: 0.92 }} key={d} className="kp-key" onClick={() => press(d)}>
            {d}
          </motion.button>
        ))}
        <motion.button whileTap={{ scale: 0.92 }} className={`kp-key kp-sign-key ${neg ? 'active' : ''}`} onClick={toggle} aria-label="Toggle sign">
          ±
        </motion.button>
        <motion.button whileTap={{ scale: 0.92 }} className="kp-key" onClick={() => press('0')}>
          0
        </motion.button>
        <motion.button whileTap={{ scale: 0.92 }} className="kp-key" onClick={back} aria-label="Backspace">
          <Delete size={22} />
        </motion.button>
      </div>
      <motion.button whileTap={{ scale: 0.97 }} className="btn btn-primary btn-block btn-lg" onClick={submit}>
        {cta}
      </motion.button>
    </div>
  );
}
