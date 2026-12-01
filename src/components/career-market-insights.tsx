import { useMemo } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAppPreferences } from '../contexts/app-preferences-context';
import { useAuth } from '../contexts/auth-context';
import { colors, createAdaptiveStyles, ui } from '../constants/design';
import { useMarketJobs } from '../hooks/use-market-jobs';
import { usePersonalProfile } from '../hooks/use-personal-profile';
import { useSkillProfile } from '../hooks/use-skill-profile';
import { extractJobRequirements, rankMarketJobs } from '../utils/job-matching';

export function CareerMarketInsights({ careerId }: { careerId: string }) {
  const router = useRouter();
  const auth = useAuth();
  const { language } = useAppPreferences();
  const en = language === 'en';
  const t = (ar: string, english: string) => en ? english : ar;
  const market = useMarketJobs(en);
  const profile = useSkillProfile();
  const personal = usePersonalProfile();
  const matches = useMemo(() => {
    const jobs = market.data?.jobs.filter(job => extractJobRequirements(job).careerId === careerId) ?? [];
    return rankMarketJobs(jobs, profile.profile, personal.personal);
  }, [careerId, market.data, profile.profile, personal.personal]);
  const commonSkills = useMemo(() => {
    const counts = new Map<string, number>();
    for (const match of matches) {
      for (const requirement of match.requirements.skills) {
        if (requirement.priority === 'mentioned') continue;
        counts.set(requirement.name, (counts.get(requirement.name) ?? 0) + 1);
      }
    }
    return [...counts].map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      .slice(0, 3);
  }, [matches]);

  return <View style={styles.card}>
    <View style={[styles.header, en && styles.rowLtr]}>
      <View style={styles.headingCopy}>
        <Text style={[styles.title, en && styles.ltr]}>{t('من سوق الوظائف', 'From the job market')}</Text>
        <Text style={[styles.subtitle, en && styles.ltr]}>{t('إعلانات مرتبطة بهذا المجال', 'Listings related to this field')}</Text>
      </View>
    </View>

    {!auth.session && auth.ready ? <Text style={[styles.note, en && styles.ltr]}>{t('سجلي الدخول لعرض الإعلانات المرتبطة بهذا المسار.', 'Sign in to see listings related to this path.')}</Text>
      : market.loading || !profile.ready || !personal.ready ? <View style={[styles.loading, en && styles.rowLtr]}><ActivityIndicator size="small" color={colors.primary} /><Text style={[styles.note, en && styles.ltr]}>{t('جارٍ تحميل عينة الإعلانات…', 'Loading the listing sample…')}</Text></View>
        : market.error ? <Text accessibilityRole="alert" style={[styles.note, en && styles.ltr]}>{t('تعذر تحميل عينة الوظائف الآن.', 'Could not load the job sample right now.')}</Text>
          : matches.length ? <>
            <Text style={[styles.sectionLabel, en && styles.ltr]}>{t('متطلبات تتكرر في الإعلانات', 'Recurring listing requirements')}</Text>
            <View style={[styles.skills, en && styles.rowLtr]}>
              {commonSkills.map(skill => <View key={skill.name} style={styles.skillChip}>
                <Text style={[styles.skillName, en && styles.ltr]}>{skill.name}</Text>
              </View>)}
            </View>
            <Text style={[styles.note, en && styles.ltr]}>{t('الأعداد من عينة الإعلانات المتاحة، وليست إحصاءً شاملًا للسوق.', 'Counts come from the available listing sample, not a full market census.')}</Text>
          </> : <Text style={[styles.note, en && styles.ltr]}>{t('لا توجد إعلانات مصنفة لهذا المجال في العينة الحالية.', 'No listings for this field were classified in the current sample.')}</Text>}

    <Pressable accessibilityRole="button" style={({ pressed }) => [styles.action, pressed && ui.pressed]} onPress={() => router.push({ pathname: '/jobs', params: { careerId } } as never)}>
      <Text style={[styles.actionText, en && styles.ltr]}>{t('استعراض إعلانات هذا المسار', 'Browse listings for this path')}  →</Text>
    </Pressable>
  </View>;
}

const styles = createAdaptiveStyles(() => ({
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 17, padding: 15, gap: 11 },
  header: { flexDirection: 'row-reverse', alignItems: 'center', gap: 12 },
  rowLtr: { flexDirection: 'row' },
  headingCopy: { flex: 1, gap: 2 },
  title: { color: colors.ink, fontSize: 16, lineHeight: 23, fontWeight: '700', textAlign: 'right' },
  subtitle: { color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: 'right' },
  sectionLabel: { color: colors.muted, fontSize: 12, lineHeight: 18, fontWeight: '600', textAlign: 'right' },
  skills: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 7 },
  skillChip: { flexDirection: 'row-reverse', alignItems: 'center', gap: 7, minHeight: 34, borderRadius: 12, backgroundColor: colors.mint, paddingHorizontal: 10, paddingVertical: 6 },
  skillName: { color: colors.primary, fontSize: 12, lineHeight: 18, fontWeight: '600', textAlign: 'right' },
  note: { color: colors.muted, fontSize: 11, lineHeight: 17, textAlign: 'right' },
  loading: { flexDirection: 'row-reverse', alignItems: 'center', gap: 9 },
  action: { minHeight: 42, borderRadius: 12, backgroundColor: colors.soft, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 12 },
  actionText: { color: colors.primary, fontSize: 13, lineHeight: 20, fontWeight: '700', textAlign: 'center' },
  ltr: { textAlign: 'left', writingDirection: 'ltr' },
}));
