import { getLearningSteps, getLearningStepsEnglish } from '../constants/learning-steps';
import { marketSkillByName } from '../constants/path-market-skills';

// Estimate (design assumption, not measured data). Concrete job-ad skills carry
// their own hours (Python about 40, Git about 8). Older rows without hours share
// about 60 hours by priority weight, so six core skills get 12, 12, 10, 10, 8 and 8.
export const PATH_TOTAL_HOURS = 60;
export const DEFAULT_HOURS_PER_WEEK = 5;

type SkillRow = { skill_id: string; name: string; weight?: number; hours?: number };
const rowWeight = (row: SkillRow) => typeof row.weight === 'number' ? row.weight : 1;

export function skillHours(row: SkillRow, core: SkillRow[]) {
  if (typeof row.hours === 'number') return row.hours;
  const total = core.reduce((sum, item) => sum + rowWeight(item), 0);
  return total ? Math.round(PATH_TOTAL_HOURS * rowWeight(row) / total) : 0;
}

// Missing skills in path priority order, each with hours and weeks at the chosen pace.
export function learningOrder<T extends SkillRow>(core: T[], missingIds: string[], hoursPerWeek: number) {
  const missing = new Set(missingIds);
  const rows = core.filter(row => missing.has(row.skill_id)).map(row => {
    const hours = skillHours(row, core);
    return { ...row, hours, weeks: Math.max(1, Math.round(hours / hoursPerWeek)) };
  });
  const totalHours = rows.reduce((sum, row) => sum + row.hours, 0);
  return { rows, totalHours, totalWeeks: totalHours ? Math.ceil(totalHours / hoursPerWeek) : 0 };
}

export const minutesPerDay = (hoursPerWeek: number, days: number) => days ? Math.round(hoursPerWeek * 60 / days) : 0;

// The first week uses the real learning steps of the first missing skill.
export function firstWeekTasks(skillName: string | undefined, weekdays: number[], hoursPerWeek: number, en: boolean) {
  if (!skillName || !weekdays.length) return [];
  const market = marketSkillByName(skillName);
  const resource = market?.resources[0];
  const steps = market
    ? en
      ? [`Set up your tools and start “${resource?.title ?? market.en}”.`, 'Finish the first lesson and repeat its example yourself.', `Do a small exercise using ${market.en}.`, 'Review what you learned and note one question.', `Add a small piece of ${market.en} work to a personal project.`]
      : [`تجهيز الأدوات والبداية مع «${resource?.title ?? market.ar}».`, 'إنهاء أول درس وتطبيق مثاله بنفسك.', `تمرين صغير على ${market.ar}.`, 'مراجعة اللي تعلمته وكتابة سؤال واحد.', `إضافة جزء صغير بـ${market.ar} لمشروع شخصي.`]
    : en ? getLearningStepsEnglish(skillName) : getLearningSteps(skillName);
  const minutes = minutesPerDay(hoursPerWeek, weekdays.length);
  return weekdays.map((day, index) => ({ day, task: steps[index % steps.length], minutes }));
}

export function weeksText(weeks: number, en: boolean) {
  if (en) return weeks === 1 ? '1 week' : `${weeks} weeks`;
  return weeks === 1 ? 'أسبوع' : weeks === 2 ? 'أسبوعان' : weeks <= 10 ? `${weeks} أسابيع` : `${weeks} أسبوعًا`;
}
