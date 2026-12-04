import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { useCallback, useEffect, useState } from 'react';
import { useRoute } from './lib/router';
import { useStore, type ThemePref } from './lib/store';
import { Splash } from './screens/Splash';
import { Home } from './screens/Home';
import { StrategyHome } from './screens/StrategyHome';
import { StrategyLesson } from './screens/StrategyLesson';
import { StrategyChart } from './screens/StrategyChart';
import { Settings } from './screens/Settings';
import { CountingHome } from './screens/counting/CountingHome';
import { ValuesDrill } from './screens/counting/ValuesDrill';
import { ClustersDrill } from './screens/counting/ClustersDrill';
import { RunningDrill } from './screens/counting/RunningDrill';
import { TrueCountDrill } from './screens/counting/TrueCountDrill';
import { DeckDrill } from './screens/counting/DeckDrill';

function useTheme(pref: ThemePref) {
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const t = pref === 'system' ? (mq.matches ? 'dark' : 'light') : pref;
      document.documentElement.dataset.theme = t;
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'dark' ? '#0a0d12' : '#f4f1ea');
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [pref]);
}

function Screen({ route }: { route: string }) {
  const [a, b, c] = route.split('/').filter(Boolean);
  if (a === 'strategy') {
    if (b === 'lesson' && c) return <StrategyLesson unitId={c} />;
    if (b === 'chart') return <StrategyChart />;
    return <StrategyHome />;
  }
  if (a === 'counting') {
    switch (b) {
      case 'values':
        return <ValuesDrill />;
      case 'clusters':
        return <ClustersDrill />;
      case 'running':
        return <RunningDrill />;
      case 'true':
        return <TrueCountDrill />;
      case 'deck':
        return <DeckDrill />;
      default:
        return <CountingHome />;
    }
  }
  if (a === 'settings') return <Settings />;
  return <Home />;
}

export default function App() {
  const { settings } = useStore();
  const route = useRoute();
  const [splash, setSplash] = useState(true);
  const done = useCallback(() => setSplash(false), []);
  useTheme(settings.theme);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route]);

  return (
    <MotionConfig reducedMotion={settings.reduceMotion ? 'always' : 'user'}>
      <div className="app-bg" aria-hidden />
      <AnimatePresence mode="wait">
        {splash ? (
          <Splash key="splash" onDone={done} />
        ) : (
          <motion.main
            key={route}
            className="screen"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
            <Screen route={route} />
          </motion.main>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
