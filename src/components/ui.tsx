import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, X, type LucideIcon } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { SuitIcon } from './PlayingCard';
import { sfx } from '../lib/sound';

export function Logo({ size = 32 }: { size?: number }) {
  return (
    <span className="logo-mark" style={{ width: size, height: size }}>
      <SuitIcon suit="s" />
    </span>
  );
}

export function TopBar({ title, onBack, right, close }: { title?: ReactNode; onBack: () => void; right?: ReactNode; close?: boolean }) {
  return (
    <header className="topbar">
      <button className="icon-btn" onClick={onBack} aria-label={close ? 'Close' : 'Back'}>
        {close ? <X size={22} /> : <ChevronLeft size={24} />}
      </button>
      <div className="topbar-title">{title}</div>
      <div className="topbar-right">{right}</div>
    </header>
  );
}

export function ProgressBar({ value, tone }: { value: number; tone?: string }) {
  return (
    <div className="pbar" role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}>
      <motion.div
        className="pbar-fill"
        style={tone ? { background: tone } : undefined}
        initial={false}
        animate={{ width: `${Math.max(3, Math.min(100, value * 100))}%` }}
        transition={{ type: 'spring', stiffness: 120, damping: 20 }}
      >
        <span className="pbar-shine" />
      </motion.div>
    </div>
  );
}

export function ProgressRing({
  value,
  size = 64,
  stroke = 6,
  color = 'var(--accent)',
  track = 'var(--ring-track)',
  children,
}: {
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
  track?: string;
  children?: ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - v) }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="ring-content">{children}</div>
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  desc,
  icon: Icon,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  desc?: string;
  icon?: LucideIcon;
}) {
  return (
    <button
      className="setting-row"
      role="switch"
      aria-checked={checked}
      onClick={() => {
        sfx.tap();
        onChange(!checked);
      }}
    >
      {Icon && (
        <span className="setting-icon">
          <Icon size={18} />
        </span>
      )}
      <span className="setting-text">
        <span className="setting-label">{label}</span>
        {desc && <span className="setting-desc">{desc}</span>}
      </span>
      <span className={`switch ${checked ? 'on' : ''}`}>
        <motion.span className="switch-knob" layout transition={{ type: 'spring', stiffness: 500, damping: 30 }} />
      </span>
    </button>
  );
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  id,
}: {
  options: { value: T; label: ReactNode; icon?: LucideIcon }[];
  value: T;
  onChange: (v: T) => void;
  id: string;
}) {
  return (
    <div className="segmented" role="radiogroup">
      {options.map((o) => {
        const active = o.value === value;
        const Icon = o.icon;
        return (
          <button
            key={String(o.value)}
            role="radio"
            aria-checked={active}
            className={`seg-btn ${active ? 'active' : ''}`}
            onClick={() => {
              sfx.tap();
              onChange(o.value);
            }}
          >
            {active && <motion.span layoutId={`seg-${id}`} className="seg-indicator" transition={{ type: 'spring', stiffness: 500, damping: 36 }} />}
            <span className="seg-label">
              {Icon && <Icon size={15} />}
              {o.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function Sheet({ open, onClose, children, title }: { open: boolean; onClose: () => void; children: ReactNode; title?: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="sheet-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div
            className="sheet"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 340, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal
          >
            <div className="sheet-grip" />
            <div className="sheet-head">
              <div className="sheet-title">{title}</div>
              <button className="icon-btn sm" onClick={onClose} aria-label="Close">
                <X size={18} />
              </button>
            </div>
            <div className="sheet-body">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function StatTile({ icon: Icon, label, value, tone }: { icon: LucideIcon; label: string; value: ReactNode; tone?: string }) {
  return (
    <div className="stat-tile">
      <span className="stat-icon" style={tone ? { color: tone, background: `color-mix(in srgb, ${tone} 14%, transparent)` } : undefined}>
        <Icon size={18} />
      </span>
      <span className="stat-value">{value}</span>
      <span className="stat-label">{label}</span>
    </div>
  );
}

export function Pill({ icon: Icon, children, tone = 'muted', title }: { icon?: LucideIcon; children: ReactNode; tone?: string; title?: string }) {
  return (
    <span className={`pill pill-${tone}`} title={title}>
      {Icon && <Icon size={16} />}
      {children}
    </span>
  );
}
