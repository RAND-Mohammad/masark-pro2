import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import {
  changeSkillLearningStep,
  readSkillLearningProgress,
  recordSkillLearningSession,
  type SkillLearningProgress,
} from '../utils/skill-learning-progress';

export function useSkillLearningProgress() {
  const [progress, setProgress] = useState<SkillLearningProgress>({});
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const locked = useRef(false);

  const reload = useCallback(async () => {
    setReady(false);
    try { setProgress(await readSkillLearningProgress()); setError(''); setReady(true); }
    catch { setError('تعذر تحميل تقدم المهارات. حاول مجددًا.'); setReady(true); }
  }, []);

  useFocusEffect(useCallback(() => { void reload(); }, [reload]));

  async function update(action: () => Promise<SkillLearningProgress>) {
    if (!ready || locked.current) return false;
    locked.current = true; setBusy(true);
    try { setProgress(await action()); setError(''); return true; }
    catch { setError('تعذر حفظ تقدم المهارة. حاول مجددًا.'); return false; }
    finally { locked.current = false; setBusy(false); }
  }

  return {
    progress, ready, busy, error, reload,
    changeStep: (id: string, index: number, checked: boolean) => update(() => changeSkillLearningStep(id, index, checked)),
    recordSession: (id: string) => update(() => recordSkillLearningSession(id)),
  };
}
