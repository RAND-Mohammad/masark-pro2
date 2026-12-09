import scopedStorage from './scoped-storage';
import { marketSkills } from '../constants/path-market-skills';

// Concrete skills a person confirmed on the career-path screens (for example
// "I know SQL"). Kept per account on this device, separate from the CV.
const STORAGE_KEY = 'masarak-market-skills-v1';

function parse(raw: string | null) {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? [...new Set(value.filter((id): id is string => typeof id === 'string' && marketSkills.has(id)))] : [];
  } catch { return []; }
}

export async function readMarketSkillConfirmations() {
  return parse(await scopedStorage.getItem(STORAGE_KEY));
}

let pending: Promise<unknown> = Promise.resolve();
export function setMarketSkillConfirmation(id: string, confirmed: boolean) {
  if (!marketSkills.has(id)) return Promise.reject(new Error('Unknown skill'));
  const operation = pending.then(async () => {
    const current = await readMarketSkillConfirmations();
    const next = confirmed ? [...new Set([...current, id])] : current.filter(item => item !== id);
    await scopedStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return next;
  });
  pending = operation.catch(() => undefined);
  return operation;
}

export async function addMarketSkillConfirmations(ids: string[]) {
  let saved = await readMarketSkillConfirmations();
  for (const id of ids) saved = await setMarketSkillConfirmation(id, true);
  return saved;
}

export function clearMarketSkillConfirmations() {
  const operation = pending.then(async () => {
    await scopedStorage.setItem(STORAGE_KEY, JSON.stringify([]));
    return [] as string[];
  });
  pending = operation.catch(() => undefined);
  return operation;
}
