import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { readMarketSkillConfirmations, setMarketSkillConfirmation } from '../utils/market-skill-confirmations';

// Concrete skills confirmed on the career-path screens.
export function useMarketSkills() {
  const [confirmed, setConfirmed] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  useFocusEffect(useCallback(() => {
    let active = true;
    void readMarketSkillConfirmations().then(value => { if (active) setConfirmed(value); }).catch(() => undefined).finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []));
  const toggle = useCallback(async (id: string, value: boolean) => {
    const saved = await setMarketSkillConfirmation(id, value);
    setConfirmed(saved);
    return saved;
  }, []);
  return { confirmed, ready, setConfirmed, toggle };
}
