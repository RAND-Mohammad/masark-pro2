import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { colors, ui, createAdaptiveStyles } from '../constants/design';
import { pathCareerTitle } from '../utils/path-labels';
import { getCareerMatches } from '../utils/path-matching';
import { marketRowLabel } from '../utils/market-skills';
import { useAppPreferences } from '../contexts/app-preferences-context';

type CareerMatch = ReturnType<typeof getCareerMatches>[number];

const careerFamilyTitles: Record<string, { ar: string; en: string }> = {
  C01: { ar: 'تطوير البرمجيات', en: 'Software development' },
  C02: { ar: 'تحليل البيانات', en: 'Data analytics' },
  C03: { ar: 'علم البيانات', en: 'Data science' },
  C04: { ar: 'الذكاء الاصطناعي وتعلّم الآلة', en: 'AI & machine learning' },
  C05: { ar: 'الأمن السيبراني', en: 'Cybersecurity' },
  C06: { ar: 'هندسة الشبكات', en: 'Network engineering' },
  C07: { ar: 'هندسة البيانات', en: 'Data engineering' },
  C08: { ar: 'السحابة وDevOps', en: 'Cloud & DevOps' },
  C09: { ar: 'نظم الأعمال', en: 'Business systems' },
  'software-testing': { ar: 'اختبار البرمجيات وضمان الجودة', en: 'Software testing & QA' },
  'computer-engineering': { ar: 'هندسة الحاسب والأنظمة المضمنة', en: 'Computer & embedded systems' },
};

export function CareerCard({ careers, familyId, featured = false }: { careers: CareerMatch[]; familyId: string; featured?: boolean }) {
  const router = useRouter();
  const { language } = useAppPreferences();
  const en = language === 'en';
  const bestCareer = careers[0];
  const title = careerFamilyTitles[familyId]?.[en ? 'en' : 'ar'] ?? (en ? bestCareer.title : pathCareerTitle(bestCareer.base_career_id) ?? bestCareer.title);
  const openCareer = (career: CareerMatch) => router.push({ pathname: '/career', params: { id: career.career_id } });
  // Concrete job-ad skills the person has for this title (Python, SQL...).
  const matchedSkills = bestCareer.matchedRows.slice(0, 2);
  // Only a real reason gets a check mark; otherwise the card says what is missing.
  const reason = bestCareer.hasSkills && matchedSkills.length
    ? en ? `You have: ${matchedSkills.map(skill => marketRowLabel(skill, true)).join(' · ')}` : `عندك: ${matchedSkills.map(skill => marketRowLabel(skill, false)).join(' و')}`
    : bestCareer.matchedInterests.length
      ? en ? `Fits your interest in ${bestCareer.matchedInterests[0]}` : `يناسب اهتمامك بـ${bestCareer.matchedInterests[0]}`
      : bestCareer.educationMatched
        ? en ? 'Related to your major' : 'مرتبط بتخصصك'
        : '';
  const whyText = reason || (bestCareer.hasSkills
    ? en ? 'None of your skills are in this path yet' : 'ما عندك مهارات من هذا المسار للحين'
    : en ? 'The match appears after adding skills or a CV' : 'نسبة التطابق تظهر بعد إضافة المهارات أو رفع السيرة');
  const roleExamples = careers.slice(0, 2).map(career => en ? career.title : pathCareerTitle(career.career_id) ?? career.title).join(en ? ' · ' : '، ');
  const scoreLabel = bestCareer.score === null ? '' : `${bestCareer.score}%`;

  return <Pressable accessibilityRole="button" accessibilityLabel={scoreLabel ? `${title}, ${scoreLabel}` : title} accessibilityHint={en ? 'Opens path details' : 'يفتح تفاصيل المسار'} onPress={() => openCareer(bestCareer)} style={({ pressed }) => [ui.card, styles.card, featured && styles.featuredCard, pressed && ui.pressed]}>
    <View style={[styles.header, en && styles.rowLtr]}>
      {scoreLabel ? <View style={styles.scoreBlock}>
        <Text style={[styles.score, featured && styles.featuredScore, en && styles.ltr]}>{scoreLabel}</Text>
        <Text style={[styles.scoreLabel, featured && styles.featuredScoreLabel, en && styles.ltr]}>{en ? 'match' : 'تطابق'}</Text>
      </View> : null}
      <View style={[styles.titleBlock, en && styles.titleBlockLtr]}>
        <Text style={[styles.title, featured && styles.featuredTitle, en && styles.ltr]}>{title}</Text>
        <Text numberOfLines={1} style={[styles.roleExample, featured && styles.featuredRoleExample, en && styles.ltr]}>{en ? `For example: ${roleExamples}` : `مثل: ${roleExamples}`}</Text>
      </View>
    </View>
    <View style={[styles.reasonBand, featured && styles.featuredReasonBand, en && styles.rowLtr]}>
      <Text style={[styles.check, featured && styles.featuredCheck]}>{reason ? '✓' : 'ⓘ'}</Text>
      <Text numberOfLines={2} style={[styles.reasonText, featured && styles.featuredReasonText, en && styles.ltr]}>{whyText}</Text>
    </View>
    <View style={[styles.footer, en && styles.rowLtr]}>
      <Text style={[styles.detailsLink, featured && styles.featuredDetailsLink, en && styles.ltr]}>{en ? 'Details  →' : 'التفاصيل ←'}</Text>
      <Text style={[styles.skillCount, featured && styles.featuredSkillCount, en && styles.ltr]}>{bestCareer.matched} {en ? 'of' : 'من'} {bestCareer.total} {en ? 'core skills' : 'مهارات أساسية'}</Text>
    </View>
  </Pressable>;
}
const styles = createAdaptiveStyles(() => ({
  card: { gap: 10, padding: 13, paddingBottom: 12, borderRadius: 16 },
  featuredCard: { backgroundColor: colors.contrastPanel, borderColor: colors.contrastPanel },
  header: { flexDirection: 'row-reverse', alignItems: 'flex-start', justifyContent: 'space-between', gap: 9 },
  scoreBlock: { minWidth: 38, alignItems: 'flex-start', gap: 1 },
  score: { color: colors.primary, fontSize: 15, lineHeight: 20, fontWeight: '800', textAlign: 'left' },
  scoreLabel: { color: colors.muted, fontSize: 8, lineHeight: 12, textAlign: 'left' },
  featuredScore: { color: colors.contrastAccent },
  featuredScoreLabel: { color: colors.contrastOnPanel, opacity: 0.8 },
  titleBlock: { flex: 1, alignItems: 'flex-end', gap: 1 },
  titleBlockLtr: { alignItems: 'flex-start' },
  title: { color: colors.ink, fontSize: 16, lineHeight: 22, fontWeight: '700', textAlign: 'right' },
  featuredTitle: { color: colors.contrastOnPanel },
  roleExample: { color: colors.muted, fontSize: 10, lineHeight: 15, textAlign: 'right' },
  featuredRoleExample: { color: colors.contrastOnPanel, opacity: 0.78 },
  reasonBand: { minHeight: 34, flexDirection: 'row-reverse', alignItems: 'center', gap: 6, borderRadius: 10, paddingHorizontal: 9, paddingVertical: 6, backgroundColor: colors.soft },
  featuredReasonBand: { backgroundColor: 'rgba(255,255,255,0.10)' },
  check: { color: colors.primary, fontSize: 14, fontWeight: '800' },
  featuredCheck: { color: colors.contrastAccent },
  reasonText: { flex: 1, color: colors.ink, fontSize: 10, lineHeight: 15, textAlign: 'right' },
  featuredReasonText: { color: colors.contrastOnPanel },
  footer: { minHeight: 20, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  detailsLink: { color: colors.primary, fontSize: 10, lineHeight: 15, fontWeight: '700', textAlign: 'right' },
  featuredDetailsLink: { color: colors.contrastAccent },
  skillCount: { color: colors.muted, fontSize: 9, lineHeight: 14, textAlign: 'right' },
  featuredSkillCount: { color: colors.contrastOnPanel, opacity: 0.8 },
  ltr: { textAlign: 'left' as const, writingDirection: 'ltr' as const },
  rowLtr: { flexDirection: 'row' as const },
}));
