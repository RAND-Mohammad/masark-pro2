import { careerProfiles } from '../constants/career-profiles';
import { jobPaths, resolveBaseCareerId } from '../constants/job-paths';
import { jobPathRequirementProfile } from '../constants/job-path-requirements';
import { familyIdForPath, familyMajors, interestOptions, optionById, traitOptions } from '../constants/career-profile-options';
import { hasMarketEvidence, marketSkillReport } from './market-skills';
import { practicalPoints, relevantEvidence, PRACTICAL_MAX } from './path-readiness';
import { containsEvidenceTerm } from './evidence-keywords';
import type { PersonalProfile } from './personal-profile';
import type { SkillProfile } from './skill-profile';

// Used by the career-path screens only, so other screens keep their own logic.
// Match answers "does this path suit me?" and orders the path list. It is
// guidance for choosing, not hiring odds. Interests and traits count here only;
// they show fit, not readiness for the job.
export const careerMatchWeights = { skills: 45, education: 20, practical: 15, interests: 15, personality: 5 } as const;
export type CareerMatchFactor = keyof typeof careerMatchWeights;
// marketSkills: concrete skills confirmed on the path screens.
export type CareerMatchInput = { skillProfile: SkillProfile | null; personal: PersonalProfile | null; marketSkills?: string[] };

// Used only for older free-text traits written before the ready-made choices.
const personalitySignals: Record<string, string[]> = {
  C01: ['حل المشكلات', 'تحليلي', 'تعاون', 'دقيق', 'problem solving', 'analytical', 'collaborative', 'detail oriented'],
  C02: ['تحليل', 'فضول', 'دقة', 'تواصل', 'analytical', 'curious', 'detail oriented', 'communication', 'business minded'],
  C03: ['بحث', 'تحليل', 'فضول', 'صبر', 'research', 'analytical', 'curious', 'patience'],
  C04: ['تجربة', 'بحث', 'حل المشكلات', 'تحليل', 'experimentation', 'research', 'problem solving', 'analytical'],
  C05: ['فضول', 'دقة', 'هدوء', 'حل المشكلات', 'curious', 'detail oriented', 'calm', 'problem solving'],
  C06: ['عملي', 'استكشاف الأخطاء', 'دقة', 'تواصل', 'hands on', 'troubleshooting', 'detail oriented', 'communication'],
  C07: ['منهجي', 'تحليلي', 'دقيق', 'حل المشكلات', 'systematic', 'analytical', 'detail oriented', 'problem solving'],
  C08: ['تعاون', 'أتمتة', 'حل المشكلات', 'مسؤولية', 'collaborative', 'automation', 'problem solving', 'reliable'],
  C09: ['تواصل', 'تحليل', 'فضول', 'فهم الأعمال', 'communication', 'analytical', 'curious', 'business minded'],
};

function normalize(value: string) {
  return value.normalize('NFKC').toLowerCase()
    .replace(/[ً-ٰٟـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

function overlaps(text: string, term: string) {
  const source = normalize(text);
  const needle = normalize(term);
  return Boolean(source && needle && containsEvidenceTerm(source, needle));
}

// One matching choice is enough when one was picked; picking everything does
// not give every path full marks. Returns null when nothing was added.
function choiceRatio(values: string[], matches: string[]) {
  if (!values.length) return null;
  return Math.min(1, matches.length / Math.min(2, values.length));
}

export function getCareerMatches(input: CareerMatchInput) {
  return jobPaths.map(career => {
    const baseCareerId = resolveBaseCareerId(career.id);
    const familyId = familyIdForPath(career);
    const role = jobPathRequirementProfile(career.id) ?? careerProfiles[baseCareerId];
    const baseRole = careerProfiles[baseCareerId];
    // Concrete job-ad skills (languages, tools), not the general framework names.
    const skillReport = marketSkillReport(career.id, input.skillProfile, input.marketSkills ?? []);
    const interests = input.personal?.interests ?? [];
    const traits = input.personal?.traits ?? [];
    const interestTerms = [career.title, career.description, ...(role?.evidenceKeywords ?? [])];
    const matchedInterests = interests.filter(value => {
      const option = optionById(value);
      return option ? interestOptions.includes(option) && option.families.includes(familyId) : interestTerms.some(term => overlaps(value, term));
    });
    const matchedTraits = traits.filter(value => {
      const option = optionById(value);
      return option ? traitOptions.includes(option) && option.families.includes(familyId) : (personalitySignals[baseCareerId] ?? []).some(term => overlaps(value, term));
    });
    const degree = input.skillProfile?.cv?.education ?? [];
    const educationText = [input.personal?.major, input.personal?.education,
      ...degree.flatMap(item => [item.name, item.major, item.college, item.organization])]
      .filter((value): value is string => Boolean(value?.trim())).join(' ');
    const educationTerms = [...familyMajors(career.id), ...(baseRole?.majorKeywords ?? [])];
    const educationMatched = Boolean(educationText && educationTerms.some(term => overlaps(educationText, term)));
    // Core skills count fully; additional skills (an extra language, for example) at half weight.
    const skillTotal = skillReport.core.length + skillReport.additional.length / 2;
    const skillEarned = skillReport.matchedCore.length + skillReport.matchedAdditional.length / 2;
    const evidence = relevantEvidence(career.id, input.skillProfile);
    const interestRatio = choiceRatio(interests, matchedInterests);
    const traitRatio = choiceRatio(traits, matchedTraits);
    const factors: Record<CareerMatchFactor, number> = {
      skills: skillTotal ? Math.round(10000 * skillEarned / skillTotal) / 100 : 0,
      education: educationMatched ? 100 : 0,
      practical: Math.round(10000 * practicalPoints(evidence.projects, evidence.experiences) / PRACTICAL_MAX) / 100,
      interests: Math.round(10000 * (interestRatio ?? 0)) / 100,
      personality: Math.round(10000 * (traitRatio ?? 0)) / 100,
    };
    // Missing interests or traits are left out of the total instead of counting as zero.
    const missingFactors: CareerMatchFactor[] = [
      ...(interestRatio === null ? ['interests' as const] : []),
      ...(traitRatio === null ? ['personality' as const] : []),
    ];
    const counted = (Object.keys(careerMatchWeights) as CareerMatchFactor[]).filter(key => !missingFactors.includes(key));
    const available = counted.reduce((sum, key) => sum + careerMatchWeights[key], 0);
    const earned = counted.reduce((sum, key) => sum + factors[key] * careerMatchWeights[key] / 100, 0);
    // A match percentage needs documented skills (CV or manual), the biggest
    // part of the match. Without them a major alone would show the same number
    // for every related path. The partial value still orders the list.
    const hasSkills = hasMarketEvidence(input.skillProfile, input.marketSkills ?? []);
    const hasProfileSignal = Boolean(hasSkills || interests.length || traits.length || educationText || evidence.projects || evidence.experiences);
    const rankScore = hasProfileSignal && available ? Math.round(100 * earned / available) : null;
    const score = hasSkills ? rankScore : null;
    const weightedPoints = Object.fromEntries((Object.keys(careerMatchWeights) as CareerMatchFactor[]).map(key => [
      key, Math.round(factors[key] * careerMatchWeights[key]) / 100,
    ])) as Record<CareerMatchFactor, number>;

    return {
      career_id: career.id,
      base_career_id: baseCareerId,
      family_id: familyId,
      title: career.title,
      description: career.description,
      score,
      rankScore,
      hasSkills,
      breakdown: factors,
      weights: careerMatchWeights,
      weightedPoints,
      missingFactors,
      skillScore: skillReport.score,
      matched: skillReport.matchedCore.length,
      total: skillReport.core.length,
      missing: skillReport.missingCore,
      matchedRows: skillReport.matchedCore,
      matchedAdditional: skillReport.matchedAdditional.length,
      projects: evidence.projects,
      experiences: evidence.experiences,
      hasEducation: Boolean(educationText),
      matchedInterests,
      matchedTraits,
      educationMatched,
    };
  }).sort((a, b) => (b.rankScore ?? -1) - (a.rankScore ?? -1));
}
