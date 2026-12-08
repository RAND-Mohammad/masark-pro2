import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, createAdaptiveStyles, ui } from '../constants/design';
import { useSkillProfile } from '../hooks/use-skill-profile';
import { CareerCard } from '../components/career-card';
import { usePersonalProfile } from '../hooks/use-personal-profile';
import { getCareerMatches } from '../utils/path-matching';
import { hasMarketEvidence } from '../utils/market-skills';
import { useMarketSkills } from '../hooks/use-market-skills';
import { useAppPreferences } from '../contexts/app-preferences-context';
import { CareerPathSteps } from '../components/career-path-steps';
import { familyIdForPath } from '../constants/career-profile-options';

export default function CareersScreen() {
  const [showAll, setShowAll] = useState(false);
  const router = useRouter();
  const { profile, ready, error } = useSkillProfile();
  const personal = usePersonalProfile();
  const marketSkills = useMarketSkills();
  const { language } = useAppPreferences();
  const en = language === 'en';
  const matches = getCareerMatches({ skillProfile: profile, personal: personal.personal, marketSkills: marketSkills.confirmed });
  const groupsByFamily = new Map<string, typeof matches>();
  for (const match of matches) {
    const familyId = familyIdForPath({ title: match.title, baseCareerId: match.base_career_id });
    const group = groupsByFamily.get(familyId) ?? [];
    group.push(match);
    groupsByFamily.set(familyId, group);
  }
  const groups = Array.from(groupsByFamily, ([familyId, careers]) => ({ familyId, careers }));
  const hasPersonalizedMatches = groups.some(group => group.careers[0]?.score !== null);
  const topGroups: typeof groups = [];
  const seenCareerFamilies = new Set<string>();
  for (const group of groups) {
    const baseCareerId = group.careers[0]?.base_career_id;
    if (!baseCareerId || seenCareerFamilies.has(baseCareerId)) continue;
    topGroups.push(group);
    seenCareerFamilies.add(baseCareerId);
    if (topGroups.length === 3) break;
  }
  const visibleGroups = showAll || !hasPersonalizedMatches ? groups : topGroups;
  const allReady = ready && personal.ready;
  return <SafeAreaView edges={['top', 'left', 'right']} style={ui.screen}><ScrollView contentContainerStyle={styles.content}>
    <Text style={[ui.eyebrow, en && styles.ltr]}>{en ? 'CAREER PATHS' : 'اختاري المسار'}</Text>
    <Text style={[styles.pageTitle, en && styles.ltr]}>{en ? 'Find a direction that fits.' : 'أي مسار يناسبك؟'}</Text>
    <CareerPathSteps active={1} />
    <Text style={[ui.text, en && styles.ltr]}>{!allReady || hasPersonalizedMatches
      ? en ? 'Paths are ordered by profile fit. Open one to explore it and compare the required skills.' : 'رتّبنا المسارات حسب تطابقها مع ملفك. افتحي أي مسار لاستكشافه ومقارنة مهاراته بملفك.'
      : en ? 'The match percentage is calculated from your skills. Paths related to your major come first.' : 'نسبة التطابق تنحسب من مهاراتك، والمسارات المرتبطة بتخصصك تظهر أول.'}</Text>
    {allReady && !hasMarketEvidence(profile, marketSkills.confirmed) ? <Pressable accessibilityRole="button" onPress={() => router.push('/upload-cv' as never)} style={styles.profilePrompt}>
      <View style={[styles.promptRow, en && styles.rowLtr]}>
        <View style={styles.promptIcon}><Text style={styles.promptPlus}>＋</Text></View>
        <View style={[styles.promptCopy, en && styles.promptCopyLtr]}>
          <Text style={[styles.promptTitle, en && styles.ltr]}>{en ? 'Upload a CV or add skills' : 'رفع السيرة أو إضافة المهارات'}</Text>
          <Text style={[styles.promptNote, en && styles.ltr]}>{en ? 'Needed to calculate the match for each path.' : 'عشان تنحسب نسبة التطابق لكل مسار.'}</Text>
        </View>
        <Text style={[styles.promptArrow, en && styles.ltr]}>{en ? '›' : '‹'}</Text>
      </View>
    </Pressable> : null}
    {(!personal.personal?.interests.length || !personal.personal?.traits.length) ? <Pressable accessibilityRole="button" onPress={() => router.push('/profile-interests')} style={styles.profilePrompt}>
      <View style={[styles.promptRow, en && styles.rowLtr]}>
        <View style={styles.promptIcon}><Text style={styles.promptPlus}>＋</Text></View>
        <View style={[styles.promptCopy, en && styles.promptCopyLtr]}>
          <Text style={[styles.promptTitle, en && styles.ltr]}>{en ? 'Add your interests' : 'أضيفي اهتماماتك'}</Text>
          <Text style={[styles.promptNote, en && styles.ltr]}>{en ? 'One minute, for more accurate matches.' : 'دقيقة واحدة، وترتّب المسارات بدقة أكبر.'}</Text>
        </View>
        <Text style={[styles.promptArrow, en && styles.ltr]}>{en ? '›' : '‹'}</Text>
      </View>
    </Pressable> : null}
    {!allReady ? <Text style={[ui.text, en && styles.ltr]}>{en ? 'Loading your profile evidence…' : 'جارٍ جمع أدلة ملفك…'}</Text> : error ? <Text style={[ui.text, en && styles.ltr]}>{error}</Text> : <>
      <Text style={[ui.eyebrow, en && styles.ltr]}>{hasPersonalizedMatches ? en ? 'CLOSEST MATCHES' : 'الأقرب إلى ملفك' : en ? 'EXPLORE CAREER FAMILIES' : 'مسارات تستحق الاستكشاف'}</Text>
      {visibleGroups.map((group, index) => <CareerCard key={group.familyId} familyId={group.familyId} careers={group.careers} featured={index === 0 && hasPersonalizedMatches} />)}
      {hasPersonalizedMatches && groups.length > 3 ? <Pressable accessibilityRole="button" accessibilityState={{ expanded: showAll }} onPress={() => setShowAll(value => !value)} style={({ pressed }) => [styles.allButton, pressed && ui.pressed]}>
        <Text style={[styles.allButtonText, en && styles.ltr]}>{showAll ? en ? 'Show top matches' : 'عرض المسارات الأقرب فقط' : `${en ? 'More paths matching your profile' : 'باقي المسارات المناسبة لك'} (${groups.length - visibleGroups.length})`}</Text>
        <Text style={[ui.note, styles.allButtonNote, en && styles.ltr]}>{en ? `All ${groups.length} paths, ordered by match` : `كل ${groups.length} مسارًا مرتبة حسب نسبة التطابق`}</Text>
      </Pressable> : null}
    </>}
    <Text style={[ui.note, en && styles.ltr]}>{en ? 'A guide for exploration, not a hiring guarantee.' : 'المطابقة للاستكشاف، ولا تضمن القبول الوظيفي.'}</Text>
  </ScrollView></SafeAreaView>;
}

const styles = createAdaptiveStyles(() => ({
  content: { width: '100%', maxWidth: 440, alignSelf: 'center', paddingHorizontal: 18, paddingTop: 10, paddingBottom: 64, gap: 10 },
  pageTitle: { color: colors.navy, fontSize: 30, lineHeight: 38, fontWeight: '800', textAlign: 'right' as const },
  profilePrompt: { backgroundColor: colors.warningSurface, borderColor: colors.warningBorder, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 9 },
  promptRow: { minHeight: 34, flexDirection: 'row-reverse', alignItems: 'center', gap: 9 },
  promptIcon: { width: 30, height: 30, borderRadius: 9, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  promptPlus: { color: colors.primary, fontSize: 20, lineHeight: 23 },
  promptCopy: { flex: 1, alignItems: 'flex-end', gap: 1 },
  promptCopyLtr: { alignItems: 'flex-start' },
  promptTitle: { color: colors.ink, fontSize: 12, lineHeight: 17, fontWeight: '700', textAlign: 'right' as const },
  promptNote: { color: colors.muted, fontSize: 9, lineHeight: 13, textAlign: 'right' as const },
  promptArrow: { color: colors.muted, fontSize: 18, lineHeight: 22 },
  allButton: { minHeight: 58, paddingHorizontal: 16, borderRadius: 16, borderWidth: 1, borderColor: colors.primary, alignItems: 'center' as const, justifyContent: 'center' as const },
  allButtonNote: { textAlign: 'center' as const },
  allButtonText: { color: colors.primary, fontWeight: '700', textAlign: 'center' as const },
  ltr: { textAlign: 'left' as const, writingDirection: 'ltr' as const },
  rowLtr: { flexDirection: 'row' as const },
}));
