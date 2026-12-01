import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DisclosureCard } from '../components/disclosure-card';
import { MasarakIcon } from '../components/masarak-icon';
import { colors, createAdaptiveStyles, ui } from '../constants/design';
import { useAppPreferences } from '../contexts/app-preferences-context';
import { jobPathById, jobPaths } from '../constants/job-paths';
import { requirementsForCareerPath } from '../constants/job-path-requirements';
import { getLearningResources, learningResourceTitle } from '../constants/learning-resources';
import { getLearningSteps, getLearningStepsEnglish } from '../constants/learning-steps';
import dataset from '../masarak_dataset.json';
import { useLearningPlan } from '../hooks/use-learning-plan';
import { useLearningProgress } from '../hooks/use-learning-progress';
import { useLearningResources } from '../hooks/use-learning-resources';
import { usePersonalProfile } from '../hooks/use-personal-profile';
import { useSkillProfile } from '../hooks/use-skill-profile';
import { getCareerMatches } from '../utils/career-matching';
import { careerTitles } from '../utils/career-matches';
import { displaySkillName } from '../utils/skill-labels';

const ROADMAP_SKILLS = 6;

export default function RoadmapScreen() {
  useLearningResources();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const requestedId = Array.isArray(params.id) ? params.id[0] : params.id;
  const { language } = useAppPreferences();
  const en = language === 'en';
  const t = (ar: string, english: string) => en ? english : ar;
  const skillState = useSkillProfile();
  const personalState = usePersonalProfile();
  const learning = useLearningPlan();
  const progress = useLearningProgress();
  const matches = getCareerMatches({ skillProfile: skillState.profile, personal: personalState.personal });
  const career = jobPathById(requestedId)
    ?? jobPaths.find(path => path.baseCareerId === requestedId)
    ?? jobPathById(personalState.personal?.careerGoal)
    ?? jobPaths.find(path => path.baseCareerId === personalState.personal?.careerGoal)
    ?? jobPathById(matches[0]?.career_id)
    ?? jobPaths.find(path => path.baseCareerId === matches[0]?.career_id)
    ?? jobPaths[0]
    ?? null;
  const coreSkills = career
    ? requirementsForCareerPath(career.id)
      .filter(item => item.priority === 'core')
      .sort((a, b) => ('priority_rank' in a ? a.priority_rank : 99) - ('priority_rank' in b ? b.priority_rank : 99))
      .slice(0, ROADMAP_SKILLS)
    : [];
  const usedResourceIds = new Set<string>();
  const skillResources = coreSkills.map(skill => {
    const resource = getLearningResources(skill.skill_id).find(item => !usedResourceIds.has(item.id)) ?? null;
    if (resource) usedResourceIds.add(resource.id);
    return resource;
  });
  const availableResources = skillResources.filter((resource): resource is NonNullable<typeof resource> => Boolean(resource));
  const completedResources = availableResources.filter(resource => Boolean(progress.progress[resource.id])).length;
  const nextSkillIndex = coreSkills.findIndex((skill, index) => {
    const resource = skillResources[index];
    return Boolean(resource && !progress.progress[resource.id]);
  });
  const title = career ? (en ? career.title : careerTitles[career.id] ?? career.title) : '';
  const nextResource = nextSkillIndex >= 0 ? skillResources[nextSkillIndex] : null;

  return <SafeAreaView edges={['top', 'left', 'right']} style={ui.screen}>
    <ScrollView contentContainerStyle={styles.content}>
      <View style={[styles.topBar, en && styles.rowLtr]}>
        <Pressable accessibilityRole="button" onPress={() => router.canGoBack() ? router.back() : router.replace('/home')} style={[styles.backButton, en && styles.rowLtr]}>
          <MasarakIcon name="arrow" size={19} color={colors.ink} />
          <Text style={[styles.topBarTitle, en && styles.ltr]}>{t('خارطة التعلم', 'Your learning roadmap')}</Text>
        </Pressable>
        <Text style={styles.more}>···</Text>
      </View>

      <Text style={[styles.pageTitle, en && styles.ltr]}>{t('مهارات أساسية. اتجاه أوضح.', 'Core skills. One clearer direction.')}</Text>
      <Text style={[ui.text, en && styles.ltr]}>{title} · {t('وتيرة مرنة · تعلّمي بالوقت المناسب لك', 'Flexible pace · learn on your schedule')}</Text>

      {!skillState.ready || !personalState.ready || !learning.ready || !progress.ready ? <View style={ui.card}><Text style={[ui.text, en && styles.ltr]}>{t('جارٍ تجهيز خطتك من ملفك…', 'Building your plan from your profile…')}</Text></View> : null}
      {skillState.error || personalState.error || learning.error || progress.error ? <View style={styles.errorBox}>
        <Text accessibilityRole="alert" style={[styles.errorText, en && styles.ltr]}>{skillState.error || personalState.error || learning.error || progress.error}</Text>
        {learning.error ? <Pressable accessibilityRole="button" onPress={() => void learning.reload()}><Text style={[ui.link, en && styles.ltr]}>{t('إعادة تحميل الخطة', 'Reload plan')}</Text></Pressable> : null}
      </View> : null}

      {coreSkills.length ? <>
        <View style={styles.overallProgress}>
          <View style={[styles.progressTop, en && styles.rowLtr]}>
            <View style={[styles.progressCopy, en && styles.progressCopyLtr]}>
              <Text style={[styles.progressTitle, en && styles.ltr]}>{t(`${completedResources} من ${availableResources.length} موارد تعليمية مكتملة`, `${completedResources} of ${availableResources.length} learning resources complete`)}</Text>
              <Pressable accessibilityRole="button" onPress={() => router.push('/learning-plan' as never)}><Text style={[styles.progressText, en && styles.ltr]}>{t('تعديل وتيرة الخطة', 'Adjust pace')}</Text></Pressable>
            </View>
          </View>
          <View style={styles.track}><View style={[styles.fill, { width: `${availableResources.length ? Math.round(completedResources * 100 / availableResources.length) : 0}%` }]} /></View>
        </View>

        {coreSkills.map((skill, index) => {
          const resource = skillResources[index];
          const skillData = dataset.skills.find(item => item.skill_id === skill.skill_id);
          const completed = Boolean(resource && progress.progress[resource.id]);
          const isNext = index === nextSkillIndex;
          const skillName = en ? skill.name : displaySkillName(skill.name);
          const cardTitle = skill.skill_id === 'T0644' && resource?.id === 'coursera-ibm-intro-software-engineering'
            ? learningResourceTitle(resource, en)
            : skillName;
          const status = completed ? t('مكتمل المورد', 'Resource complete') : isNext ? t('الخطوة التالية', 'Next step') : t('لم يبدأ', 'Not started');
          return <DisclosureCard key={skill.skill_id} title={cardTitle} subtitle={t('مهارة أساسية', 'Core skill')} summary={`${status}${learning.plan.includes(skill.skill_id) ? ` · ${t('مضافة إلى خطتك', 'In your plan')}` : ''}`} status={`${completed ? '✓ ' : ''}${String(index + 1).padStart(2, '0')}`} statusTone={completed ? 'success' : 'neutral'} defaultExpanded={false}>
              <View style={styles.skillDetails}>
                <Text style={[styles.skillDescription, en && styles.ltr]}>{skill.skill_id === 'T0644'
                  ? t('أساسيات كتابة البرامج وفهم مبادئ هندسة البرمجيات لبناء تطبيقات قابلة للاختبار والتطوير.', 'Apply programming fundamentals and software engineering principles to build software that can be tested and improved.')
                  : skillData?.description ?? t('مهارة أساسية مرتبطة بالمسار.', 'A core skill for this career path.')}</Text>
                <Text style={[styles.detailHeading, en && styles.ltr]}>{t('خطوات التعلم', 'Learning steps')}</Text>
                {(en ? getLearningStepsEnglish(skill.name) : getLearningSteps(skill.name)).map((step, stepIndex) => <View key={stepIndex} style={[styles.stepRow, en && styles.rowLtr]}>
                  <Text style={styles.stepIndex}>{stepIndex + 1}</Text>
                  <Text style={[styles.stepText, en && styles.ltr]}>{step}</Text>
                </View>)}
                {resource ? <>
                  <View style={styles.resourceInfo}>
                    <Text style={[styles.detailHeading, en && styles.ltr]}>{resource.title}</Text>
                    <Text style={[styles.resourceMeta, en && styles.ltr]}>{resource.provider} · {resource.level} · {resource.duration}</Text>
                    <Text style={[styles.resourceMeta, en && styles.ltr]}>{t('اللغة وطريقة الوصول', 'Language & access')}: {resource.language} · {resource.access}</Text>
                  </View>
                  <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/course-details', params: { id: resource.id, nextId: skillResources[index + 1]?.id, nextNextId: skillResources[index + 2]?.id, careerId: career?.id } } as never)} style={styles.courseButton}>
                    <Text style={styles.courseButtonText}>{completed ? t('مراجعة المورد والتقدم', 'Review resource and progress') : t('افتح المورد التعليمي', 'Open learning resource')}  →</Text>
                  </Pressable>
                </> : <Text style={[styles.note, en && styles.ltr]}>{t('طبّقي الخطوات على مشروع أو تمرين صغير، ثم حدّثي ملفك بعد توفر دليل على المهارة.', 'Practice with a small project, then update your profile when you have evidence for this skill.')}</Text>}
                <Pressable accessibilityRole="button" accessibilityState={{ disabled: !learning.ready || learning.busy, checked: learning.plan.includes(skill.skill_id) }} disabled={!learning.ready || learning.busy} style={[styles.planButton, learning.plan.includes(skill.skill_id) && styles.planButtonAdded]} onPress={() => void learning.change(skill.skill_id, !learning.plan.includes(skill.skill_id))}>
                  <Text style={styles.planButtonText}>{learning.plan.includes(skill.skill_id) ? `✓ ${t('مضافة إلى خطتي — إزالة', 'Added to My Plan — remove')}` : `＋ ${t('أضيفي المهارة إلى خطتي', 'Add skill to My Learning Plan')}`}</Text>
                </Pressable>
              </View>
          </DisclosureCard>;
        })}

        <Pressable accessibilityRole="button" style={styles.continueButton} onPress={() => {
          if (nextResource) router.push({ pathname: '/course-details', params: { id: nextResource.id, nextId: skillResources[nextSkillIndex + 1]?.id, nextNextId: skillResources[nextSkillIndex + 2]?.id, careerId: career?.id } } as never);
          else router.push('/learning-plan' as never);
        }}>
          <Text style={styles.continueButtonText}>{nextResource ? `${t('متابعة التعلم', 'Continue learning')} · ${learningResourceTitle(nextResource, en)}` : t('مراجعة خطة التعلم', 'Review learning plan')}  →</Text>
        </Pressable>
      </> : <View style={ui.card}>
        <Text style={[ui.heading, en && styles.ltr]}>{t('لم نتمكن من تكوين خارطة لهذا المسار', 'Could not build a roadmap for this path')}</Text>
        <Text style={[ui.text, en && styles.ltr]}>{t('اختاري مسارًا مهنيًا أولًا أو أعيدي تحميل ملفك.', 'Choose a career path first or reload your profile.')}</Text>
        <Pressable accessibilityRole="button" style={ui.button} onPress={() => router.push('/careers' as never)}><Text style={ui.buttonText}>{t('استكشاف المسارات', 'Explore career paths')}</Text></Pressable>
      </View>}
    </ScrollView>
  </SafeAreaView>;
}

const styles = createAdaptiveStyles(() => ({
  content: { width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 18, paddingTop: 10, paddingBottom: 46, gap: 13 },
  topBar: { minHeight: 46, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between' },
  backButton: { minHeight: 44, flexDirection: 'row-reverse', alignItems: 'center', gap: 10 },
  topBarTitle: { color: colors.ink, fontSize: 17, fontWeight: '700' },
  more: { minWidth: 32, color: colors.muted, fontSize: 24, lineHeight: 28, textAlign: 'left' },
  pageTitle: { color: colors.navy, fontSize: 27, lineHeight: 34, fontWeight: '800', textAlign: 'right', marginTop: 3 },
  overallProgress: { gap: 8 },
  progressTop: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  progressCopy: { flex: 1, flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  progressCopyLtr: { flexDirection: 'row' },
  progressTitle: { color: colors.primary, fontSize: 13, lineHeight: 20, fontWeight: '700', textAlign: 'right' },
  progressText: { color: colors.muted, fontSize: 12, lineHeight: 19, textAlign: 'right' },
  track: { height: 8, borderRadius: 999, backgroundColor: colors.track, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 999, backgroundColor: colors.contrastAccent },
  skillDetails: { gap: 10 },
  skillDescription: { color: colors.ink, fontSize: 14, lineHeight: 22, textAlign: 'right' },
  detailHeading: { color: colors.ink, fontSize: 14, lineHeight: 20, fontWeight: '700', textAlign: 'right' },
  stepRow: { flexDirection: 'row-reverse', alignItems: 'flex-start', gap: 10 },
  stepIndex: { width: 22, height: 22, borderRadius: 11, overflow: 'hidden', backgroundColor: colors.mint, color: colors.primary, fontSize: 12, lineHeight: 22, textAlign: 'center', fontWeight: '800' },
  stepText: { flex: 1, color: colors.muted, fontSize: 13, lineHeight: 21, textAlign: 'right' },
  resourceInfo: { backgroundColor: colors.soft, borderRadius: 13, padding: 12, gap: 5 },
  resourceMeta: { color: colors.muted, fontSize: 11, lineHeight: 18, textAlign: 'right' },
  courseButton: { minHeight: 48, borderRadius: 13, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 12 },
  courseButtonText: { color: colors.onPrimary, fontSize: 14, fontWeight: '700', textAlign: 'center' },
  planButton: { minHeight: 44, borderWidth: 1, borderColor: colors.primary, borderRadius: 12, justifyContent: 'center', padding: 10 },
  planButtonAdded: { backgroundColor: colors.mint },
  planButtonText: { color: colors.primary, fontSize: 13, lineHeight: 19, fontWeight: '700', textAlign: 'center' },
  footerNote: { flexDirection: 'row-reverse', alignItems: 'flex-start', gap: 10, backgroundColor: colors.mint, borderRadius: 15, padding: 13 },
  note: { flex: 1, color: colors.muted, fontSize: 12, lineHeight: 20, textAlign: 'right' },
  continueButton: { minHeight: 66, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: colors.primary, borderRadius: 18, backgroundColor: colors.primary, paddingHorizontal: 16 },
  continueButtonText: { color: colors.onPrimary, fontSize: 17, lineHeight: 24, fontWeight: '700', textAlign: 'center' },
  errorBox: { borderRadius: 14, borderWidth: 1, borderColor: colors.errorBorder, backgroundColor: colors.errorSurface, padding: 13, gap: 4 },
  errorText: { color: colors.error, fontSize: 13, lineHeight: 20, textAlign: 'right' },
  rowLtr: { flexDirection: 'row' },
  ltr: { textAlign: 'left', writingDirection: 'ltr' },
}));
