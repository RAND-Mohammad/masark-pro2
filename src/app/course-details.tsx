import { useLocalSearchParams, useRouter } from 'expo-router';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { learningResources, learningResourceTitle } from '../constants/learning-resources';
import dataset from '../masarak_dataset.json';
import { useLearningProgress } from '../hooks/use-learning-progress';
import { useLearningResources } from '../hooks/use-learning-resources';
import { useLearningPlan } from '../hooks/use-learning-plan';
import { useSkillLearningProgress } from '../hooks/use-skill-learning-progress';
import { displaySkillName } from '../utils/skill-labels';
import { colors, ui, createAdaptiveStyles} from '../constants/design';
import { useAppPreferences } from '../contexts/app-preferences-context';
import { MasarakIcon } from '../components/masarak-icon';
import { useState } from 'react';

const levelCopy: Record<string, string> = {
  'مبتدئ': 'Beginner',
  'متوسط': 'Intermediate',
  'مبتدئ إلى متوسط': 'Beginner to intermediate',
  'مبتدئ مع متطلبات Python ورياضيات أساسية': 'Beginner; basic Python and math required',
  'من مبتدئ إلى متقدم': 'Beginner to advanced',
};
const durationCopy: Record<string, string> = {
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
const accessCopy: Record<string, string> = {
  'قد يتطلب اشتراكًا للشهادة؛ تحقّق من خيار التدقيق أو المساعدة المالية': 'A subscription may be required for the certificate; check for audit or financial aid options.',
  'قد يتطلب اشتراكًا؛ تحقّق من خيارات المنصة الحالية': 'A subscription may be required; check the provider’s current options.',
  'مجاني بحساب GitHub': 'Free with a GitHub account',
  'تعلم ذاتي مجاني': 'Free, self-paced',
  'مجاني مع شارة إتمام بحسب صفحة المزود': 'Free; a completion badge may be available (check the provider page)',
  'مجاني': 'Free',
  'تعلم ذاتي مجاني؛ الاختبار المهني منفصل ومدفوع': 'Free, self-paced learning; the professional exam is separate and paid.',
  'تعلم ذاتي مجاني؛ بعض التمارين قد تحتاج حسابًا أو موارد سحابية': 'Free, self-paced learning; some exercises may require an account or cloud resources.',
  'تعلم ذاتي مجاني؛ تنفيذ بعض التمارين قد يحتاج بيئة Microsoft': 'Free, self-paced learning; some exercises may require a Microsoft environment.',
  'المحتوى مجاني؛ التمارين العملية قد تحتاج اشتراك Azure، فلا تنشئ موردًا مدفوعًا دون مراجعة': 'The content is free; hands-on exercises may require Azure. Review costs before creating paid resources.',
  'قد يتطلب اشتراكًا للشهادة؛ راجع خيار التجربة أو المساعدة المالية قبل الدفع': 'A subscription may be required for the certificate; check trial or financial aid options before paying.',
};

function localizedProvider(provider: string, en: boolean) {
  return en ? provider.replace(' على Coursera', ' · Coursera') : provider;
}

export default function CourseDetailsScreen() {
  useLearningResources();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string | string[]; nextId?: string | string[]; nextNextId?: string | string[]; careerId?: string | string[]; skillId?: string | string[] }>();
  const value = (item?: string | string[]) => Array.isArray(item) ? item[0] : item;
  const resourceId = value(params.id);
  const nextId = value(params.nextId);
  const nextNextId = value(params.nextNextId);
  const careerId = value(params.careerId);
  const requestedSkillId = value(params.skillId);
  const resource = learningResources.find(item => item.id === resourceId);
  const nextResource = learningResources.find(item => item.id === nextId);
  const progress = useLearningProgress();
  const plan = useLearningPlan();
  const skillProgress = useSkillLearningProgress();
  const [resourceError, setResourceError] = useState('');
  const { language } = useAppPreferences();
  const en = language === 'en';
  const t = (ar: string, english: string) => en ? english : ar;
  const provider = resource ? localizedProvider(resource.provider, en) : '';
  const level = resource ? (en ? levelCopy[resource.level] ?? resource.level : resource.level) : '';
  const duration = resource ? (en ? durationCopy[resource.duration] ?? resource.duration : resource.duration) : '';
  const access = resource ? (en ? accessCopy[resource.access] ?? resource.access : resource.access) : '';
  const completedAt = resource ? progress.progress[resource.id] : undefined;
  const trackingSkillId = requestedSkillId && resource?.skillIds.includes(requestedSkillId)
    ? requestedSkillId
    : resource?.skillIds.find(id => plan.plan.includes(id));
  const skillInPlan = Boolean(trackingSkillId && plan.plan.includes(trackingSkillId));
  const relatedSkills = resource
    ? resource.skillIds.flatMap(id => {
      const skill = dataset.skills.find(item => item.skill_id === id);
      return skill ? [{ id, name: en ? skill.name : displaySkillName(skill.name) }] : [];
    })
    : [];

  const openResource = (id: string, next?: string, following?: string) => {
    router.push({
      pathname: '/course-details',
      params: { id, nextId: next, nextNextId: following, careerId },
    } as never);
  };

  const continueOnProvider = async () => {
    if (!resource) return;
    setResourceError('');
    if (skillInPlan && trackingSkillId && !(await skillProgress.recordSession(trackingSkillId))) {
      setResourceError(t('تعذر تسجيل الجلسة. حاولي مجددًا.', 'Could not record the session. Try again.'));
      return;
    }
    try { await Linking.openURL(resource.url); }
    catch { setResourceError(t('تعذر فتح المورد. تحققي من الاتصال وحاولي مجددًا.', 'Could not open the resource. Check your connection and try again.')); }
  };

  return <SafeAreaView edges={['top', 'left', 'right']} style={ui.screen}>
    <ScrollView contentContainerStyle={styles.content}>
      {!resource ? <View style={ui.card}>
        <Text style={[ui.heading, en && styles.ltr]}>{t('لم نعثر على هذا المورد', 'Resource not found')}</Text>
        <Text style={[ui.text, en && styles.ltr]}>{t('قد يكون المورد أُزيل من الكتالوج أو تغيّر رابطه.', 'This resource may have been removed or its link may have changed.')}</Text>
        <Pressable accessibilityRole="button" onPress={() => router.canGoBack() ? router.back() : router.replace({ pathname: '/roadmap', params: careerId ? { id: careerId } : {} } as never)}><Text style={[ui.link, en && styles.ltr]}>{t('العودة إلى استكشاف التعلم', 'Back to learning explorer')}</Text></Pressable>
      </View> : <>
        <View style={[styles.topBar, en && styles.rowLtr]}>
          <Pressable accessibilityRole="button" onPress={() => router.canGoBack() ? router.back() : router.replace({ pathname: '/roadmap', params: careerId ? { id: careerId } : {} } as never)} style={[styles.backButton, en && styles.rowLtr]}>
            <MasarakIcon name="arrow" size={18} color={colors.ink} />
            <Text style={[styles.topBarTitle, en && styles.ltr]}>{t('العودة إلى استكشاف التعلم', 'Back to learning explorer')}</Text>
          </Pressable>
          <Text style={styles.more}>···</Text>
        </View>

        <Text style={[ui.eyebrow, en && styles.ltr]}>{t('خطوتك التعليمية التالية', 'YOUR NEXT LEARNING STEP')}</Text>
        <Text style={[ui.title, en && styles.ltr]}>{learningResourceTitle(resource, en)}</Text>
        <Text style={[ui.text, en && styles.ltr]}>{provider} · {level} · {duration}</Text>

        <View style={[styles.courseHero, en && styles.courseHeroLtr]}>
          <View style={styles.courseIcon}><MasarakIcon name="course" size={27} color={colors.contrastAccent} /></View>
          <View style={styles.courseHeroCopy}>
            <Text style={[styles.statusTitle, en && styles.ltr]}>{learningResourceTitle(resource, en)}</Text>
            <Text style={[styles.meta, styles.courseHeroMeta, en && styles.ltr]}>{duration} · {level} · {access}</Text>
            <View style={styles.track}><View style={[styles.fill, { width: completedAt ? '100%' : '0%' }]} /></View>
            <Text style={[styles.metaSmall, en && styles.ltr]}>{completedAt ? t('تم تسجيل إكمال المورد', 'Resource marked complete') : t('لم يسجّل كمكتمل بعد', 'Not marked complete yet')}</Text>
          </View>
        </View>

        <View style={styles.learningSection}>
          <Text style={[ui.heading, en && styles.ltr]}>{t('ماذا ستتعلمين؟', 'What you’ll learn')}</Text>
          {relatedSkills.length ? relatedSkills.map(skill => <View key={skill.id} style={[styles.skillRow, en && styles.skillRowLtr]}><MasarakIcon name="check" size={17} color={colors.primary} /><Text style={[styles.skillName, en && styles.ltr]}>{skill.name}</Text></View>) : <Text style={[ui.note, en && styles.ltr]}>{t('لا توجد مهارات مرتبطة بهذا المورد.', 'No skills are linked to this resource.')}</Text>}
        </View>

        {nextResource ? <View style={styles.upNext}>
          <Text style={[styles.upNextEyebrow, en && styles.ltr]}>{en ? 'UP NEXT · ' + (durationCopy[nextResource.duration] ?? nextResource.duration) : 'التالي · ' + nextResource.duration}</Text>
          <Pressable accessibilityRole="button" onPress={() => openResource(nextResource.id, nextNextId)} style={styles.upNextMain}>
            <Text style={[styles.upNextTitle, en && styles.ltr]}>{learningResourceTitle(nextResource, en)}</Text>
            <Text style={[styles.meta, en && styles.ltr]}>{t('افتحي تفاصيل الخطوة التالية', 'Open the next learning step')}</Text>
          </Pressable>
          <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(nextResource.url)}>
            <Text style={[styles.providerLink, en && styles.ltr]}>{t('افتحي المورد التالي لدى الجهة', 'Open next course with provider')} ↗</Text>
          </Pressable>
        </View> : null}

        <Pressable accessibilityRole="link" disabled={skillProgress.busy} onPress={() => void continueOnProvider()} style={[ui.button, skillProgress.busy && styles.disabled]}>
          <Text style={ui.buttonText}>{en ? 'Continue on ' + provider : 'المتابعة على ' + provider}  ↗</Text>
        </Pressable>
        {resourceError ? <Text accessibilityRole="alert" style={[styles.error, en && styles.ltr]}>{resourceError}</Text> : null}
        {trackingSkillId && !skillInPlan ? <View style={styles.planPrompt}>
          <Text style={[styles.meta, en && styles.ltr]}>{t('أضيفي المهارة إلى خطتك لتسجيل جلسات هذا المورد ومتابعتها هناك.', 'Add this skill to My Plan to track sessions for this resource there.')}</Text>
          <Pressable accessibilityRole="button" disabled={!plan.ready || plan.busy} onPress={() => void plan.change(trackingSkillId, true)} style={styles.planButton}>
            <Text style={styles.planButtonText}>{plan.busy ? t('جارٍ الحفظ…', 'Saving…') : t('أضيفي المهارة إلى خطتي', 'Add skill to My Plan')}</Text>
          </Pressable>
        </View> : null}
        <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: Boolean(completedAt), disabled: !progress.ready || progress.busy }} disabled={!progress.ready || progress.busy} onPress={() => void progress.change(resource.id, !completedAt)} style={[ui.outline, (!progress.ready || progress.busy) && styles.disabled]}>
          <Text style={ui.outlineText}>{progress.busy ? t('جارٍ الحفظ…', 'Saving…') : completedAt ? t('إلغاء علامة الإكمال', 'Undo completion') : t('وضع علامة كمكتمل', 'Mark complete')}</Text>
        </Pressable>

        {progress.error ? <Pressable accessibilityRole="button" onPress={() => void progress.reload()}><Text style={[styles.error, en && styles.ltr]}>{progress.error} {t('اضغطي لإعادة التحميل.', 'Tap to reload.')}</Text></Pressable> : null}
        <Text style={[ui.note, en && styles.ltr]}>{t('إكمال المورد إقرار منك ولا يثبت إتقان المهارة، ولا يضيفها إلى ملفك تلقائيًا.', 'Marking a resource complete is self-reported. It does not prove the skill or add it to your profile automatically.')}</Text>
      </>}
    </ScrollView>
  </SafeAreaView>;
}
const styles = createAdaptiveStyles(() => ({
  content: { width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 18, paddingTop: 10, paddingBottom: 38, gap: 13 },
  topBar: { minHeight: 44, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between' },
  backButton: { minHeight: 44, flexDirection: 'row-reverse', alignItems: 'center', gap: 9 },
  topBarTitle: { color: colors.ink, fontSize: 14, fontWeight: '700' },
  more: { color: colors.muted, fontSize: 24, lineHeight: 28 },
  courseHero: { minHeight: 128, flexDirection: 'row-reverse', alignItems: 'center', gap: 14, backgroundColor: colors.contrastPanel, borderRadius: 20, padding: 17 },
  courseHeroLtr: { flexDirection: 'row' },
  courseIcon: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: 'rgba(255,255,255,0.08)' },
  courseHeroCopy: { flex: 1, gap: 7 },
  statusTitle: { color: colors.contrastOnPanel, fontSize: 16, lineHeight: 23, fontWeight: '700', textAlign: 'right' },
  meta: { color: colors.muted, fontSize: 12, lineHeight: 19, textAlign: 'right' },
  courseHeroMeta: { color: colors.contrastOnPanel, opacity: 0.8 },
  metaSmall: { color: colors.contrastOnPanel, opacity: 0.76, fontSize: 10, lineHeight: 15, textAlign: 'right' },
  track: { height: 7, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.78)', overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.contrastAccent, borderRadius: 8 },
  learningSection: { gap: 10 },
  skillRow: { minHeight: 30, flexDirection: 'row-reverse', alignItems: 'center', gap: 10 },
  skillRowLtr: { flexDirection: 'row' },
  skillName: { flex: 1, color: colors.ink, fontSize: 14, lineHeight: 21, textAlign: 'right' },
  upNext: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 18, padding: 14, gap: 7 },
  upNextEyebrow: { color: colors.primary, fontSize: 10, lineHeight: 15, fontWeight: '800', textAlign: 'right' },
  upNextMain: { minHeight: 48, gap: 4, justifyContent: 'center' },
  upNextTitle: { color: colors.navy, fontSize: 16, lineHeight: 23, fontWeight: '700', textAlign: 'right' },
  providerLink: { color: colors.primary, fontSize: 13, lineHeight: 20, fontWeight: '700', textAlign: 'right', paddingVertical: 4 },
  planPrompt: { gap: 8, backgroundColor: colors.mint, borderRadius: 13, padding: 12 },
  planButton: { minHeight: 42, justifyContent: 'center', borderWidth: 1, borderColor: colors.primary, borderRadius: 11, paddingHorizontal: 12 },
  planButtonText: { color: colors.primary, fontSize: 13, lineHeight: 19, fontWeight: '700', textAlign: 'center' },
  error: { color: colors.error, textAlign: 'right', lineHeight: 22 },
  disabled: { opacity: 0.55 },
  rowLtr: { flexDirection: 'row' },
  ltr: { textAlign: 'left', writingDirection: 'ltr' },
}));
