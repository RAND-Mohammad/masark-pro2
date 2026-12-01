import { useRouter } from 'expo-router';
import { Alert, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, createAdaptiveStyles } from '../constants/design';
import { useAppPreferences } from '../contexts/app-preferences-context';
import { useLearningPlan } from '../hooks/use-learning-plan';
import { useLearningProgress } from '../hooks/use-learning-progress';
import { useSkillLearningProgress } from '../hooks/use-skill-learning-progress';
import { getLearningSteps, getLearningStepsEnglish } from '../constants/learning-steps';
import { getLearningResources, learningResourceTitle } from '../constants/learning-resources';
import { displaySkillName } from '../utils/skill-labels';
import { DisclosureCard } from '../components/disclosure-card';
import dataset from '../masarak_dataset.json';

export default function LearningPlanScreen() {
  const router = useRouter();
  const { language } = useAppPreferences();
  const en = language === 'en';
  const t = (ar: string, english: string) => en ? english : ar;
  const learning = useLearningPlan({ cleanLegacyNetworkingPlan: true });
  const courseProgress = useLearningProgress();
  const skillLearning = useSkillLearningProgress();
  const skills = learning.plan.flatMap(id => {
    const skill = dataset.skills.find(item => item.skill_id === id);
    return skill ? [skill] : [];
  });

  const startSession = async (skillId: string, url: string) => {
    if (!(await skillLearning.recordSession(skillId))) return;
    try { await Linking.openURL(url); }
    catch { Alert.alert(t('تعذر فتح المورد', 'Could not open resource'), t('تحققي من الاتصال ثم حاولي مجددًا.', 'Check your connection and try again.')); }
  };

  return <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
    <ScrollView contentContainerStyle={styles.content}>
      <View style={[styles.header, en && styles.rowLtr]}>
        <Pressable accessibilityRole="button" onPress={() => router.canGoBack() ? router.back() : router.replace('/home')}>
          <Text style={[styles.link, en && styles.ltr]}>{t('العودة', 'Back')}</Text>
        </Pressable>
        <Text style={[styles.title, en && styles.ltr]}>{t('خطة تعلمي', 'My learning plan')}</Text>
      </View>

      <View style={[styles.sectionHeading, en && styles.rowLtr]}>
        <Text style={[styles.heading, en && styles.ltr]}>{t('المهارات المضافة', 'Added skills')}</Text>
        <Text style={styles.count}>{skills.length}</Text>
      </View>

      {learning.error ? <Pressable accessibilityRole="button" onPress={() => void learning.reload()}><Text accessibilityRole="alert" style={[styles.note, styles.error, en && styles.ltr]}>{learning.error} {t('اضغطي لإعادة التحميل.', 'Tap to reload.')}</Text></Pressable> : null}
      {courseProgress.error ? <Pressable accessibilityRole="button" onPress={() => void courseProgress.reload()}><Text accessibilityRole="alert" style={[styles.note, styles.error, en && styles.ltr]}>{courseProgress.error} {t('اضغطي لإعادة التحميل.', 'Tap to reload.')}</Text></Pressable> : null}
      {skillLearning.error ? <Pressable accessibilityRole="button" onPress={() => void skillLearning.reload()}><Text accessibilityRole="alert" style={[styles.note, styles.error, en && styles.ltr]}>{skillLearning.error} {t('اضغطي لإعادة التحميل.', 'Tap to reload.')}</Text></Pressable> : null}

      {!learning.ready ? <Text style={[styles.note, en && styles.ltr]}>{t('جارٍ تحميل المهارات…', 'Loading skills…')}</Text>
        : skills.length === 0 ? <View style={styles.emptyCard}>
          <Text style={[styles.heading, en && styles.ltr]}>{t('ما أضفتِ مهارات للخطة بعد', 'No skills added yet')}</Text>
          <Pressable accessibilityRole="button" onPress={() => router.push('/careers' as never)}><Text style={[styles.link, en && styles.ltr]}>{t('استكشفي المسارات لإضافة مهارة', 'Explore paths to add a skill')}</Text></Pressable>
        </View>
          : skills.map(skill => {
            const resources = getLearningResources(skill.skill_id);
            const steps = en ? getLearningStepsEnglish(skill.name) : getLearningSteps(skill.name);
            const record = skillLearning.progress[skill.skill_id] ?? { completedSteps: [], sessions: [] };
            const checkedSteps = record.completedSteps.filter(index => index < steps.length);
            const nextStepIndex = steps.findIndex((_, index) => !checkedSteps.includes(index));
            const percent = steps.length ? Math.round(100 * checkedSteps.length / steps.length) : 0;
            const lastSession = record.sessions.at(-1);
            return <DisclosureCard key={skill.skill_id}
              title={en ? skill.name : displaySkillName(skill.name)}
              subtitle={`${steps.length} ${t('خطوات تعلم', 'learning steps')}`}
              summary={`${checkedSteps.length}/${steps.length} ${t('خطوات مكتملة', 'steps checked')} · ${record.sessions.length} ${t('جلسات', 'sessions')}`}
              status={t('مضافة', 'Added')} statusTone="success">
              {!skillLearning.ready ? <Text style={[styles.note, en && styles.ltr]}>{t('جارٍ تحميل التقدم…', 'Loading progress…')}</Text> : <>
                <View style={styles.progressCard}>
                  <View style={[styles.progressHeader, en && styles.rowLtr]}>
                    <Text style={[styles.progressLabel, en && styles.ltr]}>{percent}% · {t('تقدم الخطوات', 'step progress')}</Text>
                    <Text style={[styles.note, en && styles.ltr]}>{nextStepIndex < 0 ? t('اكتملت كل الخطوات', 'All steps checked') : `${t(`ابدئي بالخطوة ${nextStepIndex + 1}`, `Start at step ${nextStepIndex + 1}`)} · ${steps.length - checkedSteps.length} ${t('متبقية', 'left')}`}</Text>
                  </View>
                  <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${percent}%` }]} /></View>
                </View>

                <View style={styles.stepsSection}>
                  <Text style={[styles.subheading, en && styles.ltr]}>{t('خطوات التعلم', 'Learning steps')}</Text>
                  {steps.map((step, index) => {
                    const checked = checkedSteps.includes(index);
                    return <Pressable key={index} accessibilityRole="checkbox" accessibilityState={{ checked, disabled: skillLearning.busy }} disabled={skillLearning.busy}
                      onPress={() => void skillLearning.changeStep(skill.skill_id, index, !checked)}
                      style={[styles.stepRow, en && styles.rowLtr, checked && styles.stepRowDone]}>
                      <Text style={[styles.check, checked && styles.checkDone]}>{checked ? '✓' : ''}</Text>
                      <Text style={[styles.stepText, en && styles.ltr]}>{step}</Text>
                    </Pressable>;
                  })}
                </View>

                <View style={[styles.sessionBox, en && styles.rowLtr]}>
                  <View style={styles.sessionCopy}>
                    <Text style={[styles.sessionCount, en && styles.ltr]}>{record.sessions.length} {t('جلسات مسجلة', 'sessions recorded')}</Text>
                    <Text style={[styles.note, en && styles.ltr]}>{lastSession ? t(`آخر جلسة ${new Date(lastSession).toLocaleDateString('ar-SA', { calendar: 'gregory' })}`, `Last session ${new Date(lastSession).toLocaleDateString('en-US', { calendar: 'gregory' })}`) : t('لم تبدئي جلسة بعد', 'No session started yet')}</Text>
                  </View>
                  <Pressable accessibilityRole="button" disabled={skillLearning.busy} onPress={() => void skillLearning.recordSession(skill.skill_id)} style={[styles.sessionButton, skillLearning.busy && styles.disabled]}>
                    <Text style={styles.sessionButtonText}>{skillLearning.busy ? t('جارٍ الحفظ…', 'Saving…') : t('سجلي جلسة', 'Log session')}</Text>
                  </Pressable>
                </View>

                <Text style={[styles.subheading, en && styles.ltr]}>{t('موارد التعلم', 'Learning resources')}</Text>
                {resources.length === 0 ? <Text style={[styles.note, en && styles.ltr]}>{t('لا يوجد مورد مرتبط بهذه المهارة بعد.', 'No resource is linked to this skill yet.')}</Text>
                  : resources.map(resource => {
                    const completed = Boolean(courseProgress.progress[resource.id]);
                    return <View key={resource.id} style={styles.resource}>
                      <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/course-details' as never, params: { id: resource.id } } as never)}>
                        <Text style={[styles.resourceTitle, en && styles.ltr]}>{learningResourceTitle(resource, en)}</Text>
                      </Pressable>
                      <Text style={[styles.resourceMeta, en && styles.ltr]}>{resource.provider} · {resource.level} · {resource.duration}</Text>
                      <Pressable accessibilityRole="link" disabled={skillLearning.busy} onPress={() => void startSession(skill.skill_id, resource.url)} style={[styles.resourceButton, skillLearning.busy && styles.disabled]}>
                        <Text style={[styles.resourceButtonText, en && styles.ltr]}>{t('ابدئي جلسة وافتحي المورد ↗', 'Start a session & open resource ↗')}</Text>
                      </Pressable>
                      <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: completed, disabled: !courseProgress.ready || courseProgress.busy }} disabled={!courseProgress.ready || courseProgress.busy}
                        style={[styles.courseCheck, completed && styles.courseCheckDone]} onPress={() => void courseProgress.change(resource.id, !completed)}>
                        <Text style={styles.courseCheckText}>{completed ? `✓ ${t('الدورة مكتملة', 'Course complete')}` : `□ ${t('علّمي الدورة كمكتملة', 'Mark course complete')}`}</Text>
                      </Pressable>
                    </View>;
                  })}

                <Pressable accessibilityRole="button" disabled={learning.busy} onPress={() => void learning.change(skill.skill_id, false)}>
                  <Text style={[styles.removeLink, en && styles.ltr]}>{learning.busy ? t('جارٍ الحفظ…', 'Saving…') : t('إزالة المهارة من خطتي', 'Remove skill from my plan')}</Text>
                </Pressable>
              </>}
            </DisclosureCard>;
          })}
    </ScrollView>
  </SafeAreaView>;
}

const styles = createAdaptiveStyles(() => ({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 18, paddingTop: 14, paddingBottom: 60, gap: 14 },
  header: { minHeight: 44, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  rowLtr: { flexDirection: 'row' },
  title: { color: colors.primary, fontSize: 27, fontWeight: '700', textAlign: 'right' },
  sectionHeading: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 4 },
  heading: { color: colors.primary, fontSize: 18, lineHeight: 25, fontWeight: '700', textAlign: 'right' },
  count: { minWidth: 34, borderRadius: 999, backgroundColor: colors.mint, color: colors.primary, paddingHorizontal: 10, paddingVertical: 5, fontSize: 13, fontWeight: '700', textAlign: 'center' },
  emptyCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 17, padding: 16, gap: 4 },
  link: { color: colors.primary, fontSize: 15, paddingVertical: 8, textAlign: 'right' },
  note: { color: colors.muted, fontSize: 13, lineHeight: 20, textAlign: 'right' },
  error: { color: colors.error },
  progressCard: { backgroundColor: colors.soft, borderRadius: 13, padding: 12, gap: 9 },
  progressHeader: { gap: 4 },
  progressLabel: { color: colors.primary, fontSize: 14, lineHeight: 20, fontWeight: '700', textAlign: 'right' },
  progressTrack: { height: 9, backgroundColor: colors.track, borderRadius: 999, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: colors.primary, borderRadius: 999 },
  subheading: { color: colors.ink, fontSize: 16, lineHeight: 23, fontWeight: '700', textAlign: 'right', marginTop: 4 },
  stepsSection: { gap: 8 },
  stepRow: { minHeight: 46, flexDirection: 'row-reverse', alignItems: 'center', gap: 10, backgroundColor: colors.background, borderRadius: 12, padding: 11 },
  stepRowDone: { backgroundColor: colors.mint },
  check: { width: 25, height: 25, borderWidth: 1, borderColor: colors.border, borderRadius: 7, backgroundColor: colors.surface, color: colors.primary, textAlign: 'center', textAlignVertical: 'center', fontSize: 16, fontWeight: '800', overflow: 'hidden' },
  checkDone: { borderColor: colors.primary },
  stepText: { flex: 1, color: colors.ink, fontSize: 14, lineHeight: 22, textAlign: 'right' },
  sessionBox: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', gap: 10, backgroundColor: colors.mint, borderRadius: 12, padding: 11 },
  sessionCopy: { flex: 1, gap: 2 },
  sessionCount: { color: colors.primary, fontSize: 13, lineHeight: 19, fontWeight: '700', textAlign: 'right' },
  sessionButton: { minHeight: 38, justifyContent: 'center', borderRadius: 10, backgroundColor: colors.surface, paddingHorizontal: 11 },
  sessionButtonText: { color: colors.primary, fontSize: 12, lineHeight: 17, fontWeight: '700', textAlign: 'center' },
  resource: { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 13, gap: 8 },
  resourceTitle: { color: colors.ink, fontSize: 16, lineHeight: 22, fontWeight: '700', textAlign: 'right' },
  resourceMeta: { color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: 'right' },
  resourceButton: { minHeight: 42, justifyContent: 'center', borderRadius: 11, backgroundColor: colors.primary, paddingHorizontal: 12 },
  resourceButtonText: { color: colors.onPrimary, fontSize: 13, lineHeight: 19, fontWeight: '700', textAlign: 'center' },
  courseCheck: { minHeight: 42, justifyContent: 'center', borderWidth: 1, borderColor: colors.primary, borderRadius: 11, paddingHorizontal: 10 },
  courseCheckDone: { backgroundColor: colors.mint },
  courseCheckText: { color: colors.primary, fontSize: 13, fontWeight: '700', textAlign: 'center' },
  removeLink: { color: colors.error, fontSize: 14, fontWeight: '600', paddingVertical: 7, textAlign: 'right' },
  disabled: { opacity: 0.55 },
  ltr: { textAlign: 'left', writingDirection: 'ltr' },
}));
