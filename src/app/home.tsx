import { useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MasarakIcon } from '../components/masarak-icon';
import { CoverageRing } from '../components/coverage-ring';
import { MasarakWordmark } from '../components/masarak-brand';
import { colors, ui, createAdaptiveStyles } from '../constants/design';
import { useAppPreferences } from '../contexts/app-preferences-context';
import { useAuth } from '../contexts/auth-context';
import { useLearningPlan } from '../hooks/use-learning-plan';
import { useLearningProgress } from '../hooks/use-learning-progress';
import { usePersonalProfile } from '../hooks/use-personal-profile';
import { useSkillProfile } from '../hooks/use-skill-profile';
import dataset from '../masarak_dataset.json';
import { getLearningResources, learningResourceTitle } from '../constants/learning-resources';
import { careerTitles } from '../utils/career-matches';
import { getCareerMatches } from '../utils/career-matching';
import { getSkillGapReport } from '../utils/skill-gap';

const careerDescriptionsEn: Record<string, string> = {
  C01: 'Build dependable software around real user needs.',
  C02: 'Turn data into clear insights that support better decisions.',
  C03: 'Use statistics and modeling to answer complex questions with data.',
  C04: 'Build and evaluate responsible AI and machine learning solutions.',
  C05: 'Protect systems by finding risks and responding to security incidents.',
  C06: 'Design and maintain reliable networks that keep teams connected.',
  C07: 'Build dependable data pipelines and organize data for analysis.',
  C08: 'Operate cloud services and automate reliable software delivery.',
  C09: 'Connect business needs with practical technology solutions.',
};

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

export default function HomeScreen() {
  const router = useRouter();
  const auth = useAuth();
  const { language } = useAppPreferences();
  const en = language === 'en';
  const personalState = usePersonalProfile();
  const personal = personalState.personal;
  const firstName = personal?.name
    ? personal.name.trim().split(/\s+/)[0].slice(0, 25)
    : typeof auth.session?.user.user_metadata?.display_name === 'string'
      ? auth.session.user.user_metadata.display_name.trim().split(/\s+/)[0].slice(0, 25)
      : '';
  // Keep UI copy in English when the saved display name is written in Arabic.
  const greetingName = en && /[\u0600-\u06FF]/u.test(firstName) ? '' : firstName;
  const profileState = useSkillProfile();
  const profile = profileState.profile;
  const learning = useLearningPlan();
  const progress = useLearningProgress();
  const matches = getCareerMatches({ skillProfile: profile, personal });
  const best = matches[0];
  const gap = best ? getSkillGapReport(best.career_id, profile?.skill_ids ?? null) : null;
  const careerName = best ? en ? best.title : careerTitles[best.career_id] ?? best.title : '';
  const careerDescription = best
    ? en ? careerDescriptionsEn[best.base_career_id] ?? 'Explore the skills and steps for this career path.' : 'اكتشفي المهارات والخطوات المناسبة لهذا المسار.'
    : '';
  const readinessScore = gap?.score ?? null;

  const careerSkillIds = new Set([
    ...(gap?.matchedCore ?? []),
    ...(gap?.missingCore ?? []),
    ...(gap?.matchedAdditional ?? []),
    ...(gap?.missingAdditional ?? []),
  ].map(skill => skill.skill_id));
  const plannedSkillIds = learning.plan.filter(id => careerSkillIds.has(id) && dataset.skills.some(skill => skill.skill_id === id));
  const suggestedSkillIds = gap?.missingCore.map(skill => skill.skill_id) ?? [];
  const lessonSkills = plannedSkillIds.length ? plannedSkillIds : suggestedSkillIds;
  const lessonResources = [...new Map(lessonSkills.flatMap(id => getLearningResources(id)).map(item => [item.id, item])).values()];
  const nextLesson = lessonResources.find(item => !progress.progress[item.id]) ?? lessonResources[0] ?? null;
  const completedLessons = lessonResources.filter(item => Boolean(progress.progress[item.id])).length;
  const text = (ar: string, english: string) => en ? english : ar;

  return <SafeAreaView edges={['top', 'left', 'right']} style={ui.screen}>
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.topBar}><MasarakWordmark variant="home" /></View>

      <View style={styles.intro}>
        <Text style={[ui.eyebrow, en && styles.ltr]}>{text('خطوتك اليوم، مستقبلك بكرة', 'Final-year student · Saudi Arabia')}</Text>
        <Text style={[styles.greeting, en && styles.ltr]}>{greetingName ? text(`أهلًا ${greetingName}،`, `Keep moving, ${greetingName}.`) : text('أهلًا بك في مسارك.', 'Keep moving, one step at a time.')}</Text>
      </View>

      {profileState.error || personalState.error ? <Text accessibilityRole="alert" style={[styles.error, en && styles.ltr]}>{profileState.error || personalState.error}</Text> : null}

      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionEyebrow, en && styles.ltr]}>{text('قبل اختيار المسار', 'BEFORE SELECTION')}</Text>
        <View style={styles.sectionHeading}>
        <Text style={[styles.sectionTitle, en && styles.ltr]}>{text('مسارك المقترح', 'Your recommended path')}</Text>
        <Pressable accessibilityRole="button" onPress={() => router.push('/careers' as never)}><Text style={ui.link}>{text('عرض الكل', 'See all')}</Text></Pressable>
        </View>
      </View>
      {best ? <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/career', params: { id: best.career_id } } as never)} style={({ pressed }) => [styles.pathCard, pressed && ui.pressed]}>
        <View style={[ui.row, en && styles.rowLtr]}>
          <Text style={styles.matchBadge}>{best.score === null ? text('أكملي ملفك', 'Complete profile') : `${best.score}% ${text('ملاءمة إرشادية', 'indicative match')}`}</Text>
          <MasarakIcon name="arrow" color={colors.primary} size={18} />
        </View>
        <Text style={[styles.pathTitle, en && styles.ltr]}>{careerName}</Text>
        <Text style={[styles.pathDescription, en && styles.ltr]}>{careerDescription}</Text>
      </Pressable> : <Pressable accessibilityRole="button" style={styles.pathCard} onPress={() => router.push('/profile' as never)}>
        <Text style={[styles.pathTitle, en && styles.ltr]}>{text('ابدئي بإضافة معلوماتك', 'Start with your profile')}</Text>
        <Text style={[styles.pathDescription, en && styles.ltr]}>{text('أضيفي مهاراتك أو ارفعي سيرة اختيارية لاقتراح المسارات.', 'Add skills or upload an optional CV to see suggested paths.')}</Text>
      </Pressable>}

      {best ? <View style={styles.sectionHeader}>
        <Text style={[styles.sectionEyebrow, en && styles.ltr]}>{text('بعد اختيار المسار', 'AFTER SELECTION')}</Text>
        <Text style={[styles.sectionTitle, en && styles.ltr]}>{text(`جاهزيتك لـ ${careerName}`, `Your readiness for ${careerName}`)}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={text(`عرض جاهزيتك لمسار ${careerName}`, `View your readiness for ${careerName}`)}
          onPress={() => router.push({ pathname: readinessScore === null ? '/profile' : '/readiness', params: readinessScore === null ? {} : { id: best.career_id } } as never)}
          style={({ pressed }) => [styles.readinessCard, en && styles.readinessCardLtr, pressed && ui.pressed]}>
          <CoverageRing score={readinessScore} size={80} contrast label={text('الجاهزية', 'READINESS')} />
          <View style={[styles.readinessCopy, en && styles.readinessCopyLtr]}>
            <Text style={[styles.readinessTitle, en && styles.ltr]}>{readinessScore === null ? text('أساس قوي يبدأ من هنا.', 'Start with a strong foundation.') : text('أساس قوي.', 'A strong foundation.')}</Text>
            <Text style={[styles.readinessText, en && styles.ltr]}>{readinessScore === null
              ? text('أضيفي مهاراتك لعرض جاهزيتك للمسار.', 'Add your skills to see your readiness for this path.')
              : text(`وثّقتِ ${gap?.matchedCore.length ?? 0} من ${((gap?.matchedCore.length ?? 0) + (gap?.missingCore.length ?? 0))} مهارة أساسية. تابعي تطوير مهاراتك.`, `You have ${gap?.matchedCore.length ?? 0} of ${((gap?.matchedCore.length ?? 0) + (gap?.missingCore.length ?? 0))} core skills. Keep building your skills.`)}</Text>
            <Text style={[styles.readinessLink, en && styles.ltr]}>{text('عرض الجاهزية ←', 'View readiness →')}</Text>
          </View>
        </Pressable>
      </View> : null}

      <View style={styles.sectionHeader}>
        <View style={styles.sectionHeading}>
        <Text style={[styles.sectionTitle, en && styles.ltr]}>{text('درسك التالي', 'Your next lesson')}</Text>
        <Pressable accessibilityRole="button" onPress={() => router.push('/roadmap' as never)}><Text style={ui.link}>{text('الخارطة', 'Roadmap')}</Text></Pressable>
        </View>
      </View>
      <Pressable accessibilityRole="button" onPress={() => nextLesson
        ? router.push({ pathname: '/course-details', params: { id: nextLesson.id } } as never)
        : router.push('/learning-plan' as never)} style={({ pressed }) => [styles.lessonCard, pressed && ui.pressed]}>
        <View style={[ui.row, en && styles.rowLtr]}>
          <View style={styles.playIcon}><MasarakIcon name="plan" color={colors.primary} /></View>
          <View style={styles.lessonCopy}>
            <Text style={[styles.lessonTitle, en && styles.ltr]}>{nextLesson ? learningResourceTitle(nextLesson, en) : text('اختاري مهارة لتبدئي التعلم', 'Choose a skill to start learning')}</Text>
            <Text style={[styles.lessonMeta, en && styles.ltr]}>{nextLesson ? `${en ? nextLesson.provider.replace(' على Coursera', ' · Coursera') : nextLesson.provider} · ${en ? lessonDurationsEn[nextLesson.duration] ?? nextLesson.duration : nextLesson.duration}` : text('تُقترح الموارد بحسب الفجوات أو خطتك', 'Resources follow your skill gaps or plan')}</Text>
          </View>
          <Text style={styles.startLabel}>{text('ابدئي', 'Start')}</Text>
        </View>
        {lessonResources.length > 0 ? <>
          <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${Math.round(completedLessons * 100 / lessonResources.length)}%` }]} /></View>
          <Text style={[styles.lessonMeta, en && styles.ltr]}>{text(`${completedLessons} من ${lessonResources.length} موارد مكتملة`, `${completedLessons} of ${lessonResources.length} resources complete`)}</Text>
        </> : null}
      </Pressable>

    </ScrollView>
  </SafeAreaView>;
}

const styles = createAdaptiveStyles(() => ({
  content: { width: '100%', maxWidth: 440, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 12, paddingBottom: 22, gap: 10 },
  topBar: { minHeight: 32, justifyContent: 'center' },
  intro: { gap: 3, marginTop: 1, marginBottom: 2 },
  greeting: { color: colors.ink, fontSize: 23, lineHeight: 30, fontWeight: '800', textAlign: 'right' },
  sectionHeader: { gap: 1 },
  sectionEyebrow: { color: colors.muted, fontSize: 10, lineHeight: 14, textAlign: 'right' },
  sectionHeading: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { color: colors.ink, fontSize: 15, lineHeight: 21, fontWeight: '700', textAlign: 'right' },
  pathCard: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 17, padding: 13, gap: 7 },
  matchBadge: { color: colors.primary, backgroundColor: colors.mint, overflow: 'hidden', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 5, fontSize: 11, fontWeight: '700' },
  pathTitle: { color: colors.ink, fontSize: 17, lineHeight: 23, fontWeight: '800', textAlign: 'right' },
  pathDescription: { color: colors.muted, fontSize: 12, lineHeight: 17, textAlign: 'right' },
  readinessCard: { backgroundColor: colors.contrastPanel, borderRadius: 16, padding: 12, gap: 10, flexDirection: 'row-reverse', alignItems: 'center' },
  readinessCardLtr: { flexDirection: 'row' },
  readinessCopy: { flex: 1, gap: 4, alignItems: 'flex-end' },
  readinessCopyLtr: { alignItems: 'flex-start' },
  readinessTitle: { color: colors.contrastOnPanel, fontSize: 14, lineHeight: 19, fontWeight: '700', textAlign: 'right' },
  readinessText: { color: colors.contrastOnPanel, opacity: 0.82, fontSize: 10, lineHeight: 15, textAlign: 'right' },
  readinessLink: { color: colors.contrastAccent, fontSize: 10, lineHeight: 14, fontWeight: '700', textAlign: 'right' },
  lessonCard: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 16, padding: 12, gap: 9 },
  playIcon: { width: 34, height: 34, borderRadius: 11, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
  lessonCopy: { flex: 1, gap: 4 },
  lessonTitle: { color: colors.ink, fontSize: 12, lineHeight: 17, fontWeight: '700', textAlign: 'right' },
  lessonMeta: { color: colors.muted, fontSize: 10, lineHeight: 14, textAlign: 'right' },
  startLabel: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  progressTrack: { height: 7, backgroundColor: colors.soft, borderRadius: 8, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: colors.primary, borderRadius: 8 },
  error: { color: colors.error, fontSize: 13, lineHeight: 20, textAlign: 'right' },
  ltr: { textAlign: 'left', writingDirection: 'ltr' },
  rowLtr: { flexDirection: 'row' },
}));
