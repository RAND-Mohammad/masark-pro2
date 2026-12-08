import { useRouter } from 'expo-router';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { colors, createAdaptiveStyles, ui } from '../constants/design';
import { useAppPreferences } from '../contexts/app-preferences-context';
import type { getCareerMatches } from '../utils/path-matching';
import { PRACTICAL_POINTS, type calculateCareerReadiness } from '../utils/path-readiness';
import { displayPathSkillName as displaySkillName } from '../utils/path-labels';

type CareerMatch = ReturnType<typeof getCareerMatches>[number];
type Readiness = ReturnType<typeof calculateCareerReadiness>;
type Row = { label: string; badge?: string; value: string; ratio: number; missing?: { text: string; route: '/profile-interests' | '/profile' | '/upload-cv' } };

// The single change that would add the most readiness points now.
export function nextReadinessStep(readiness: Readiness, en: boolean) {
  const options: { text: string; points: number }[] = [];
  const core = readiness.skillReport.core.length;
  const firstMissing = readiness.skillReport.missingCore[0];
  if (firstMissing && core) options.push({ text: en ? `Document the skill “${firstMissing.name}”` : `توثيق مهارة «${displaySkillName(firstMissing.name)}»`, points: readiness.weights.skills / core });
  if (readiness.evidence.projects < PRACTICAL_POINTS.maxProjects) options.push({ text: en ? 'Add a project related to this path to your CV' : 'إضافة مشروع مرتبط بالمسار إلى السيرة', points: PRACTICAL_POINTS.perProject });
  if (!readiness.evidence.experiences) options.push({ text: en ? 'Add experience or training related to this path' : 'إضافة خبرة أو تدريب مرتبط بالمسار', points: PRACTICAL_POINTS.experience });
  return options.sort((a, b) => b.points - a.points)[0] ?? null;
}

function fitRows(match: CareerMatch, en: boolean): Row[] {
  const t = (ar: string, english: string) => en ? english : ar;
  const ratio = (key: keyof CareerMatch['breakdown']) => match.breakdown[key] / 100;
  const choice = (key: 'interests' | 'personality') => ratio(key) >= 1 ? t('متوافقة ✓', 'Matches ✓') : ratio(key) > 0 ? t('متوافقة جزئيًا', 'Partly matches') : t('لا تخص هذا المسار', 'Not related to this path');
  const missingText = t('لم تُضف بعد', 'Not added yet');
  return [
    match.hasSkills ? { label: t('المهارات', 'Skills'), badge: t('الأهم', 'Most important'), value: `${match.matched} ${t('من', 'of')} ${match.total} ${t('أساسية', 'core')}${match.matchedAdditional ? ` + ${match.matchedAdditional} ${t('إضافية', 'extra')}` : ''}`, ratio: ratio('skills') }
      : { label: t('المهارات', 'Skills'), badge: t('الأهم', 'Most important'), value: '', ratio: 0, missing: { text: t('لم تُضف بعد، والنسبة ما تنحسب بدونها', 'Not added yet; the match needs them'), route: '/upload-cv' } },
    match.hasEducation
      ? { label: t('التعليم', 'Education'), value: match.educationMatched ? t('متوافق ✓', 'Related ✓') : t('تخصص غير مرتبط', 'Unrelated major'), ratio: ratio('education') }
      : { label: t('التعليم', 'Education'), value: '', ratio: 0, missing: { text: missingText, route: '/profile' } },
    { label: t('المشاريع والخبرات', 'Projects and experience'), value: match.projects || match.experiences ? `${match.projects} ${t('مشروع', 'project(s)')} · ${match.experiences} ${t('خبرة مرتبطة', 'related experience')}` : t('لا يوجد دليل مرتبط بعد', 'No related evidence yet'), ratio: ratio('practical') },
    match.missingFactors.includes('interests')
      ? { label: t('الاهتمامات', 'Interests'), value: '', ratio: 0, missing: { text: missingText, route: '/profile-interests' } }
      : { label: t('الاهتمامات', 'Interests'), value: choice('interests'), ratio: ratio('interests') },
    match.missingFactors.includes('personality')
      ? { label: t('السمات الشخصية', 'Personal traits'), value: '', ratio: 0, missing: { text: missingText, route: '/profile-interests' } }
      : { label: t('السمات الشخصية', 'Personal traits'), value: choice('personality'), ratio: ratio('personality') },
  ];
}

function readinessRows(r: Readiness, en: boolean): Row[] {
  const t = (ar: string, english: string) => en ? english : ar;
  const e = r.evidence; const w = r.weights; const of = t('من', 'of');
  return [
    { label: t('المهارات الأساسية', 'Core skills'), badge: t('الأهم', 'Most important'), value: `${r.breakdown.skills} ${of} ${w.skills} · ${r.skillReport.matchedCore.length} ${of} ${r.skillReport.core.length}`, ratio: r.breakdown.skills / w.skills },
    { label: t('المشاريع والخبرة', 'Projects and experience'), value: `${r.breakdown.practical} ${of} ${w.practical} · ${e.projects} ${t('مشروع', 'project(s)')}${e.experiences ? t(' وخبرة', ' + experience') : ''}`, ratio: r.breakdown.practical / w.practical },
    { label: t('التعليم', 'Education'), value: `${r.breakdown.academic} ${of} ${w.academic} · ${[e.hasEducation ? t('مؤهل', 'degree') : t('بدون مؤهل', 'no degree'), e.relevantMajor ? t('تخصص مرتبط', 'related major') : t('تخصص غير مرتبط', 'unrelated major'), e.gpaPoints ? t(`معدل ${e.gpaPoints} نقاط`, `GPA ${e.gpaPoints} pts`) : t('بدون معدل', 'no GPA')].join(' · ')}`, ratio: r.breakdown.academic / w.academic },
    { label: t('الشهادات والدورات', 'Certificates and courses'), value: `${r.breakdown.credentials} ${of} ${w.credentials} · ${e.hasCertification ? t('شهادة ✓', 'certificate ✓') : t('بدون شهادة', 'no certificate')} · ${e.completedResources} ${of} ${e.totalResources} ${t('دورات', 'courses')}`, ratio: r.breakdown.credentials / w.credentials },
  ];
}

export function ScoreExplanationSheet({ visible, onClose, match, readiness }: { visible: boolean; onClose: () => void; match?: CareerMatch | null; readiness?: Readiness | null }) {
  const router = useRouter();
  const en = useAppPreferences().language === 'en';
  const t = (ar: string, english: string) => en ? english : ar;
  const mode = readiness ? 'readiness' : 'fit';
  const rows = readiness ? readinessRows(readiness, en) : match ? fitRows(match, en) : [];
  const next = readiness ? nextReadinessStep(readiness, en) : null;
  const open = (route: '/profile-interests' | '/profile' | '/upload-cv') => { onClose(); router.push(route as never); };
  return <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <View style={styles.backdrop}>
      <Pressable accessibilityLabel={t('إغلاق الشرح', 'Close explanation')} style={styles.dismiss} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <ScrollView contentContainerStyle={styles.body}>
          <View style={[styles.header, en && styles.rowLtr]}>
            <Text style={[styles.title, en && styles.ltr]}>{mode === 'fit' ? t('كيف حسبنا التطابق؟', 'How did we calculate the match?') : t('كيف حسبنا الجاهزية؟', 'How did we calculate readiness?')}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={t('إغلاق', 'Close')} onPress={onClose} style={styles.close}><Text style={styles.closeText}>×</Text></Pressable>
          </View>
          <Text style={[ui.text, en && styles.ltr]}>{mode === 'fit'
            ? t('نقارن ملفك بخمسة أشياء. المهارات هي الأهم، لذلك لها التأثير الأكبر على النسبة.', 'We compare your profile with five things. Skills matter most, so they have the biggest effect.')
            : t(`الجاهزية من 100 نقطة، وتقيس قربك من التوظيف في هذا المسار. مجموعك الآن ${readiness?.score ?? 0} نقطة.`, `Readiness is out of 100 points and shows how close you are to being hired for this path. Your total is ${readiness?.score ?? 0} points.`)}</Text>
          {rows.map(row => row.missing
            ? <View key={row.label} style={[styles.warning, en && styles.rowLtr]}>
                <View style={{ flex: 1 }}><Text style={[styles.rowLabel, en && styles.ltr]}>{row.label}</Text><Text style={[styles.warningText, en && styles.ltr]}>{row.missing.text}</Text></View>
                <Pressable accessibilityRole="button" onPress={() => open(row.missing!.route)} style={styles.addButton}><Text style={styles.addText}>{t('إضافة', 'Add')}</Text></Pressable>
              </View>
            : <View key={row.label} style={styles.factor}>
                <View style={[styles.factorHeader, en && styles.rowLtr]}>
                  <View style={[styles.labelRow, en && styles.rowLtr]}><Text style={[styles.rowLabel, en && styles.ltr]}>{row.label}</Text>{row.badge ? <Text style={styles.badge}>{row.badge}</Text> : null}</View>
                  <Text style={[styles.rowValue, en && styles.ltr]}>{row.value}</Text>
                </View>
                <View style={[styles.track, en && styles.trackLtr]}><View style={[styles.fill, { width: `${Math.round(Math.max(0, Math.min(1, row.ratio)) * 100)}%` }]} /></View>
              </View>)}
          {next ? <View style={styles.info}><Text style={[styles.infoText, en && styles.ltr]}>{t(`أكثر خطوة ترفع جاهزيتك الآن: ${next.text} (+${Math.round(next.points)} نقاط تقريبًا).`, `The step that raises your readiness most right now: ${next.text} (about +${Math.round(next.points)} points).`)}</Text></View> : null}
          <View style={styles.info}><Text style={[styles.infoText, en && styles.ltr]}>{mode === 'fit'
            ? t('كل ما اكتمل ملفك صار الترتيب أدق. التطابق يساعدك تختار، ولا يعني ضمان القبول الوظيفي.', 'The more complete your profile, the more accurate the order. The match helps you choose; it is not a hiring guarantee.')
            : t('الاهتمامات والسمات تدخل في التطابق فقط، لأنها تبيّن مناسبة المسار لك ولا تقرّبك من الوظيفة. الجاهزية تقدير إرشادي وليست ضمان توظيف.', 'Interests and traits count toward the match only: they show fit, not readiness for the job. Readiness is guidance, not a hiring guarantee.')}</Text></View>
          <Pressable accessibilityRole="button" style={ui.button} onPress={onClose}><Text style={ui.buttonText}>{t('فهمت', 'Got it')}</Text></Pressable>
        </ScrollView>
      </View>
    </View>
  </Modal>;
}

const styles = createAdaptiveStyles(() => ({
  backdrop: { flex: 1, justifyContent: 'flex-end' as const, backgroundColor: 'rgba(8, 20, 28, 0.45)' },
  dismiss: { flex: 1 },
  sheet: { width: '100%', maxWidth: 520, alignSelf: 'center' as const, maxHeight: '86%', backgroundColor: colors.surface, borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: 18, paddingTop: 10, paddingBottom: 18 },
  handle: { width: 44, height: 5, borderRadius: 3, backgroundColor: colors.border, alignSelf: 'center' as const, marginBottom: 8 },
  body: { gap: 13, paddingBottom: 8 },
  header: { flexDirection: 'row-reverse' as const, alignItems: 'center' as const, gap: 10 },
  title: { flex: 1, color: colors.navy, fontSize: 20, lineHeight: 28, fontWeight: '700', textAlign: 'right' as const },
  close: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.soft, alignItems: 'center' as const, justifyContent: 'center' as const },
  closeText: { color: colors.ink, fontSize: 22, lineHeight: 24 },
  factor: { gap: 6 },
  factorHeader: { flexDirection: 'row-reverse' as const, alignItems: 'center' as const, justifyContent: 'space-between' as const, gap: 10 },
  labelRow: { flexDirection: 'row-reverse' as const, alignItems: 'center' as const, gap: 6 },
  rowLabel: { color: colors.ink, fontSize: 14, lineHeight: 20, fontWeight: '700', textAlign: 'right' as const },
  rowValue: { flexShrink: 1, color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: 'left' as const },
  badge: { backgroundColor: colors.contrastPanel, color: colors.contrastOnPanel, fontSize: 10, fontWeight: '700', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' as const },
  track: { height: 7, borderRadius: 999, backgroundColor: colors.track, overflow: 'hidden' as const, flexDirection: 'row-reverse' as const },
  trackLtr: { flexDirection: 'row' as const },
  fill: { height: '100%', borderRadius: 999, backgroundColor: colors.primary },
  warning: { flexDirection: 'row-reverse' as const, alignItems: 'center' as const, gap: 12, backgroundColor: colors.warningSurface, borderWidth: 1, borderColor: colors.warningBorder, borderRadius: 14, padding: 13 },
  warningText: { color: colors.gold, fontSize: 12, lineHeight: 18, textAlign: 'right' as const, marginTop: 2 },
  addButton: { minHeight: 36, justifyContent: 'center' as const, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 14 },
  addText: { color: colors.ink, fontSize: 13, fontWeight: '600' },
  info: { backgroundColor: colors.successSurface, borderRadius: 14, padding: 13 },
  infoText: { color: colors.ink, fontSize: 13, lineHeight: 21, textAlign: 'right' as const },
  rowLtr: { flexDirection: 'row' as const },
  ltr: { textAlign: 'left' as const, writingDirection: 'ltr' as const },
}));
