import { careerProfiles } from '../constants/career-profiles';
import { pathCertificationsFor } from '../constants/path-certifications';
import { learningResources } from '../constants/learning-resources';
import { hasMarketEvidence, marketSkillReport } from './market-skills';
import type { PersonalProfile } from './personal-profile';
import type { SkillProfile } from './skill-profile';
import type { LearningProgress } from './learning-progress';
import { jobPaths, resolveBaseCareerId } from '../constants/job-paths';
import { jobPathRequirementProfile } from '../constants/job-path-requirements';
import { familyMajors } from '../constants/career-profile-options';
import { containsEvidenceTerm, isRelevantEvidence } from './evidence-keywords';

// Used by the career-path screens only, so other screens keep their own logic.
// Readiness answers "how close am I to being hireable for this path?". Each part
// is computed on its own so every point can be explained to the user, and the
// score is the sum of the shown parts.
export type ReadinessWeights = { skills: number; practical: number; academic: number; credentials: number };
export const READINESS_WEIGHTS: ReadinessWeights = { skills: 50, practical: 25, academic: 15, credentials: 10 };
// Practical: each relevant project (up to two) and one relevant experience.
export const PRACTICAL_POINTS = { perProject: 7.5, maxProjects: 2, experience: 10 };
export const PRACTICAL_MAX = PRACTICAL_POINTS.perProject * PRACTICAL_POINTS.maxProjects + PRACTICAL_POINTS.experience;
// Education: having a qualification, a related major, and GPA.
export const ACADEMIC_POINTS = { education: 3, relatedMajor: 7, gpa: 5 };
// Credentials: one certificate of the role (alternatives, one is enough), and completed role courses.
// A title with no suggested certificate gives all credential points to its courses.
export const CREDENTIAL_POINTS = { certification: 5, courses: 5 };

export type ReadinessInputs = {
  skillProfile: SkillProfile | null;
  personal: PersonalProfile | null;
  learningProgress: LearningProgress;
  professionalCertifications: string[];
  // Concrete skills confirmed on the path screens.
  marketSkills?: string[];
};

export function relevantEvidence(careerId: string, skillProfile: SkillProfile | null) {
  const profile = jobPathRequirementProfile(careerId) ?? careerProfiles[resolveBaseCareerId(careerId)];
  const allProjects = skillProfile?.cv?.projects ?? [];
  const allExperiences = skillProfile?.cv?.experiences ?? [];
  const projects = profile ? allProjects.filter(item => isRelevantEvidence(item, profile.evidenceKeywords)).length : 0;
  const experiences = profile ? allExperiences.filter(item => isRelevantEvidence(item, profile.evidenceKeywords)).length : 0;
  return { projects, experiences, totalProjects: allProjects.length, totalExperiences: allExperiences.length };
}

export function practicalPoints(projects: number, experiences: number) {
  return Math.min(projects, PRACTICAL_POINTS.maxProjects) * PRACTICAL_POINTS.perProject + (experiences > 0 ? PRACTICAL_POINTS.experience : 0);
}

export function calculateCareerReadiness(careerId: string, input: ReadinessInputs) {
  const baseCareerId = resolveBaseCareerId(careerId);
  const baseProfile = careerProfiles[baseCareerId];
  // Skills use the same count as "2 of 6": documented core skills / required core skills.
  const skillReport = marketSkillReport(careerId, input.skillProfile, input.marketSkills ?? []);
  const skillRatio = (skillReport.score ?? 0) / 100;
  const { projects, experiences, totalProjects, totalExperiences } = relevantEvidence(careerId, input.skillProfile);
  const roleCertifications = pathCertificationsFor(careerId).items.map(item => item.certification);
  const hasCertification = roleCertifications.some(item => input.professionalCertifications.includes(item.id));
  // Completed courses are tracked by the framework skill each concrete skill belongs to.
  const coreIds = new Set(skillReport.core.map(item => item.plan_skill_id));
  const roleResources = learningResources.filter(resource => resource.skillIds.some(id => coreIds.has(id)));
  const completedResources = roleResources.filter(resource => input.learningProgress[resource.id]).length;
  const learningRatio = roleResources.length ? completedResources / roleResources.length : 0;
  const approvedDegree = input.skillProfile?.cv?.education?.[0];
  const education = input.personal?.education.trim() || approvedDegree?.name || '';
  const major = input.personal?.major.trim() || approvedDegree?.major || '';
  const hasEducation = Boolean(education || major);
  const academicText = `${education} ${major}`.toLocaleLowerCase();
  const path = jobPaths.find(item => item.id === careerId);
  const relevantMajor = hasEducation && (path
    ? familyMajors(careerId).some(value => { const normalized = value.toLocaleLowerCase(); return academicText.includes(normalized) || normalized.split(/\s+/).some(word => word.length > 4 && academicText.includes(word)); })
    : Boolean(baseProfile?.majorKeywords.some(keyword => academicText.includes(keyword.toLocaleLowerCase()))));
  const gpaRatio = input.personal?.gpa !== null && input.personal?.gpa !== undefined && input.personal?.gpaScale ? Math.max(0, Math.min(1, input.personal.gpa / input.personal.gpaScale)) : 0;
  const breakdown = {
    skills: Math.round(READINESS_WEIGHTS.skills * skillRatio),
    practical: Math.round(practicalPoints(projects, experiences)),
    academic: Math.round((hasEducation ? ACADEMIC_POINTS.education : 0) + (relevantMajor ? ACADEMIC_POINTS.relatedMajor : 0) + gpaRatio * ACADEMIC_POINTS.gpa),
    credentials: Math.round((hasCertification ? CREDENTIAL_POINTS.certification : 0) + learningRatio * (roleCertifications.length ? CREDENTIAL_POINTS.courses : READINESS_WEIGHTS.credentials)),
  };
  const hasAnyEvidence = Boolean(hasMarketEvidence(input.skillProfile, input.marketSkills ?? []) || projects || experiences || hasEducation || input.personal?.gpa !== null && input.personal?.gpa !== undefined || Object.keys(input.learningProgress).length || input.professionalCertifications.length);
  return { score: hasAnyEvidence ? Math.min(100, Object.values(breakdown).reduce((sum, value) => sum + value, 0)) : null, breakdown, weights: READINESS_WEIGHTS, skillReport,
    evidence: { projects, experiences, totalProjects, totalExperiences, relevantMajor, hasEducation, gpaPoints: Math.round(gpaRatio * ACADEMIC_POINTS.gpa), hasCertification, completedResources, totalResources: roleResources.length, achievedCertifications: roleCertifications.filter(item => input.professionalCertifications.includes(item.id)).length, totalCertifications: roleCertifications.length } };
}

// Normalize spelling and presentation only; matching uses the existing role vocabulary.
function normalizeInterest(value: string) {
  return value.normalize('NFKC').toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim().split(/\s+/).map(word => word.startsWith('ال') ? word.slice(2) : word).join(' ');
}

export function getCareerReadinessMatches(input: ReadinessInputs) {
  return jobPaths.map(career => {
    const readiness = calculateCareerReadiness(career.id, input);
    const keywords = (jobPathRequirementProfile(career.id) ?? careerProfiles[resolveBaseCareerId(career.id)])?.evidenceKeywords ?? [];
    const terms = [career.title, ...keywords].map(normalizeInterest).filter(Boolean);
    const matchedInterests = (input.personal?.interests ?? []).filter(interest => {
      const normalized = normalizeInterest(interest);
      return normalized && terms.some(term => containsEvidenceTerm(normalized, term));
    });
    return {
      career_id: career.id, title: career.title, description: career.description,
      score: readiness.score,
      skillScore: readiness.skillReport.score,
      matched: readiness.skillReport.matchedCore.length,
      total: readiness.skillReport.core.length,
      missing: readiness.skillReport.missingCore,
      breakdown: readiness.breakdown,
      weights: readiness.weights,
      matchedInterests,
    };
  // Keep catalogue order for equal readiness scores, then use stated interests as a tie-breaker.
  }).sort((a, b) => (b.score ?? -1) - (a.score ?? -1)
    || Number(b.matchedInterests.length > 0) - Number(a.matchedInterests.length > 0));
}
