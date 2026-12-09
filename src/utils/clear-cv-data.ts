import { clearAllSkills } from './skill-profile';
import { deleteSavedCv } from './saved-cv';
import { clearLearningPlan } from './learning-plan';
import { clearSkillLearningProgress } from './skill-learning-progress';
import { clearLearningProgress } from './learning-progress';
import { clearMarketSkillConfirmations } from './market-skill-confirmations';
import { clearLearningSchedule } from './learning-schedule';
import { clearCareerGoal } from './personal-profile';
import { saveJobTarget } from './job-target';

// Delete from the CV screen: the CV, every skill and fact (from the CV or added
// manually), skills confirmed on the path screens, and the learning plan with its
// progress and schedule, the chosen path and the saved job. Personal details,
// certificates and interview history stay.
export async function clearCvSkillsAndPlan() {
  const profile = await clearAllSkills();
  await deleteSavedCv();
  await clearMarketSkillConfirmations();
  await clearLearningPlan();
  await clearSkillLearningProgress();
  await clearLearningProgress();
  await clearLearningSchedule();
  await clearCareerGoal();
  await saveJobTarget(null);
  return profile;
}
