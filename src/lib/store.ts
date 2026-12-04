import { useSyncExternalStore } from 'react';
import { grade, type SrsItem } from './srs';

export type ThemePref = 'system' | 'dark' | 'light';
export interface Settings {
  theme: ThemePref;
  sound: boolean;
  haptics: boolean;
  showTotals: boolean;
  showEV: boolean;
  reduceMotion: boolean;
  lessonLength: number;
  dailyGoal: number;
  countHints: boolean;
}
export interface Profile {
  xp: number;
  streak: number;
  bestStreak: number;
  lastActive: string | null;
  daily: Record<string, number>;
}
export interface Stats {
  hands: number;
  handsCorrect: number;
  bestCombo: number;
  lessons: number;
  cardsCounted: number;
  drills: number;
  countCorrect: number;
  countAttempts: number;
  bestDeckTime: number | null;
  runningPassed: Record<string, number>;
}
export interface AppState {
  settings: Settings;
  profile: Profile;
  stats: Stats;
  srs: Record<string, SrsItem>;
  clock: number;
}

const KEY = 'edge.v1';

export const DEFAULT_STATE: AppState = {
  settings: {
    theme: 'system',
    sound: true,
    haptics: true,
    showTotals: true,
    showEV: true,
    reduceMotion: false,
    lessonLength: 12,
    dailyGoal: 50,
    countHints: true,
  },
  profile: { xp: 0, streak: 0, bestStreak: 0, lastActive: null, daily: {} },
  stats: {
    hands: 0,
    handsCorrect: 0,
    bestCombo: 0,
    lessons: 0,
    cardsCounted: 0,
    drills: 0,
    countCorrect: 0,
    countAttempts: 0,
    bestDeckTime: null,
    runningPassed: {},
  },
  srs: {},
  clock: 0,
};

const fresh = (): AppState => JSON.parse(JSON.stringify(DEFAULT_STATE));

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fresh();
    const p = JSON.parse(raw);
    const d = fresh();
    return {
      settings: { ...d.settings, ...p.settings },
      profile: { ...d.profile, ...p.profile },
      stats: { ...d.stats, ...p.stats },
      srs: p.srs ?? {},
      clock: p.clock ?? 0,
    };
  } catch {
    return fresh();
  }
}

let state = load();
const listeners = new Set<() => void>();
let saveTimer: number | undefined;

function persist() {
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* storage unavailable — progress lives for this session only */
    }
  }, 150);
}

export const getState = () => state;
export function setState(fn: (s: AppState) => AppState) {
  state = fn(state);
  listeners.forEach((l) => l());
  persist();
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
export const useStore = (): AppState => useSyncExternalStore(subscribe, getState, getState);

export function updateSettings(patch: Partial<Settings>) {
  setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
}
export function bumpStats(fn: (st: Stats) => Partial<Stats>) {
  setState((s) => ({ ...s, stats: { ...s.stats, ...fn(s.stats) } }));
}
export function recordAnswer(id: string, correct: boolean) {
  setState((s) => {
    const clock = s.clock + 1;
    return { ...s, clock, srs: { ...s.srs, [id]: grade(s.srs[id], correct, clock) } };
  });
}

export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const yesterdayKey = () => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return dayKey(d);
};

export function awardXp(n: number) {
  if (n <= 0) return;
  setState((s) => {
    const today = dayKey();
    const p = s.profile;
    let streak = p.streak;
    if (p.lastActive !== today) streak = p.lastActive === yesterdayKey() ? p.streak + 1 : 1;
    const daily = { ...p.daily, [today]: (p.daily[today] ?? 0) + n };
    const keys = Object.keys(daily).sort();
    while (keys.length > 60) delete daily[keys.shift()!];
    return {
      ...s,
      profile: { ...p, xp: p.xp + n, streak, bestStreak: Math.max(p.bestStreak, streak), lastActive: today, daily },
    };
  });
}

export function displayStreak(p: Profile): number {
  if (!p.lastActive) return 0;
  return p.lastActive === dayKey() || p.lastActive === yesterdayKey() ? p.streak : 0;
}

export function levelInfo(xp: number) {
  const level = Math.floor(Math.sqrt(xp / 50)) + 1;
  const start = 50 * (level - 1) ** 2;
  const next = 50 * level ** 2;
  return { level, progress: (xp - start) / (next - start), toNext: next - xp };
}

export function resetProgress() {
  setState((s) => ({ ...fresh(), settings: s.settings }));
}
