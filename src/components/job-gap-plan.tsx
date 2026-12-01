import { Linking, Pressable, Text, View } from 'react-native';
import { colors, createAdaptiveStyles, ui } from '../constants/design';
import { resourcesForJobRequirement } from '../utils/job-learning-plan';
import { learningResourceTitle } from '../constants/learning-resources';
import { useLearningResources } from '../hooks/use-learning-resources';
import { useLearningProgress } from '../hooks/use-learning-progress';
import type { JobMatch } from '../utils/job-matching';
import { useAppPreferences } from '../contexts/app-preferences-context';

export function JobGapPlan({ match }: { match: JobMatch }) {
  useLearningResources();
  const progress = useLearningProgress();
  const { language } = useAppPreferences(); const en = language === 'en';
  const t = (ar: string, english: string) => en ? english : ar;
  return <View style={[ui.card, styles.planCard]}>
    <View style={styles.header}>
      <Text style={[ui.heading, en && styles.ltr]}>{t('خطة الفجوات لهذه الوظيفة', 'Skill gap plan for this job')}</Text>
      <Text style={[styles.jobLabel, en && styles.ltr]}>{match.job.title} · {match.job.employer}</Text>
    </View>
    {match.missing.length === 0 ? <Text style={[ui.text, en && styles.ltr]}>{match.preferredMissing.length
      ? t(`ما ظهر نقص في المهارات الأساسية. مهارات إضافية مقترحة: ${match.preferredMissing.map(item => item.name).join('، ')}.`, `No core skill gaps found. Suggested additional skills: ${match.preferredMissing.map(item => item.name).join(', ')}.`)
      : t('ما ظهر نقص في المهارات الأساسية المستخرجة. راجع بقية شروط الإعلان قبل التقديم.', 'No gaps found in the extracted core skills. Review the rest of the listing before applying.')}</Text> : null}
    {match.missing.map((requirement, index) => {
      const resources = resourcesForJobRequirement(requirement);
      return <View key={requirement.key} style={styles.gapItem}>
        <View style={[styles.gapTitleRow, en && styles.rowLtr]}><Text style={styles.number}>{index + 1}</Text><Text style={[styles.gapTitle, en && styles.ltr]}>{requirement.name}{requirement.alternatives.length ? ` ${t('أو', 'or')} ${requirement.alternatives.join(en ? ' or ' : ' أو ')}` : ''}</Text></View>
        <Text style={[ui.text, styles.instruction, en && styles.ltr]}>{t('تعلّمها ووثّق تطبيقها بمشروع أو خبرة في ملفك.', 'Learn it, then document it with a project or experience in your profile.')}</Text>
        <View style={styles.evidence}><Text style={[styles.evidenceLabel, en && styles.ltr]}>{t('المتطلب في الإعلان', 'Listing requirement')}</Text><Text selectable style={[ui.note, en && styles.ltr]}>{requirement.evidence}</Text></View>
        {!resources.length ? <Text style={[ui.note, en && styles.ltr]}>{t('ما عندنا مورد محدد راجعناه لهذه المهارة حاليًا. نحتاج اختيار مصدر مناسب قبل إضافته.', 'There is no reviewed resource for this skill yet. A suitable source needs to be selected before one can be added.')}</Text> : null}
        {resources.map(resource => <View key={resource.id} style={styles.resource}>
          <Text style={[styles.resourceTitle, en && styles.ltr]}>{learningResourceTitle(resource, en)}</Text>
          <Text style={[styles.resourceMeta, en && styles.ltr]}>{resource.provider} · {resource.level} · {resource.duration}</Text>
          <Text style={[ui.note, en && styles.ltr]}>{resource.access}</Text>
          <View style={[styles.resourceActions, en && styles.rowLtr]}>
            <Pressable accessibilityRole="link" style={styles.resourceAction} onPress={() => void Linking.openURL(resource.url)}><Text style={[styles.actionText, en && styles.ltr]}>{t('فتح المورد', 'Open resource')} ↗</Text></Pressable>
            <Pressable accessibilityRole="checkbox" style={[styles.resourceAction, progress.progress[resource.id] && styles.completed]} disabled={!progress.ready || progress.busy} accessibilityState={{ checked: Boolean(progress.progress[resource.id]), disabled: !progress.ready || progress.busy }} onPress={() => void progress.change(resource.id, !progress.progress[resource.id])}>
              <Text style={[styles.actionText, en && styles.ltr]}>{progress.progress[resource.id] ? `✓ ${t('مكتمل', 'Completed')}` : `□ ${t('أكملت المورد', 'Mark complete')}`}</Text>
            </Pressable>
          </View>
        </View>)}
      </View>;
    })}
    {match.experience.state === 'gap' || match.experience.state === 'unknown' ? <><Text style={[ui.heading, en && styles.ltr]}>{t('الخبرة المرتبطة بالوظيفة', 'Relevant experience')}</Text><Text style={[ui.text, en && styles.ltr]}>{match.experience.message}</Text><Text style={[ui.note, en && styles.ltr]}>{t('أضف خبرتك الفعلية وتواريخها؛ المشروع أو الدورة لا يُحتسب سنوات خبرة.', 'Add your actual experience and dates; a project or course does not count as years of work experience.')}</Text></> : null}
    {match.education.state === 'gap' || match.education.state === 'unknown' ? <><Text style={[ui.heading, en && styles.ltr]}>{t('المؤهل والتخصص', 'Education and major')}</Text><Text style={[ui.text, en && styles.ltr]}>{match.education.message}</Text><Text style={[ui.note, en && styles.ltr]}>{t('راجع شرط المؤهل والبدائل المذكورة في الإعلان.', 'Review the degree requirement and accepted alternatives in the listing.')}</Text></> : null}
    {match.missing.length > 0 && match.preferredMissing.length ? <Text style={[ui.note, en && styles.ltr]}>{t('مهارات إضافية مفضلة:', 'Additional preferred skills:')} {match.preferredMissing.map(item => item.name).join(en ? ', ' : '، ')}.</Text> : null}
    {progress.error ? <Text style={ui.note}>{progress.error}</Text> : null}
  </View>;
}

const styles = createAdaptiveStyles(() => ({
  ltr: { textAlign: 'left', writingDirection: 'ltr' },
  rowLtr: { flexDirection: 'row' },
  planCard: { padding: 16, gap: 13 },
  header: { gap: 4, paddingBottom: 11, borderBottomWidth: 1, borderBottomColor: colors.border },
  jobLabel: { color: colors.muted, fontSize: 13, lineHeight: 19, textAlign: 'right' },
  gapItem: { gap: 9, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 12 },
  gapTitleRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 9 },
  number: { width: 27, height: 27, borderRadius: 14, backgroundColor: colors.mint, color: colors.primary, textAlign: 'center', textAlignVertical: 'center', fontSize: 14, fontWeight: '800', overflow: 'hidden' },
  gapTitle: { flex: 1, color: colors.ink, fontSize: 16, lineHeight: 22, fontWeight: '700', textAlign: 'right' },
  instruction: { fontSize: 14, lineHeight: 21 },
  evidence: { gap: 4, padding: 10, borderRadius: 10, backgroundColor: colors.surface },
  evidenceLabel: { color: colors.muted, fontSize: 11, lineHeight: 16, fontWeight: '700', textAlign: 'right' },
  resource: { gap: 7, padding: 11, borderRadius: 12, backgroundColor: colors.surface },
  resourceTitle: { color: colors.ink, fontSize: 15, lineHeight: 21, fontWeight: '700', textAlign: 'right' },
  resourceMeta: { color: colors.primary, fontSize: 12, lineHeight: 18, fontWeight: '600', textAlign: 'right' },
  resourceActions: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 7, marginTop: 3 },
  resourceAction: { minHeight: 38, justifyContent: 'center', borderRadius: 10, backgroundColor: colors.mint, paddingHorizontal: 10, paddingVertical: 7 },
  completed: { backgroundColor: colors.soft },
  actionText: { color: colors.primary, fontSize: 12, lineHeight: 18, fontWeight: '700', textAlign: 'center' },
}));
