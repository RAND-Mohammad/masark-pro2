import scopedStorage from './scoped-storage';

const STORAGE_KEY = 'masarak-learning-schedule-v1';
export const LEARNING_HOURS_OPTIONS = [3, 5, 7, 10] as const;
export type LearningSchedule = { hoursPerWeek: number; weekdays: number[] };

export function isValidLearningSchedule(value: unknown): value is LearningSchedule {
  if (!value || typeof value !== 'object') return false;
  const schedule = value as Partial<LearningSchedule>;
  return LEARNING_HOURS_OPTIONS.includes(schedule.hoursPerWeek as typeof LEARNING_HOURS_OPTIONS[number])
    && Array.isArray(schedule.weekdays) && schedule.weekdays.length > 0 && schedule.weekdays.length <= 7
    && schedule.weekdays.every(day => Number.isInteger(day) && day >= 0 && day <= 6);
}

export async function readLearningSchedule(): Promise<LearningSchedule | null> {
  const raw = await scopedStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try { const value: unknown = JSON.parse(raw); return isValidLearningSchedule(value) ? value : null; }
  catch { return null; }
}

export async function saveLearningSchedule(value: LearningSchedule) {
  if (!isValidLearningSchedule(value)) throw new Error('Invalid learning schedule');
  const normalized = { hoursPerWeek: value.hoursPerWeek, weekdays: [...new Set(value.weekdays)].sort((a, b) => a - b) };
  await scopedStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
  return normalized;
}

export async function clearLearningSchedule() {
  await scopedStorage.removeItem(STORAGE_KEY);
}
