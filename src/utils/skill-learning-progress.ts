import AsyncStorage, { captureDataScope } from './scoped-storage';
import dataset from '../masarak_dataset.json';

export const SKILL_LEARNING_PROGRESS_KEY = 'masarak-skill-learning-progress-v1';
export type SkillLearningRecord = { completedSteps: number[]; sessions: string[] };
export type SkillLearningProgress = Record<string, SkillLearningRecord>;
const validSkillIds = new Set(dataset.skills.map(skill => skill.skill_id));
let pending: Promise<unknown> = Promise.resolve();

export function parseSkillLearningProgress(value: unknown): SkillLearningProgress {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const result: SkillLearningProgress = {};
  for (const [id, raw] of Object.entries(value)) {
    if (!validSkillIds.has(id) || !raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
    const record = raw as Partial<SkillLearningRecord>;
    const completedSteps = Array.isArray(record.completedSteps)
      ? [...new Set(record.completedSteps.filter((step): step is number => Number.isInteger(step) && step >= 0 && step < 100))].slice(0, 100)
      : [];
    const sessions = Array.isArray(record.sessions)
      ? record.sessions.filter((date): date is string => typeof date === 'string' && Number.isFinite(Date.parse(date))).slice(-100)
      : [];
    result[id] = { completedSteps, sessions };
  }
  return result;
}

export async function readSkillLearningProgress(): Promise<SkillLearningProgress> {
  const raw = await AsyncStorage.getItem(SKILL_LEARNING_PROGRESS_KEY);
  return raw ? parseSkillLearningProgress(JSON.parse(raw)) : {};
}

function updateSkillProgress(id: string, update: (current: SkillLearningRecord) => SkillLearningRecord) {
  const scope = captureDataScope();
  const operation = pending.then(async () => {
    scope.assertCurrent();
    if (!validSkillIds.has(id)) throw new Error('Unknown skill');
    const current = await readSkillLearningProgress();
    const record = update(current[id] ?? { completedSteps: [], sessions: [] });
    const next = { ...current, [id]: record };
    await AsyncStorage.setItem(SKILL_LEARNING_PROGRESS_KEY, JSON.stringify(next));
    scope.assertCurrent();
    return next;
  });
  pending = operation.catch(() => undefined);
  return operation;
}

export function changeSkillLearningStep(id: string, index: number, checked: boolean) {
  return updateSkillProgress(id, current => ({
    ...current,
    completedSteps: [...new Set(checked ? [...current.completedSteps, index] : current.completedSteps.filter(step => step !== index))].sort((a, b) => a - b),
  }));
}

export function recordSkillLearningSession(id: string) {
  return updateSkillProgress(id, current => ({ ...current, sessions: [...current.sessions, new Date().toISOString()].slice(-100) }));
}

export function clearSkillLearningProgress() {
  const scope = captureDataScope();
  const operation = pending.then(async () => {
    scope.assertCurrent();
    await AsyncStorage.setItem(SKILL_LEARNING_PROGRESS_KEY, JSON.stringify({}));
    scope.assertCurrent();
    return {} as SkillLearningProgress;
  });
  pending = operation.catch(() => undefined);
  return operation;
}
