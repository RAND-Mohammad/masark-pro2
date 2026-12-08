import { marketTemplateFor, planSkillId, type MarketSkill } from '../constants/path-market-skills';
import { normalizeSkillName } from './skill-matching.mjs';
import type { SkillProfile } from './skill-profile';

// Used by the career-path screens only. Compares the concrete skills a job title
// asks for (Python, SQL, Power BI...) with what the person documented: skill
// names and project technologies in the approved CV, and skills they confirmed
// themselves on the path screens.

export type MarketRow = {
  career_id: string;
  skill_id: string;
  name: string;
  nameAr: string;
  priority: 'core' | 'additional';
  priority_rank: number;
  weight: number;
  hours: number;
  plan_skill_id: string;
  skill: MarketSkill;
  // The CV name that matched, when the skill came from the CV.
  matchedBy?: string;
};

const clean = (value: string) => normalizeSkillName(value).replace(/[^\p{L}\p{N}+#./&-]+/gu, ' ').replace(/\s+/g, ' ').trim();

export function cvSkillNames(profile: SkillProfile | null) {
  const cv = profile?.cv;
  if (!cv) return [];
  return [
    ...(cv.skills ?? []).map(item => item.name),
    ...(cv.projects ?? []).flatMap(item => item.technologies ?? []),
  ].filter((value): value is string => typeof value === 'string' && value.trim().length > 0);
}

// An alias counts when it is the whole name, or a whole word group inside a
// longer name ("Spring Boot 3", "Python (pandas)"). One- and two-letter aliases
// (C, R, Go) must be the whole name to avoid false matches.
function aliasMatch(skill: MarketSkill, names: { raw: string; key: string }[]) {
  for (const alias of skill.aliases) {
    const key = clean(alias);
    if (!key) continue;
    for (const name of names) {
      if (name.key === key) return name.raw;
      if (key.length >= 3 && ` ${name.key} `.includes(` ${key} `)) return name.raw;
    }
  }
  return null;
}

export function hasMarketEvidence(profile: SkillProfile | null, confirmed: string[]) {
  return Boolean(confirmed.length || profile?.skill_ids?.length || cvSkillNames(profile).length);
}

export function marketSkillReport(careerId: string, profile: SkillProfile | null, confirmed: string[] = []) {
  const template = marketTemplateFor(careerId);
  const names = cvSkillNames(profile).map(raw => ({ raw, key: clean(raw) }));
  const confirmedSet = new Set(confirmed);
  const ssfIds = new Set(profile?.skill_ids ?? []);
  const toRow = (skill: MarketSkill, priority: 'core' | 'additional', index: number): MarketRow => ({
    career_id: careerId, skill_id: skill.id, name: skill.en, nameAr: skill.ar, priority,
    priority_rank: index + 1,
    weight: priority === 'core' ? (index < 2 ? 1.5 : index < 4 ? 1.25 : 1) : 0.5,
    hours: skill.hours, plan_skill_id: planSkillId(skill), skill,
  });
  const core = (template?.core ?? []).map((skill, index) => toRow(skill, 'core', index));
  const additional = (template?.additional ?? []).map((skill, index) => toRow(skill, 'additional', index));
  const isMatched = (row: MarketRow) => {
    if (confirmedSet.has(row.skill_id)) return true;
    const byName = aliasMatch(row.skill, names);
    if (byName) { row.matchedBy = byName; return true; }
    // General competencies (not tools) also count from the skills-framework profile.
    return Boolean(row.skill.concept && ssfIds.has(row.plan_skill_id));
  };
  const matchedCore = core.filter(isMatched);
  const matchedAdditional = additional.filter(isMatched);
  const matchedIds = new Set([...matchedCore, ...matchedAdditional].map(row => row.skill_id));
  const evidence = hasMarketEvidence(profile, confirmed);
  return {
    core, additional, matchedCore, matchedAdditional,
    missingCore: core.filter(row => !matchedIds.has(row.skill_id)),
    missingAdditional: additional.filter(row => !matchedIds.has(row.skill_id)),
    // Same meaning as before: share of documented core skills, null before any skill evidence.
    score: !evidence || core.length === 0 ? null : Math.round(100 * matchedCore.length / core.length),
  };
}

// A matched "A or B" requirement shows what the person has (Java), otherwise the requirement itself.
export function marketRowLabel(row: Pick<MarketRow, 'name' | 'nameAr' | 'matchedBy'>, en: boolean) {
  const label = en ? row.name : row.nameAr;
  return row.matchedBy && /( or | أو |, )/.test(label) ? row.matchedBy : label;
}
