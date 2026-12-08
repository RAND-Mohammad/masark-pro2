import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MasarakIcon } from '../components/masarak-icon';
import { ChoiceChips, InfoBox, PlainCard, type WeekDayMark } from '../components/home-sections';
import { MarketTip, ReadinessCard, ToolTiles, WeekCard, type HomeTool, type WeekMark } from '../components/home-dashboard';
import { GreenHero, HeroButton, HeroHead, HeroHeading, HeroPathRow, HeroRow, HeroStats, HeroTile, HeroTiles } from '../components/home-hero';
import { nextReadinessStep } from '../components/score-explanation-sheet';
import { colors, ui, createAdaptiveStyles } from '../constants/design';
import { getLearningResources, learningResourceTitle } from '../constants/learning-resources';
import { jobPathById, resolveBaseCareerId } from '../constants/job-paths';
import { useAppPreferences } from '../contexts/app-preferences-context';
import { useAuth } from '../contexts/auth-context';
import { useCloud } from '../contexts/cloud-context';
import { useLearningPlan } from '../hooks/use-learning-plan';
import { useLearningProgress } from '../hooks/use-learning-progress';
import { useSkillLearningProgress } from '../hooks/use-skill-learning-progress';
import { getLearningSteps, getLearningStepsEnglish } from '../constants/learning-steps';
import { usePersonalProfile } from '../hooks/use-personal-profile';
import { useSkillProfile } from '../hooks/use-skill-profile';
import { useLearningResources } from '../hooks/use-learning-resources';
import { useProfessionalCertifications } from '../hooks/use-professional-certifications';
import dataset from '../masarak_dataset.json';
import { careerTitles } from '../utils/career-matches';
import { getCareerMatches } from '../utils/path-matching';
import { calculateCareerReadiness } from '../utils/path-readiness';
import { displayPathSkillName, pathCareerTitle } from '../utils/path-labels';
import { saveCareerGoal } from '../utils/personal-profile';
import { loadSavedCv } from '../utils/saved-cv';
import type { SavedCv } from '../utils/saved-cv.types';
import { approvedCvAnalysis, normalizeCvReview } from '../utils/cv-review';
import { readLearningSchedule, type LearningSchedule } from '../utils/learning-schedule';
import { addMarketSkillConfirmations } from '../utils/market-skill-confirmations';
import { hasMarketEvidence, marketRowLabel, marketSkillReport } from '../utils/market-skills';
import { displaySkillName } from '../utils/skill-labels';
import { useMarketSkills } from '../hooks/use-market-skills';
import { isCompleteLearningPace, readSkillLearningPaces, type SkillLearningPaces } from '../utils/learning-pace';

const lessonDurationsEn: Record<string, string> = {
  'نحو أسبوعين': 'About 2 weeks',
  'نحو 3 أسابيع': 'About 3 weeks',
  'سلسلة من 4 دورات': '4-course series',
  'أقل من ساعة غالبًا': 'Usually under 1 hour',
  'نحو ساعة ونصف': 'About 1.5 hours',
  'مسار تعلم ذاتي': 'Self-paced learning path',
  'وحدات ذاتية قصيرة وتمارين عملية': 'Short self-paced modules and hands-on exercises',
  '6 ساعات تقريبًا': 'About 6 hours',
  'مسارات وتمارين عملية ذاتية': 'Self-paced paths and hands-on exercises',
  'عدة مسارات تعلم ذاتي': 'Several self-paced learning paths',
  '22 ساعة تقريبًا': 'About 22 hours',
  'نحو 56 دقيقة': 'About 56 minutes',
  'نحو 6 ساعات و38 دقيقة': 'About 6 hours 38 minutes',
  'نحو 4 ساعات و29 دقيقة': 'About 4 hours 29 minutes',
};

// R0: a CV file is saved but not analysed. R1: analysed, but the review is not approved yet.
type HomeState = 'R0' | 'R1' | 'S0' | 'S1' | 'S2' | 'S3' | 'S4' | 'S5' | 'S6' | 'S7' | 'C1' | 'C2';

function localDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function dateDifference(newer: Date, older: Date) {
  const newerDay = new Date(newer.getFullYear(), newer.getMonth(), newer.getDate()).getTime();
  const olderDay = new Date(older.getFullYear(), older.getMonth(), older.getDate()).getTime();
  return Math.floor((newerDay - olderDay) / 86400000);
}

function getDisplayName(value: unknown) {
  if (typeof value !== 'string') return '';
  const first = value.trim().split(/\s+/u)[0]?.slice(0, 25) ?? '';
  if (!first || first.includes('@') || /\d/u.test(first) || /[._-]/u.test(first)) return '';
  return first;
}

export default function HomeScreen() {
  const router = useRouter();
  const auth = useAuth();
  const cloud = useCloud();
  const { language } = useAppPreferences();
  const en = language === 'en';
  const text = (ar: string, english: string) => en ? english : ar;
  const personalState = usePersonalProfile();
  const personal = personalState.personal;
  const profileState = useSkillProfile();
  const profile = profileState.profile;
  const learning = useLearningPlan();
  const progress = useLearningProgress();
  const skillLearning = useSkillLearningProgress();
  useLearningResources();
  const [paces, setPaces] = useState<SkillLearningPaces>({});
  const [paceReady, setPaceReady] = useState(false);
  const certifications = useProfessionalCertifications();
  const marketSkills = useMarketSkills();
  const [schedule, setSchedule] = useState<LearningSchedule | null>(null);
  const [pickedSkills, setPickedSkills] = useState<string[]>([]);
  const [savingSkills, setSavingSkills] = useState(false);
  const [skillSaveError, setSkillSaveError] = useState('');
  const [manualSkillsOpen, setManualSkillsOpen] = useState(false);
  const [goalSaving, setGoalSaving] = useState(false);
  const [goalError, setGoalError] = useState('');
  const [savedCv, setSavedCv] = useState<SavedCv | null>(null);
  const [savedCvReady, setSavedCvReady] = useState(false);

  useFocusEffect(useCallback(() => {
    let active = true;
    void readSkillLearningPaces().then(value => { if (active) setPaces(value); }).catch(() => undefined).finally(() => { if (active) setPaceReady(true); });
    // A CV that was uploaded (and maybe analysed) but not approved yet is not in the skill profile.
    void loadSavedCv().then(value => { if (active) setSavedCv(value); }).catch(() => { if (active) setSavedCv(null); }).finally(() => { if (active) setSavedCvReady(true); });
    void readLearningSchedule().then(value => { if (!active) return; setSchedule(value); }).catch(() => undefined);
    return () => { active = false; };
  }, []));

  const matches = getCareerMatches({ skillProfile: profile, personal, marketSkills: marketSkills.confirmed });
  const best = matches[0] ?? null;
  const goalId = personal?.careerGoal ?? null;
  const goalMatch = goalId
    ? matches.find(item => item.career_id === goalId || item.base_career_id === resolveBaseCareerId(goalId)) ?? null
    : null;
  const goalPath = goalId ? jobPathById(goalId) : null;
  const selectedCareerId = goalId ?? best?.career_id ?? null;
  // The job title the person chose (not its family), the same name the path and CV screens show.
  const careerName = selectedCareerId
    ? en
      ? goalPath?.title ?? goalMatch?.title ?? best?.title ?? selectedCareerId
      : pathCareerTitle(selectedCareerId) ?? careerTitles[selectedCareerId] ?? goalPath?.title ?? selectedCareerId
    : '';
  // Same readiness model and number as the career-path screens.
  const readiness = selectedCareerId ? calculateCareerReadiness(selectedCareerId, { skillProfile: profile, personal, learningProgress: progress.progress, professionalCertifications: certifications.achieved, marketSkills: marketSkills.confirmed }) : null;
  const hasSkills = hasMarketEvidence(profile, marketSkills.confirmed);
  const hasCv = Boolean(profile?.cv);
  const plannedSkillIds = learning.plan.filter(id => dataset.skills.some(skill => skill.skill_id === id));
  const planResources = [...new Map(plannedSkillIds.flatMap(id => getLearningResources(id)).map(resource => [resource.id, resource])).values()];
  const completedResources = planResources.filter(resource => Boolean(progress.progress[resource.id]));
  const incompleteResources = planResources.filter(resource => !progress.progress[resource.id]);
  const today = new Date();
  const todayKey = localDateKey(today);
  const completedToday = planResources.some(resource => {
    const stamp = progress.progress[resource.id];
    return Boolean(stamp && localDateKey(new Date(stamp)) === todayKey);
  });
  const completedTodayCount = planResources.filter(resource => {
    const stamp = progress.progress[resource.id];
    return Boolean(stamp && localDateKey(new Date(stamp)) === todayKey);
  }).length;
  const completedTodayResources = planResources.filter(resource => {
    const stamp = progress.progress[resource.id];
    return Boolean(stamp && localDateKey(new Date(stamp)) === todayKey);
  }).sort((a, b) => Date.parse(progress.progress[b.id]) - Date.parse(progress.progress[a.id]));
  const lastTodayResourceId = completedTodayResources[0]?.id ?? '';
  const allPlanTasksComplete = planResources.length > 0 && completedResources.length === planResources.length;
  const paceConfiguredSkillIds = plannedSkillIds.filter(id => isCompleteLearningPace(paces[id]));
  const scheduledTodaySkillIds = paceConfiguredSkillIds.filter(id => paces[id].weekdays.includes(today.getDay()));
  const allSkillsScheduled = plannedSkillIds.length > 0 && paceConfiguredSkillIds.length === plannedSkillIds.length;
  const isRestDay = !completedToday && allSkillsScheduled && scheduledTodaySkillIds.length === 0;
  const allowedTodaySkillIds = allSkillsScheduled
    ? scheduledTodaySkillIds
    : scheduledTodaySkillIds.length
      ? scheduledTodaySkillIds
      : plannedSkillIds.filter(id => !paceConfiguredSkillIds.includes(id));
  const todayResource = incompleteResources.find(resource => resource.skillIds.some(id => allowedTodaySkillIds.includes(id)))
    ?? (isRestDay ? null : incompleteResources[0] ?? null);
  // Today's step is the same «next step» My Plan shows: the first planned skill with an unticked step, and its first resource.
  const goalRows = goalId ? (() => { const report = marketSkillReport(goalId, profile, marketSkills.confirmed); return [...report.core, ...report.additional]; })() : [];
  const nextStep = (() => {
    for (const id of plannedSkillIds) {
      const skill = dataset.skills.find(item => item.skill_id === id);
      if (!skill) continue;
      const steps = en ? getLearningStepsEnglish(skill.name) : getLearningSteps(skill.name);
      const checked = (skillLearning.progress[id]?.completedSteps ?? []).filter(index => index < steps.length);
      const index = steps.findIndex((_, step) => !checked.includes(step));
      if (index < 0) continue;
      const row = goalRows.find(item => item.plan_skill_id === id);
      const market = row?.skill.resources?.[0];
      const catalog = getLearningResources(id)[0];
      const resource = market ? { title: market.title, provider: market.provider, url: market.url }
        : catalog ? { title: learningResourceTitle(catalog, en), provider: catalog.provider, url: catalog.url } : null;
      return { id, name: row ? marketRowLabel(row, en) : en ? skill.name : displaySkillName(skill.name), index, total: steps.length, step: steps[index], resource };
    }
    return null;
  })();
  const latestActivity = completedResources
    .map(resource => progress.progress[resource.id])
    .filter(Boolean)
    .map(value => new Date(value))
    .filter(date => !Number.isNaN(date.getTime()))
    .sort((a, b) => b.getTime() - a.getTime())[0] ?? null;
  const daysSinceActivity = latestActivity ? dateDifference(today, latestActivity) : null;
  const awayForAWhile = !completedToday && daysSinceActivity !== null && daysSinceActivity >= 3;

  // A planned skill whose resources are all done, the last of them today.
  const finishedSkillId = plannedSkillIds.find(id => {
    const resources = getLearningResources(id);
    return resources.length > 0 && resources.every(resource => progress.progress[resource.id])
      && resources.some(resource => completedTodayResources.some(item => item.id === resource.id));
  });
  const finishedSkillRaw = finishedSkillId ? dataset.skills.find(skill => skill.skill_id === finishedSkillId)?.name ?? '' : '';
  const finishedSkillName = finishedSkillRaw ? (en ? finishedSkillRaw : displayPathSkillName(finishedSkillRaw)) : '';

  let screenState: HomeState;
  // A CV waiting for analysis or review comes first while there is no plan yet; with a plan the
  // daily step stays first and a small note points to the waiting CV.
  const noPlanYet = plannedSkillIds.length === 0;
  const cvWaitingAnalysis = !hasCv && Boolean(savedCv && !savedCv.review);
  const cvWaitingReview = !hasCv && Boolean(savedCv?.review);
  const pendingCv = savedCv?.review ? approvedCvAnalysis(normalizeCvReview(savedCv.review)) : null;
  if (cvWaitingAnalysis && noPlanYet) screenState = 'R0';
  else if (cvWaitingReview && noPlanYet) screenState = 'R1';
  else if (!goalId && !hasCv && !hasSkills) screenState = 'S0';
  else if (!goalId) screenState = 'S1';
  else if (!hasSkills) screenState = 'S2';
  else if (noPlanYet) screenState = 'S3';
  else if (allPlanTasksComplete) screenState = 'C2';
  else if (completedToday) screenState = 'C1';
  else if (awayForAWhile) screenState = 'S7';
  else if (isRestDay) screenState = 'S6';
  else if (!nextStep && !todayResource && incompleteResources.length > 0) screenState = 'S5';
  else screenState = 'S4';

  const firstName = getDisplayName(personal?.name) || getDisplayName(auth.session?.user.user_metadata?.display_name);
  const greetingName = en && /[\u0600-\u06FF]/u.test(firstName) ? '' : firstName;
  const ready = personalState.ready && profileState.ready && learning.ready && progress.ready && paceReady && certifications.ready && marketSkills.ready && savedCvReady;
  const localError = personalState.error || profileState.error || learning.error || progress.error;
  const weekActivity = (() => {
    const days = Array.from({ length: 7 }, (_, index) => {
      const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (6 - index));
      return { key: localDateKey(day), label: en ? ['S', 'M', 'T', 'W', 'T', 'F', 'S'][day.getDay()] : ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'][day.getDay()], count: 0 };
    });
    for (const resource of planResources) {
      const stamp = progress.progress[resource.id];
      if (!stamp) continue;
      const key = localDateKey(new Date(stamp));
      const day = days.find(item => item.key === key);
      if (day) day.count += 1;
    }
    let streak = 0;
    const startAt = days[6]?.count ? 6 : days[5]?.count ? 5 : -1;
    for (let index = startAt; index >= 0 && days[index].count > 0; index--) streak += 1;
    return { days, streak, weekCount: days.reduce((sum, day) => sum + day.count, 0) };
  })();

  // S1: the closest paths to the CV.
  const topPaths = matches.slice(0, 3);

  // S2 and S3 use the core skills of the chosen path.
  const goalCoreSkills = readiness?.skillReport.core ?? [];
  // The same count as My Plan: the steps ticked in each planned skill.
  const skillSteps = plannedSkillIds.map(id => {
    const name = dataset.skills.find(skill => skill.skill_id === id)?.name ?? '';
    const total = (en ? getLearningStepsEnglish(name) : getLearningSteps(name)).length;
    const checked = (skillLearning.progress[id]?.completedSteps ?? []).filter(index => index < total).length;
    return { id, total, checked };
  });
  const totalSteps = skillSteps.reduce((sum, item) => sum + item.total, 0);
  const planPercent = totalSteps ? Math.round(skillSteps.reduce((sum, item) => sum + item.checked, 0) * 100 / totalSteps) : 0;
  const comebackResource = todayResource ?? incompleteResources[0] ?? null;

  // Study days: the days set for the planned skills, otherwise the saved schedule.
  const paceDays = [...new Set(paceConfiguredSkillIds.flatMap(id => paces[id].weekdays))];
  const studyDays = (paceDays.length ? paceDays : schedule?.weekdays ?? []).slice().sort((a, b) => a - b);
  const dayNames = en ? ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] : ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const nextStudyOffset = studyDays.length ? [1, 2, 3, 4, 5, 6, 7].find(offset => studyDays.includes((today.getDay() + offset) % 7)) ?? null : null;
  const nextStudyName = nextStudyOffset === null ? '' : nextStudyOffset === 1 ? text('بكرة', 'tomorrow') : `${en ? 'on ' : ''}${dayNames[(today.getDay() + nextStudyOffset) % 7]}`;
  // A study day counts when a resource was finished or a plan session was started, as in My Plan.
  const sessionDayKeys = plannedSkillIds.flatMap(id => (skillLearning.progress[id]?.sessions ?? []).map(stamp => localDateKey(new Date(stamp))));
  const completedDayKeys = new Set([...completedResources.map(resource => localDateKey(new Date(progress.progress[resource.id]))), ...sessionDayKeys]);
  const studiedToday = completedToday || completedDayKeys.has(todayKey);
  const weekDays: { key: string; label: string; mark: WeekDayMark }[] = Array.from({ length: 7 }, (_, weekday) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + weekday - today.getDay());
    const key = localDateKey(date);
    const label = en ? ['S', 'M', 'T', 'W', 'T', 'F', 'S'][weekday] : ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'][weekday];
    let mark: WeekDayMark = 'off';
    if (weekday < today.getDay()) mark = completedDayKeys.has(key) ? 'done' : 'off';
    else if (weekday === today.getDay()) mark = studiedToday ? 'todayDone' : isRestDay ? 'todayRest' : 'today';
    else if (studyDays.includes(weekday)) mark = nextStudyOffset !== null && weekday === today.getDay() + nextStudyOffset ? 'next' : 'study';
    return { key, label, mark };
  });
  const weekDoneStudyDays = weekDays.filter(day => day.mark === 'done' || day.mark === 'todayDone').length;



  async function savePickedSkills() {
    if (savingSkills || !pickedSkills.length) return;
    setSavingSkills(true);
    setSkillSaveError('');
    try {
      // The chips are the path's concrete skills (SQL, Python...), saved as confirmed skills.
      marketSkills.setConfirmed(await addMarketSkillConfirmations(pickedSkills));
      setPickedSkills([]);
    } catch {
      setSkillSaveError(text('تعذر حفظ المهارات. حاول مرة ثانية.', 'Could not save the skills. Try again.'));
    } finally {
      setSavingSkills(false);
    }
  }

  async function adoptPath(careerId: string) {
    if (goalSaving) return;
    setGoalSaving(true); setGoalError('');
    // After choosing a path the next step is picking its skills, in the Paths tab.
    try { personalState.setPersonal(await saveCareerGoal(careerId)); router.push('/careers' as never); }
    catch { setGoalError(text('تعذر حفظ المسار. المحاولة مرة ثانية متاحة.', 'Could not save the path. Try again.')); }
    finally { setGoalSaving(false); }
  }

  async function openNextStep() {
    if (!nextStep?.resource) { router.push('/learning-plan' as never); return; }
    if (!(await skillLearning.recordSession(nextStep.id))) return;
    try { await Linking.openURL(nextStep.resource.url); }
    catch { Alert.alert(text('تعذر فتح المورد', 'Could not open resource'), text('يلزم التأكد من الاتصال والمحاولة مرة ثانية.', 'Check your connection and try again.')); }
  }

  function openResource(resourceId: string) {
    router.push({ pathname: '/course-details', params: { id: resourceId, careerId: selectedCareerId ?? undefined } } as never);
  }

  // ——— Header, readiness, week and tools, as in the home-state boards ———
  const days = (n: number) => n === 1 ? 'يوم واحد' : n === 2 ? 'يومان' : `${n} ${n <= 10 ? 'أيام' : 'يومًا'}`;
  const heading = (() => {
    const hello = greetingName ? text(`أهلًا ${greetingName}.`, `Welcome, ${greetingName}.`) : text('أهلًا بك في مسارك.', 'Welcome to Masarak.');
    switch (screenState) {
      case 'S0': return { title: hello, sub: text('رحلتك نحو وظيفتك تبدأ من هنا.', 'Your path to a job starts here.') };
      case 'R0': return { title: goalId ? text(`مسارك: ${careerName}.`, `Your path: ${careerName}.`) : hello, sub: text('سيرتك وصلت.', 'Your CV arrived.') };
      case 'R1': return { title: goalId ? text(`مسارك: ${careerName}.`, `Your path: ${careerName}.`) : hello, sub: text('سيرتك جاهزة للمراجعة.', 'Your CV is ready for review.') };
      case 'S1': return hasCv
        ? { title: text('وصلتنا سيرتك.', 'We have your CV.'), sub: text('هذي أقرب المسارات لخبراتك.', 'These paths are closest to your experience.') }
        : { title: text('مهاراتك جاهزة.', 'Your skills are in.'), sub: text('هذي أقرب المسارات لمهاراتك.', 'These paths are closest to your skills.') };
      case 'S2': return { title: text(`مسارك: ${careerName}.`, `Your path: ${careerName}.`), sub: text('باقي نعرف وش عندك من مهاراته.', 'Next, which of its skills you have.') };
      case 'S3': return { title: text('باقي خطوة أخيرة.', 'One last step.'), sub: text('الخطة تجهّز لك مهمة يومية قصيرة.', 'The plan prepares a short daily task.') };
      case 'S6': return { title: text('يوم راحة مستحق.', 'A well-earned rest day.'), sub: text('الراحة جزء من الخطة.', 'Rest is part of the plan.') };
      case 'S7': return { title: text('حيّاك من جديد.', 'Welcome back.'), sub: text('نكمل من حيث توقفنا.', 'We continue where we stopped.') };
      case 'C1': return finishedSkillName
        ? { title: text('إنجاز كبير!', 'Big achievement!'), sub: text('مهارة كاملة من مسارك خلصت.', 'A whole skill of your path is done.') }
        : { title: text('أحسنت اليوم!', 'Well done today!'), sub: text('خطوة جديدة أقرب لهدفك.', 'One more step toward your goal.') };
      case 'C2': return { title: text('مبروك! الخطة اكتملت.', 'Congratulations! The plan is complete.'), sub: text('حان وقت التقديم على الوظائف.', 'Time to apply for jobs.') };
      default: return { title: hello, sub: text('خطوة صغيرة اليوم تقرّبك من هدفك.', 'A small step today brings you closer.') };
    }
  })();

  const skillLabel = (name: string) => en ? name : displayPathSkillName(name);
  const firstNotDone = skillSteps.findIndex(item => !(item.total > 0 && item.checked === item.total));
  const allSteps = plannedSkillIds.map((id, index) => ({
    key: id, label: skillLabel(dataset.skills.find(skill => skill.skill_id === id)?.name ?? id),
    state: (firstNotDone === -1 || index < firstNotDone ? 'done' : index === firstNotDone ? 'current' : 'next') as 'done' | 'current' | 'next',
  }));
  // At most five steps, keeping the current one in view.
  const stepStart = Math.max(0, Math.min(allSteps.length - 5, (firstNotDone === -1 ? allSteps.length : firstNotDone) - 2));
  const pathSteps = allSteps.slice(stepStart, stepStart + 5);
  const missingName = readiness?.skillReport.missingCore[0]?.name;
  const readinessNote = missingName
    ? text(`${skillLabel(missingName)} أكبر مهارة ناقصة، وإنهاؤها يرفع جاهزيتك أكثر.`, `${missingName} is the biggest missing skill; finishing it raises readiness most.`)
    : readiness ? nextReadinessStep(readiness, en)?.text : undefined;
  const planned = ['S4', 'S5', 'S6', 'S7', 'C1', 'C2'].includes(screenState);
  const openReadiness = () => router.push({ pathname: '/readiness', params: { id: selectedCareerId ?? undefined } } as never);
  const cvWaiting = screenState === 'R0' || screenState === 'R1';
  const readinessCard = !goalId || !readiness
    ? <ReadinessCard english={en} title={text('جاهزيتك للوظيفة', 'Your job readiness')} caption={text('نسبة مهارات الوظيفة المتقنة', 'Share of the job skills you have')} score={null}
      note={cvWaiting ? text('الجاهزية تنحسب بعد اعتماد السيرة.', 'Readiness is calculated after the CV is approved.') : screenState === 'S1' ? hasCv ? text('اعتماد مسار يحسب جاهزيتك من سيرتك مباشرة.', 'Choosing a path calculates readiness from your CV.') : text('اعتماد مسار يحسب جاهزيتك من مهاراتك مباشرة.', 'Choosing a path calculates readiness from your skills.') : text('اختيار مسار يوضح قربك من الوظيفة.', 'Choosing a path shows how close you are to the job.')}
      onPress={() => router.push('/careers' as never)} />
    : <ReadinessCard english={en} title={text(`جاهزيتك لـ ${careerName}`, `Your readiness for ${careerName}`)} caption={text('نسبة مهارات الوظيفة المتقنة', 'Share of the job skills you have')}
      score={readiness.score} unknown={screenState === 'S2' || cvWaiting}
      chip={screenState === 'C2' ? text('وقت التقديم', 'Time to apply') : undefined}
      note={cvWaiting ? text('الجاهزية تنحسب بعد اعتماد السيرة.', 'Readiness is calculated after the CV is approved.') : screenState === 'S2' ? text('المهارات تحسب جاهزيتك فورًا.', 'Your skills calculate readiness right away.')
        : screenState === 'S7' ? text('الغياب ما ينقص جاهزيتك، وتقدّمك محفوظ.', 'Time away does not lower readiness; progress is saved.')
          : screenState === 'C2' ? text('مهارات المسار مكتملة. الباقي يُكتسب بالخبرة العملية.', 'The path skills are complete. The rest comes with work experience.') : readinessNote}
      skills={screenState === 'S2' || cvWaiting ? goalCoreSkills.map(skill => en ? skill.name : skill.nameAr) : undefined} skillsTitle={text('المهارات المطلوبة للمسار', 'Skills the path needs')}
      steps={planned ? pathSteps : undefined} stepsTitle={text(`تقدّم المسار · ${planPercent}٪`, `Path progress · ${planPercent}%`)}
      planLabel={text('خطتي ←', 'My plan →')} onPlan={() => router.push('/learning-plan' as never)}
      legend={[text('مكتملة', 'done'), text('الحالية', 'current'), text('قادمة', 'next')]} onPress={openReadiness} />;

  const weekMarks = weekDays.map((day, weekday) => ({
    key: day.key, label: day.label,
    mark: (day.mark === 'done' ? 'done' : day.mark === 'today' ? 'today' : day.mark === 'todayDone' ? 'todayDone' : day.mark === 'todayRest' ? 'rest'
      : day.mark === 'off' && weekday < today.getDay() && studyDays.includes(weekday) ? 'missed' : 'future') as WeekMark,
  }));
  const weekChip = screenState === 'S7' ? text('سلسلة جديدة تبدأ اليوم', 'A new streak starts today')
    : weekActivity.streak ? screenState === 'S6' ? text(`${days(weekActivity.streak)} · الراحة ما تقطع السلسلة`, `${weekActivity.streak} days · rest keeps the streak`) : text(`${days(weekActivity.streak)} متواصلة`, `${weekActivity.streak} days in a row`)
      : undefined;
  const weekCard = planned ? <WeekCard english={en} title={text('هذا الأسبوع', 'This week')} chip={weekChip} chipTone={screenState === 'S7' ? 'warm' : 'mint'} days={weekMarks}
    legend={text('منجز · الإطار = اليوم · متقطّع = راحة · برتقالي = فائت', 'Done · ring = today · dashed = rest · orange = missed')} /> : null;

  const homeTools: HomeTool[] = [
    { key: 'interview', icon: 'chat', title: text('تدريب مقابلة', 'Interview practice'), detail: text('أسئلة لمسارك', 'Questions for your path'), onPress: () => router.push('/interview' as never) },
    !hasCv && savedCv
      ? { key: 'cv', icon: 'upload', title: text('رفع السيرة', 'Upload CV'), detail: savedCv.review ? text('تحت المراجعة', 'Under review') : text('ما اتحللت بعد', 'Not analysed yet'), onPress: () => router.push('/upload-cv' as never) }
      : hasCv
      ? { key: 'cv', icon: 'upload', title: text('تحديث السيرة', 'Update CV'), detail: text('تحسينها لمسارك', 'Tailor it to your path'), onPress: () => router.push('/upload-cv' as never) }
      : { key: 'cv', icon: 'upload', title: text('رفع السيرة', 'Upload CV'), detail: text('ما انرفعت بعد', 'Not uploaded yet'), onPress: () => router.push('/upload-cv' as never) },
    { key: 'market', icon: 'careers', title: text('سوق العمل', 'Job market'), detail: text('الوظائف والطلب', 'Jobs and demand'), onPress: () => router.push('/market' as never) },
  ];

  return <SafeAreaView edges={['top', 'left', 'right']} style={ui.screen}>
    <ScrollView contentContainerStyle={styles.content}>

      <View style={[styles.header, en && styles.rowLtr]}>
        <View style={styles.headerCopy}>
          <Text style={[styles.brand, en && styles.ltr]}>MASARAK</Text>
          <Text style={[styles.greeting, en && styles.ltr]}>{heading.title}</Text>
          <Text style={[styles.subGreeting, en && styles.ltr]}>{heading.sub}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={text('الإعدادات', 'Settings')} onPress={() => router.push('/settings' as never)} style={styles.settingsButton}>
          <MasarakIcon name="settings" size={20} />
        </Pressable>
      </View>

      {cloud.error ? <View accessibilityRole="alert" style={[styles.syncBanner, en && styles.rowLtr]}>
        <MasarakIcon name="info" size={17} color={colors.gold} />
        <Text style={[styles.syncText, en && styles.ltr]}>{text('تعذر الاتصال — نعرض آخر بيانات محفوظة على الجهاز.', 'No connection — showing the last data saved on this device.')}</Text>
        <Pressable accessibilityRole="button" disabled={cloud.busy} onPress={() => void cloud.synchronize()} style={styles.retryButton}><Text style={styles.retryText}>{text('إعادة المحاولة', 'Try again')}</Text></Pressable>
      </View> : null}

      {ready && (cvWaitingAnalysis || cvWaitingReview) && !noPlanYet ? <Pressable accessibilityRole="button" onPress={() => router.push('/upload-cv' as never)} style={({ pressed }) => [styles.cvNote, en && styles.rowLtr, pressed && ui.pressed]}>
        <MasarakIcon name="upload" size={17} />
        <Text style={[styles.cvNoteText, en && styles.ltr]}>{cvWaitingReview ? text('سيرتك تنتظر المراجعة، ومهاراتها ما تنحسب قبل الاعتماد.', 'Your CV is waiting for review; its skills count after approval.') : text('سيرتك مرفوعة وما اتحللت بعد.', 'Your CV is uploaded but not analysed yet.')}</Text>
        <Text style={styles.cvNoteAction}>{cvWaitingReview ? text('مراجعة', 'Review') : text('تحليل', 'Analyse')}</Text>
      </Pressable> : null}

      {localError ? <View accessibilityRole="alert" style={styles.errorBanner}><Text style={[styles.error, en && styles.ltr]}>{localError}</Text></View> : null}

      {!ready ? <LoadingDashboard english={en} /> : <>
        {screenState === 'R0' ? <GreenHero>
          <HeroHead english={en} label={text('السيرة مرفوعة', 'Your CV is uploaded')} chip={text('التحليل ما بدأ', 'Not analysed yet')} />
          <HeroHeading english={en} title={text('نطلّع مهاراتك من السيرة', 'We pull your skills from the CV')} body={text('التحليل ياخذ أقل من دقيقة، وكل شي يتراجع قبل ما ينحفظ.', 'Analysis takes under a minute, and everything is reviewed before saving.')} />
          <HeroTiles english={en}>
            <HeroTile english={en} icon="activity" primary title={text('بدء التحليل', 'Start analysis')} detail={savedCv?.asset.name ?? ''} onPress={() => router.push('/upload-cv' as never)} />
            {goalId ? <HeroTile english={en} icon="careers" title={text('تغيير المسار', 'Change path')} detail={careerName} onPress={() => router.push('/careers' as never)} />
              : <HeroTile english={en} icon="careers" title={text('اختيار المسار', 'Choose a path')} detail={text('الوظيفة المستهدفة', 'The job you aim for')} onPress={() => router.push('/careers' as never)} />}
          </HeroTiles>
          <HeroRow english={en} icon="upload" label={text('تغيير الملف', 'Change the file')} onPress={() => router.push('/upload-cv' as never)} />
        </GreenHero> : null}

        {screenState === 'R1' ? <GreenHero>
          <HeroHead english={en} label={text('السيرة وصلت · المراجعة باقية', 'CV received · review left')} chip={text('خطوة 3 من 3', 'Step 3 of 3')} />
          <HeroHeading english={en} title={text('باقي تراجع اللي لقيناه', 'Review what we found')} body={text('ما تنحسب الجاهزية إلا بعد اعتماد المهارات.', 'Readiness counts only after the skills are approved.')} />
          {pendingCv ? <HeroStats english={en} items={[
            { value: String(pendingCv.skills.length), label: text('مهارات', 'skills') },
            { value: String(pendingCv.projects?.length ?? 0), label: text('مشاريع', 'projects') },
            { value: String(pendingCv.experiences.length), label: text('خبرات', 'experience') },
          ]} /> : null}
          <HeroTiles english={en}>
            <HeroTile english={en} icon="check" primary title={text('إكمال المراجعة', 'Finish the review')} detail={text('دقيقتين تقريبًا', 'About two minutes')} onPress={() => router.push('/upload-cv' as never)} />
            {goalId ? <HeroTile english={en} icon="careers" title={text('تغيير المسار', 'Change path')} detail={careerName} onPress={() => router.push('/careers' as never)} />
              : <HeroTile english={en} icon="careers" title={text('اختيار المسار', 'Choose a path')} detail={text('أو اعتماد الأقرب بعد المراجعة', 'Or pick the closest after the review')} onPress={() => router.push('/careers' as never)} />}
          </HeroTiles>
        </GreenHero> : null}

        {screenState === 'S0' ? <GreenHero>
          <HeroTiles english={en}>
            <HeroTile english={en} icon="upload" title={text('رفع السيرة أو تحديد المهارات', 'Upload a CV or pick skills')} detail={text('نطلّع المهارات منها، أو اختيارها يدويًا', 'We pull skills from it, or you pick them')} onPress={() => router.push('/upload-cv' as never)} />
            <HeroTile english={en} icon="careers" title={text('اختيار المسار', 'Choose a path')} detail={text('الوظيفة المستهدفة، ونوريك مهاراتها', 'The job you aim for, with its skills')} onPress={() => router.push('/careers' as never)} />
          </HeroTiles>
          <HeroRow english={en} icon="upload" label={text('المسار مو واضح؟ من السيرة نقترح عليك الأنسب', 'Not sure about a path? We suggest one from your CV')} onPress={() => router.push('/upload-cv' as never)} />
        </GreenHero> : null}

        {screenState === 'S1' ? <>
          {topPaths.length ? <GreenHero>
            <HeroHead english={en} label={hasCv ? text('أقرب المسارات لسيرتك', 'Closest paths to your CV') : text('أقرب المسارات لمهاراتك', 'Closest paths to your skills')} />
            {topPaths.map((match, index) => <HeroPathRow key={match.career_id} english={en} top={index === 0} topLabel={text('الأقرب', 'Closest')}
              title={en ? match.title : pathCareerTitle(match.career_id) ?? match.title} score={match.score}
              onPress={() => router.push({ pathname: '/career', params: { id: match.career_id } } as never)} />)}
            {goalError ? <Text accessibilityRole="alert" style={[styles.heroError, en && styles.ltr]}>{goalError}</Text> : null}
            <View style={[styles.heroActions, en && styles.rowLtr]}>
              <View style={styles.heroActionMain}><HeroButton label={goalSaving ? text('جارٍ الحفظ…', 'Saving…') : text(`اعتماد ${en ? topPaths[0].title : pathCareerTitle(topPaths[0].career_id) ?? topPaths[0].title}`, `Choose ${topPaths[0].title}`)} disabled={goalSaving} onPress={() => void adoptPath(topPaths[0].career_id)} /></View>
              <View style={styles.heroActionSide}><HeroRow english={en} icon="careers" label={text('كل المسارات', 'All paths')} onPress={() => router.push('/careers' as never)} /></View>
            </View>
          </GreenHero> : null}
        </> : null}

        {screenState === 'S2' ? <>
          <GreenHero>
            <HeroHeading english={en} title={text('نحسب جاهزيتك من مهاراتك', 'Readiness comes from your skills')} body={text('أي وحدة منهم تكفي.', 'Either one is enough.')} />
            <HeroTiles english={en}>
              <HeroTile english={en} icon="upload" title={text('رفع السيرة', 'Upload a CV')} detail={text('نطلّع المهارات منها تلقائيًا', 'We pull the skills from it')} onPress={() => router.push('/upload-cv' as never)} />
              <HeroTile english={en} icon="skills" primary={manualSkillsOpen} title={text('تحديد المهارات يدويًا', 'Pick skills manually')} detail={text('اختيار سريع من مهارات المسار', 'A quick pick from the path skills')} onPress={() => setManualSkillsOpen(value => !value)} />
            </HeroTiles>
            <HeroRow english={en} icon="careers" label={text('تغيير المسار', 'Change path')} side={careerName} onPress={() => router.push('/careers' as never)} />
          </GreenHero>
          {manualSkillsOpen ? <PlainCard>
            <Text style={[styles.eyebrowSmall, en && styles.ltr]}>{careerName}</Text>
            <Text style={[styles.cardHeading, en && styles.ltr]}>{text('أي مهارات منها عندك؟', 'Which of these skills do you have?')}</Text>
            <Text style={[styles.lessonMeta, en && styles.ltr]}>{text('اختيار الموجود عندك يحسب الجاهزية فورًا.', 'Pick what you have and readiness is calculated right away.')}</Text>
            <ChoiceChips english={en} options={goalCoreSkills.map(skill => ({ key: skill.skill_id, label: en ? skill.name : skill.nameAr, selected: pickedSkills.includes(skill.skill_id), onPress: () => setPickedSkills(list => list.includes(skill.skill_id) ? list.filter(id => id !== skill.skill_id) : [...list, skill.skill_id]) }))} />
            <InfoBox english={en} tone={pickedSkills.length ? 'mint' : 'soft'} text={pickedSkills.length
              ? text(`المختار ${pickedSkills.length} من ${goalCoreSkills.length} · المهارات تعطيك ${Math.round(50 * pickedSkills.length / Math.max(1, goalCoreSkills.length))} من 50 نقطة جاهزية`, `${pickedSkills.length} of ${goalCoreSkills.length} selected · ${Math.round(50 * pickedSkills.length / Math.max(1, goalCoreSkills.length))} of 50 readiness points`)
              : text('ولا وحدة؟ عادي، الخطة تبدأ من الأساس.', 'None yet? That is fine, the plan starts from the basics.')} />
            {skillSaveError ? <Text accessibilityRole="alert" style={[styles.error, en && styles.ltr]}>{skillSaveError}</Text> : null}
            <Pressable accessibilityRole="button" disabled={savingSkills || !pickedSkills.length} onPress={() => void savePickedSkills()} style={({ pressed }) => [styles.primaryButton, (savingSkills || !pickedSkills.length) && styles.disabled, pressed && ui.pressed]}>
              <Text style={styles.primaryButtonText}>{savingSkills ? text('جارٍ الحفظ…', 'Saving…') : text('حفظ المهارات', 'Save skills')}</Text>
            </Pressable>
          </PlainCard> : null}
        </> : null}

        {screenState === 'S3' ? <GreenHero>
          <HeroHeading english={en} title={text('باقي اختيار المهارات', 'Pick your skills next')} body={text('من «المسارات» تنقي المهارات اللي تبي تتعلمها، وتنضاف لخطتك.', 'In Paths, pick the skills to learn and they join your plan.')} />
          <HeroButton label={text('اختيار المهارات من المسارات', 'Pick skills in Paths')} onPress={() => router.push('/careers' as never)} />
        </GreenHero> : null}

        {screenState === 'S4' && nextStep ? <GreenHero>
          <HeroHead english={en} label={text(`خطوة اليوم · ${nextStep.name}`, `Today's step · ${nextStep.name}`)} chip={text(`${planPercent}٪ من الخطة`, `${planPercent}% of the plan`)} />
          <HeroHeading english={en} title={text(`الخطوة ${nextStep.index + 1} من ${nextStep.total}: ${nextStep.step}`, `Step ${nextStep.index + 1} of ${nextStep.total}: ${nextStep.step}`)} body={nextStep.resource ? `${nextStep.resource.title} · ${nextStep.resource.provider}` : undefined} />
          <HeroTiles english={en}>
            <HeroTile english={en} icon="course" title={text('فتح المصدر', 'Open the resource')} detail={text('تنحسب جلسة اليوم', "Counts as today's session")} disabled={skillLearning.busy} onPress={() => void openNextStep()} />
            <HeroTile english={en} icon="check" primary title={text('تمّت الخطوة', 'Step done')} detail={text('تنحسب في تقدّم الخطة', 'Counts toward plan progress')} disabled={skillLearning.busy} onPress={() => void skillLearning.changeStep(nextStep.id, nextStep.index, true)} />
          </HeroTiles>
          <HeroRow english={en} icon="plan" label={text('الخطة كاملة', 'Full plan')} onPress={() => router.push('/learning-plan' as never)} />
        </GreenHero> : null}

        {screenState === 'S4' && !nextStep && todayResource ? <GreenHero>
          <HeroHead english={en} label={text(`خطوة اليوم · ${todayResource.duration}`, `Today's step · ${lessonDurationsEn[todayResource.duration] ?? todayResource.duration}`)} chip={text(`${planPercent}٪ من الخطة`, `${planPercent}% of the plan`)} />
          <HeroHeading english={en} title={learningResourceTitle(todayResource, en)} body={en ? todayResource.provider.replace(' على Coursera', ' · Coursera') : todayResource.provider} />
          <HeroTiles english={en}>
            <HeroTile english={en} icon="course" title={text('فتح المصدر', 'Open the resource')} detail={text('الدرس وروابطه', 'The lesson and its links')} onPress={() => openResource(todayResource.id)} />
            <HeroTile english={en} icon="check" primary title={text('تمّت المهمة', 'Mark as done')} detail={text('تنحسب في جاهزيتك', 'Counts toward readiness')} disabled={progress.busy} onPress={() => void progress.change(todayResource.id, true)} />
          </HeroTiles>
          <HeroRow english={en} icon="plan" label={text('الخطة كاملة', 'Full plan')} onPress={() => router.push('/learning-plan' as never)} />
        </GreenHero> : null}

        {screenState === 'S5' || (screenState === 'S4' && !nextStep && !todayResource) ? <GreenHero>
          <HeroHead english={en} label={text('متابعة من آخر نقطة', 'Pick up where you left off')} chip={text(`${planPercent}٪ من الخطة`, `${planPercent}% of the plan`)} />
          <HeroHeading english={en} title={text('جلسة اليوم', "Today's session")} />
          {incompleteResources.slice(0, 2).map(resource => <HeroRow key={resource.id} english={en} icon="course" label={learningResourceTitle(resource, en)} side={en ? lessonDurationsEn[resource.duration] ?? resource.duration : resource.duration} onPress={() => openResource(resource.id)} />)}
          <HeroButton label={text('فتح خطة التعلم', 'Open learning plan')} onPress={() => router.push('/learning-plan' as never)} />
        </GreenHero> : null}

        {screenState === 'S6' ? <GreenHero tone="white">
          <HeroHead english={en} tone="white" label={text('اليوم مو من أيام التعلّم', 'Not one of your study days')} />
          <HeroHeading english={en} tone="white" title={nextStudyName ? text(`يوم راحة، والجلسة الجاية ${nextStudyName}`, `Rest day. Next session: ${nextStudyName}`) : text('يوم راحة', 'Rest day')} body={text('الراحة جزء من الخطة. ولو فيه وقت، هذي خيارات اختيارية:', 'Rest is part of the plan. If there is time, these are optional:')} />
          <HeroTiles english={en}>
            {incompleteResources[0] ? <HeroTile english={en} tone="white" icon="course" title={text('جلسة خفيفة', 'Light session')} detail={text('10 دقائق وتنحسب لك', '10 minutes, and it counts')} onPress={() => openResource(incompleteResources[0].id)} /> : null}
            <HeroTile english={en} tone="white" icon="chat" title={text('تدريب مقابلة', 'Interview practice')} detail={text('أسئلة مسارك', 'Questions for your path')} onPress={() => router.push('/interview' as never)} />
          </HeroTiles>
        </GreenHero> : null}

        {screenState === 'S7' ? <GreenHero>
          <HeroHead english={en} label={daysSinceActivity ? text(`آخر جلسة قبل ${daysSinceActivity} ${daysSinceActivity <= 10 ? 'أيام' : 'يومًا'}`, `Last session ${daysSinceActivity} days ago`) : text('حيّاك من جديد', 'Welcome back')} />
          <HeroHeading english={en} title={text('عادي، كل يوم بداية جديدة.', 'No problem, every day is a fresh start.')} body={text('كيف نكمل؟ التقدم محفوظ.', 'How shall we continue? Your progress is saved.')} />
          <HeroTiles english={en}>
            <HeroTile english={en} icon="plan" title={text('تعديل الساعات والأيام', 'Adjust hours and days')} detail={text('الخطة تتوزع من جديد', 'The plan is spread again')} onPress={() => router.push({ pathname: '/roadmap', params: { id: selectedCareerId ?? undefined } } as never)} />
            {comebackResource ? <HeroTile english={en} icon="course" primary title={text('جلسة 10 دقائق', '10-minute session')} detail={learningResourceTitle(comebackResource, en)} onPress={() => openResource(comebackResource.id)} /> : null}
          </HeroTiles>
          <HeroRow english={en} icon="bell" label={text('التذكير', 'Reminder')} side={text('الإعدادات', 'Settings')} onPress={() => router.push('/settings' as never)} />
        </GreenHero> : null}

        {screenState === 'C1' && finishedSkillName ? <GreenHero>
          <HeroHead english={en} label={text('مهارة كاملة خلصت', 'A whole skill is done')} chip={readiness?.score !== null && readiness?.score !== undefined ? text(`الجاهزية ${readiness.score}٪`, `Readiness ${readiness.score}%`) : undefined} />
          <HeroHeading english={en} title={text(`${finishedSkillName} ✓ مكتملة`, `${finishedSkillName} ✓ complete`)} />
          <HeroTiles english={en}>
            <HeroTile english={en} icon="upload" title={text('تحديث السيرة', 'Update the CV')} detail={text('إضافة المهارة للسيرة', 'Add the skill to the CV')} onPress={() => router.push('/upload-cv' as never)} />
            <HeroTile english={en} icon="chat" title={text('تدريب مقابلة', 'Interview practice')} detail={text('أسئلة مسارك', 'Questions for your path')} onPress={() => router.push('/interview' as never)} />
          </HeroTiles>
          {incompleteResources[0] ? <HeroButton label={text('بدء الخطوة الجاية', 'Start the next step')} onPress={() => openResource(incompleteResources[0].id)} /> : null}
        </GreenHero> : null}

        {screenState === 'C1' && !finishedSkillName ? <GreenHero>
          <View style={[styles.doneBar, en && styles.rowLtr]}>
            <Text style={[styles.doneText, en && styles.ltr]}>{completedTodayCount > 1 ? text(`✓ جلسة اليوم تمّت · ${completedTodayCount} موارد`, `✓ Today's session done · ${completedTodayCount} resources`) : text('✓ جلسة اليوم تمّت', "✓ Today's session is done")}</Text>
            {lastTodayResourceId ? <Pressable accessibilityRole="button" disabled={progress.busy} onPress={() => void progress.change(lastTodayResourceId, false)}><Text style={styles.undoText}>{text('تراجع', 'Undo')}</Text></Pressable> : null}
          </View>
          <HeroHead english={en} label={nextStudyName ? text(`الجلسة الجاية ${nextStudyName}`, `Next session ${nextStudyName}`) : text('الخطوة الجاية', 'Next step')} chip={studyDays.length ? text(`${weekDoneStudyDays} من ${studyDays.length} هذا الأسبوع`, `${weekDoneStudyDays} of ${studyDays.length} this week`) : undefined} />
          {incompleteResources[0] ? <HeroHeading english={en} title={learningResourceTitle(incompleteResources[0], en)} /> : null}
          <HeroTiles english={en}>
            {incompleteResources[0] ? <HeroTile english={en} icon="course" title={text('البدء الحين', 'Start now')} detail={text('قبل موعدها، لو فيه وقت', 'Ahead of time, if there is time')} onPress={() => openResource(incompleteResources[0].id)} /> : null}
            <HeroTile english={en} icon="chat" title={text('تدريب مقابلة', 'Interview practice')} detail={text('أسئلة مسارك', 'Questions for your path')} onPress={() => router.push('/interview' as never)} />
          </HeroTiles>
        </GreenHero> : null}

        {screenState === 'C2' ? <>
          <GreenHero>
            <HeroHead english={en} label={text('الخطة مكتملة 100٪', 'Plan complete 100%')} chip={readiness?.score !== null && readiness?.score !== undefined ? text(`الجاهزية ${readiness.score}٪`, `Readiness ${readiness.score}%`) : undefined} />
            <HeroHeading english={en} title={text(`خطة ${careerName} اكتملت`, `Your ${careerName} plan is complete`)} body={text('الخطوة الجاية: تحديث السيرة والتقديم.', 'Next: update the CV and apply.')} />
            <HeroTiles english={en}>
              <HeroTile english={en} icon="careers" primary title={text('الوظائف المناسبة', 'Matching jobs')} detail={text('وظائف تناسب ملفك', 'Jobs that fit your profile')} onPress={() => router.push('/jobs' as never)} />
              <HeroTile english={en} icon="upload" title={text('تحديث السيرة', 'Update the CV')} detail={text('إضافة المهارات الجديدة', 'Add the new skills')} onPress={() => router.push('/upload-cv' as never)} />
            </HeroTiles>
            <HeroRow english={en} icon="activity" label={text('مستوى متقدم أو مسار جديد', 'An advanced level or a new path')} onPress={() => router.push('/careers' as never)} />
          </GreenHero>
        </> : null}

        {readinessCard}

        {weekCard}

        <ToolTiles english={en} title={text('أدوات إضافية', 'More tools')} tools={homeTools} />
        <MarketTip english={en} label={text('من سوق العمل', 'From the job market')} text={goalId ? text(`المهارات المطلوبة في إعلانات ${careerName}`, `Skills asked for in ${careerName} job ads`) : text('أكثر المسارات طلبًا هذا الشهر', 'The most requested paths this month')} onPress={() => router.push('/market' as never)} />
      </>}
    </ScrollView>
  </SafeAreaView>;
}

function LoadingDashboard({ english }: { english: boolean }) {
  return <View accessibilityLabel={english ? 'Loading your dashboard' : 'جارٍ تحميل الصفحة الرئيسية'}>
    <View style={styles.loadingJourney}>
      <ActivityIndicator color={colors.primary} />
      <View style={styles.loadingCopy}>
        <View style={styles.skeletonLine} />
        <View style={[styles.skeletonLine, styles.skeletonShort]} />
      </View>
    </View>
    <View style={styles.loadingCard}>
      <View style={styles.skeletonCircle} />
      <View style={styles.loadingCopy}>
        <View style={styles.skeletonLine} />
        <View style={[styles.skeletonLine, styles.skeletonShort]} />
        <View style={styles.skeletonLine} />
      </View>
    </View>
  </View>;
}

const styles = createAdaptiveStyles(() => ({
  heroError: { color: '#FFD9D2', fontSize: 13, lineHeight: 20, textAlign: 'right' },
  heroActions: { flexDirection: 'row-reverse', gap: 10, alignItems: 'stretch' },
  heroActionMain: { flex: 2 },
  heroActionSide: { flex: 1 },
  doneBar: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', gap: 10, backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10 },
  doneText: { flex: 1, color: '#FFFFFF', fontSize: 13, fontWeight: '700', textAlign: 'right' },
  undoText: { color: '#FFFFFF', fontSize: 12, textDecorationLine: 'underline', paddingVertical: 4 },
  content: { width: '100%', maxWidth: 460, alignSelf: 'center', paddingHorizontal: 18, paddingTop: 10, paddingBottom: 28, gap: 14 },
  header: { flexDirection: 'row-reverse', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginTop: 4 },
  headerCopy: { flex: 1, gap: 4 },
  brand: { color: colors.primary, fontSize: 12, fontWeight: '700', letterSpacing: 3, textAlign: 'right' },
  settingsButton: { width: 42, height: 42, borderRadius: 14, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
  intro: { gap: 3, marginTop: 4, marginBottom: 2, alignItems: 'flex-end' },
  eyebrow: { color: colors.primary, fontSize: 11, lineHeight: 17, fontWeight: '600', textAlign: 'right' },
  greeting: { color: colors.ink, fontSize: 24, lineHeight: 32, fontWeight: '800', textAlign: 'right' },
  subGreeting: { color: colors.muted, fontSize: 13, lineHeight: 20, textAlign: 'right' },
  primaryButton: { minHeight: 48, borderRadius: 14, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 15 },
  primaryButtonText: { color: colors.onPrimary, fontSize: 14, lineHeight: 20, fontWeight: '700', textAlign: 'center' },
  secondaryButton: { minHeight: 44, borderRadius: 14, borderWidth: 1, borderColor: colors.primary, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 15 },
  secondaryButtonText: { color: colors.primary, fontSize: 13, lineHeight: 19, fontWeight: '700', textAlign: 'center' },
  lessonMeta: { color: colors.muted, fontSize: 10, lineHeight: 15, textAlign: 'right' },
  syncBanner: { backgroundColor: colors.warningSurface, borderColor: colors.warningBorder, borderWidth: 1, borderRadius: 13, padding: 10, flexDirection: 'row-reverse', alignItems: 'center', gap: 8 },
  retryButton: { borderWidth: 1, borderColor: colors.gold, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 5 },
  retryText: { color: colors.gold, fontSize: 11, fontWeight: '700' },
  cvNote: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8, backgroundColor: colors.mint, borderRadius: 13, padding: 11 },
  cvNoteText: { flex: 1, color: colors.ink, fontSize: 12, lineHeight: 18, textAlign: 'right' },
  cvNoteAction: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  syncText: { flex: 1, color: colors.ink, fontSize: 11, lineHeight: 17, textAlign: 'right' },
  errorBanner: { backgroundColor: colors.errorSurface, borderColor: colors.errorBorder, borderWidth: 1, borderRadius: 13, padding: 10 },
  error: { color: colors.error, fontSize: 12, lineHeight: 18, textAlign: 'right' },
  loadingJourney: { minHeight: 124, backgroundColor: colors.mint, borderRadius: 20, padding: 16, flexDirection: 'row-reverse', alignItems: 'center', gap: 14 },
  loadingCard: { minHeight: 130, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 19, padding: 16, flexDirection: 'row-reverse', alignItems: 'center', gap: 14, marginTop: 12 },
  loadingCopy: { flex: 1, gap: 10 },
  skeletonLine: { height: 12, borderRadius: 8, backgroundColor: colors.track },
  skeletonShort: { width: '58%', alignSelf: 'flex-end' },
  skeletonCircle: { width: 62, height: 62, borderRadius: 31, backgroundColor: colors.mint },
  ltr: { textAlign: 'left', writingDirection: 'ltr' },
  rowLtr: { flexDirection: 'row' },
  sectionRow: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  sectionTitleSmall: { color: colors.ink, fontSize: 15, lineHeight: 21, fontWeight: '800', textAlign: 'right' },
  sectionLink: { color: colors.primary, fontSize: 12, lineHeight: 18, fontWeight: '700' },
  centerNote: { color: colors.muted, fontSize: 11, lineHeight: 17, textAlign: 'center' },
  eyebrowSmall: { color: colors.primary, fontSize: 11, lineHeight: 16, fontWeight: '700', textAlign: 'right' },
  cardHeading: { color: colors.ink, fontSize: 17, lineHeight: 24, fontWeight: '800', textAlign: 'right' },
  disabled: { opacity: 0.5 },
  hoursRow: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8 },
  hourChip: { minHeight: 40, minWidth: 58, flexGrow: 1, borderRadius: 12, borderWidth: 1, borderColor: colors.contrastOnPanel, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10, opacity: 0.85 },
  hourChipOn: { backgroundColor: colors.contrastAccent, borderColor: colors.contrastAccent, opacity: 1 },
  hourChipText: { color: colors.contrastOnPanel, fontSize: 13, lineHeight: 19, fontWeight: '700' },
  hourChipTextOn: { color: colors.contrastPanel },
  heroInfo: { borderRadius: 12, padding: 10, backgroundColor: 'rgba(255,255,255,0.1)' },
  heroInfoText: { color: colors.contrastOnPanel, fontSize: 12, lineHeight: 19, textAlign: 'right' },
  softChip: { minHeight: 40, flexGrow: 1, borderRadius: 12, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  softChipText: { color: colors.primary, fontSize: 12, lineHeight: 18, fontWeight: '700' },
}));
