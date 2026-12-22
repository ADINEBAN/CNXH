import { useEffect } from 'react';
import { useStudyStore } from '@/stores/useStudyStore';

export function useStudyTimer() {
  const addStudySeconds = useStudyStore((s) => s.addStudySeconds);

  useEffect(() => {
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        addStudySeconds(15);
      }
    }, 15000);
    return () => window.clearInterval(interval);
  }, [addStudySeconds]);
}

export function useThemeSync() {
  const theme = useStudyStore((s) => s.settings.theme);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);
}
