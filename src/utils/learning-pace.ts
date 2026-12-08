import scopedStorage from './scoped-storage';

const STORAGE_KEY = 'masarak-learning-pace-v1';
const HOURS_PER_WEEK_OPTIONS = [3, 5, 7, 10] as const;

export type SkillLearningPace = {
  hoursPerWeek: number;
  weekdays: number[];
};

export type SkillLearningPaces = Record<string, SkillLearningPace>;

function isPace(value: unknown): value is SkillLearningPace {
  if (!value || typeof value !== 'object') return false;
  const pace = value as Partial<SkillLearningPace>;
  return HOURS_PER_WEEK_OPTIONS.includes(pace.hoursPerWeek as typeof HOURS_PER_WEEK_OPTIONS[number])
    && Array.isArray(pace.weekdays)
    && pace.weekdays.length > 0
    && pace.weekdays.length <= 7
    && pace.weekdays.every(day => Number.isInteger(day) && day >= 0 && day <= 6);
}

export function isCompleteLearningPace(value: SkillLearningPace | undefined): value is SkillLearningPace {
  return isPace(value);
}

export async function readSkillLearningPaces(): Promise<SkillLearningPaces> {
  const raw = await scopedStorage.getItem(STORAGE_KEY);
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return Object.fromEntries(Object.entries(parsed).filter((entry): entry is [string, SkillLearningPace] => isPace(entry[1])));
  } catch {
    return {};
  }
}

export async function saveSkillLearningPace(skillId: string, pace: SkillLearningPace): Promise<SkillLearningPaces> {
  if (!/^[a-zA-Z0-9_-]{1,80}$/.test(skillId) || !isPace(pace)) throw new Error('Invalid learning pace');
  const current = await readSkillLearningPaces();
  const next = { ...current, [skillId]: { hoursPerWeek: pace.hoursPerWeek, weekdays: [...new Set(pace.weekdays)].sort((a, b) => a - b) } };
  await scopedStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
}
