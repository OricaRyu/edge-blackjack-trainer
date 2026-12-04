import { motion } from 'framer-motion';
import { BarChart3, Calculator, Eye, Monitor, Moon, Sparkles, Sun, Trash2, Vibrate, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { Logo, Segmented, Sheet, Toggle, TopBar } from '../components/ui';
import { navigate } from '../lib/router';
import { resetProgress, updateSettings, useStore, type ThemePref } from '../lib/store';
import { RULES_TEXT } from '../lib/strategy';

export function Settings() {
  const { settings: st } = useStore();
  const [confirm, setConfirm] = useState(false);

  return (
    <div className="page narrow">
      <TopBar title="Settings" onBack={() => navigate('/')} />

      <Group title="Appearance" delay={0}>
        <div className="setting-block">
          <span className="setting-label">Theme</span>
          <Segmented<ThemePref>
            id="theme"
            value={st.theme}
            onChange={(theme) => updateSettings({ theme })}
            options={[
              { value: 'system', label: 'System', icon: Monitor },
              { value: 'dark', label: 'Dark', icon: Moon },
              { value: 'light', label: 'Light', icon: Sun },
            ]}
          />
        </div>
        <Toggle checked={st.reduceMotion} onChange={(reduceMotion) => updateSettings({ reduceMotion })} icon={Sparkles} label="Reduce motion" desc="Tone down animations and confetti" />
      </Group>

      <Group title="Learning" delay={0.05}>
        <div className="setting-block">
          <span className="setting-label">Lesson length</span>
          <Segmented
            id="len"
            value={st.lessonLength}
            onChange={(lessonLength) => updateSettings({ lessonLength })}
            options={[
              { value: 8, label: 'Short · 8' },
              { value: 12, label: 'Normal · 12' },
              { value: 20, label: 'Long · 20' },
            ]}
          />
        </div>
        <div className="setting-block">
          <span className="setting-label">Daily XP goal</span>
          <Segmented
            id="goal"
            value={st.dailyGoal}
            onChange={(dailyGoal) => updateSettings({ dailyGoal })}
            options={[
              { value: 20, label: 'Casual' },
              { value: 50, label: 'Regular' },
              { value: 100, label: 'Serious' },
              { value: 200, label: 'Insane' },
            ]}
          />
        </div>
        <Toggle checked={st.showTotals} onChange={(showTotals) => updateSettings({ showTotals })} icon={Calculator} label="Show hand totals" desc="Display your total under your cards" />
        <Toggle checked={st.showEV} onChange={(showEV) => updateSettings({ showEV })} icon={BarChart3} label="Show the math" desc="Win/push/lose odds and EV in explanations" />
        <Toggle checked={st.countHints} onChange={(countHints) => updateSettings({ countHints })} icon={Eye} label="Counting hints" desc="Show card ranges on Hi-Lo buttons" />
      </Group>

      <Group title="Feedback" delay={0.1}>
        <Toggle checked={st.sound} onChange={(sound) => updateSettings({ sound })} icon={Volume2} label="Sound effects" />
        <Toggle checked={st.haptics} onChange={(haptics) => updateSettings({ haptics })} icon={Vibrate} label="Haptics" desc="Vibrate on mistakes (supported phones)" />
      </Group>

      <Group title="Table rules" delay={0.15}>
        <p className="muted small pad">{RULES_TEXT}. Blackjack pays 3:2, no surrender. Odds use an infinite-deck model, within a fraction of a percent of exact 6-deck values.</p>
      </Group>

      <Group title="Data" delay={0.2}>
        <button className="setting-row danger" onClick={() => setConfirm(true)}>
          <span className="setting-icon">
            <Trash2 size={18} />
          </span>
          <span className="setting-text">
            <span className="setting-label">Reset progress</span>
            <span className="setting-desc">Clears XP, streaks, stats and mastery. Settings are kept.</span>
          </span>
        </button>
      </Group>

      <div className="about">
        <Logo size={28} />
        <span>Edge · v0.1 · For learning only — play responsibly.</span>
      </div>

      <Sheet open={confirm} onClose={() => setConfirm(false)} title="Reset all progress?">
        <p className="muted">This permanently clears your XP, streak, stats and every hand's mastery on this device. It can't be undone.</p>
        <div className="sheet-actions">
          <button className="btn btn-ghost btn-lg" onClick={() => setConfirm(false)}>
            Cancel
          </button>
          <button
            className="btn btn-bad btn-lg"
            onClick={() => {
              resetProgress();
              setConfirm(false);
            }}
          >
            Reset
          </button>
        </div>
      </Sheet>
    </div>
  );
}

function Group({ title, children, delay }: { title: string; children: React.ReactNode; delay: number }) {
  return (
    <motion.section className="settings-group" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}>
      <div className="section-label">{title}</div>
      <div className="card settings-card">{children}</div>
    </motion.section>
  );
}
