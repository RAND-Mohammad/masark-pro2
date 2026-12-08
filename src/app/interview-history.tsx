import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, createAdaptiveStyles, ui } from '../constants/design';
import { useAppPreferences } from '../contexts/app-preferences-context';
import { readInterviewHistory, removeInterviewResult } from '../utils/interview-history';
import { groupInterviewSessions, type InterviewKind } from '../utils/interview-sessions';
import type { InterviewResult } from '../utils/interview-types';

// Practice interviews over time: a score trend, a filter by interview type, and each interview's answers.
const familyNames: Record<string, { ar: string; en: string }> = {
  C01: { ar: 'تطوير البرمجيات', en: 'Software development' },
  C02: { ar: 'تحليل البيانات وذكاء الأعمال', en: 'Data analysis & BI' },
  C03: { ar: 'علم البيانات', en: 'Data science' },
  C04: { ar: 'الذكاء الاصطناعي', en: 'Artificial intelligence' },
  C05: { ar: 'الأمن السيبراني', en: 'Cybersecurity' },
  C06: { ar: 'الشبكات', en: 'Networking' },
  C07: { ar: 'قواعد البيانات وهندسة البيانات', en: 'Database & data engineering' },
  C08: { ar: 'تقنية المعلومات والعمليات', en: 'IT & operations' },
  C09: { ar: 'تحليل الأنظمة والأعمال', en: 'Systems & business analysis' },
};
const GOAL = 70;
type Filter = 'all' | InterviewKind;

export default function InterviewHistoryScreen() {
  const router = useRouter();
  const { language } = useAppPreferences();
  const en = language === 'en';
  const text = (ar: string, english: string) => en ? english : ar;
  const align = en ? 'left' as const : 'right' as const;
  const row = en ? 'row' as const : 'row-reverse' as const;
  const [history, setHistory] = useState<InterviewResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [openSession, setOpenSession] = useState('');
  const [openAnswer, setOpenAnswer] = useState('');
  const [confirmId, setConfirmId] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try { setHistory(await readInterviewHistory()); setError(''); }
    catch { setError(en ? 'Could not load practice history. Try again.' : 'تعذر تحميل سجل التدريب. إعادة المحاولة متاحة.'); }
    finally { setLoading(false); }
  }, [en]);
  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const sessions = useMemo(() => groupInterviewSessions(history), [history]);
  const visible = filter === 'all' ? sessions : sessions.filter(item => item.kind === filter);
  const trend = sessions.slice(0, 8).reverse();
  const kindName = (kind: InterviewKind) => ({ technical: text('تقنية', 'Technical'), behavioral: text('سلوكية', 'Behavioral'), mixed: text('مختلطة', 'Mixed') })[kind];
  const count = (n: number) => en ? (n === 1 ? '1 question' : `${n} questions`) : n === 1 ? 'سؤال واحد' : n === 2 ? 'سؤالان' : `${n} ${n <= 10 ? 'أسئلة' : 'سؤالًا'}`;
  const date = (iso: string) => new Date(iso).toLocaleDateString(en ? 'en-US' : 'ar-SA', { day: 'numeric', month: 'short' });
  const filters: { id: Filter; label: string }[] = [
    { id: 'all', label: text('الكل', 'All') }, { id: 'technical', label: kindName('technical') },
    { id: 'behavioral', label: kindName('behavioral') }, { id: 'mixed', label: kindName('mixed') },
  ];

  async function remove(id: string) {
    if (busy) return;
    setBusy(true);
    try { setHistory(await removeInterviewResult(id)); setConfirmId(''); setOpenAnswer(''); setError(''); }
    catch { setError(text('تعذر حذف النتيجة.', 'Could not remove the result.')); }
    finally { setBusy(false); }
  }

  function renderAnswer(item: InterviewResult) {
    const opened = openAnswer === item.id;
    return <View key={item.id} style={styles.answer}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: opened }} onPress={() => { setOpenAnswer(opened ? '' : item.id); setConfirmId(''); }} style={[styles.answerHead, { flexDirection: row }]}>
        <Text style={[styles.answerScore, item.score < GOAL && styles.lowText]}>{item.score}</Text>
        <Text numberOfLines={opened ? undefined : 2} style={[styles.answerQuestion, { textAlign: align }]}>{item.question}</Text>
      </Pressable>
      {opened ? <View style={styles.details}>
        <Text style={[styles.detailLabel, { textAlign: align }]}>{text('الإجابة', 'The answer')}</Text>
        <Text style={[ui.text, { textAlign: align }]}>{item.answer}</Text>
        {item.strengths.length ? <><Text style={[styles.detailLabel, { textAlign: align }]}>{text('نقاط قوة', 'Strengths')}</Text>{item.strengths.map((value, i) => <Text key={`s${i}`} style={[styles.bullet, { textAlign: align }]}>• {value}</Text>)}</> : null}
        {item.improvements.length ? <><Text style={[styles.detailLabel, { textAlign: align }]}>{text('للتطوير', 'To improve')}</Text>{item.improvements.map((value, i) => <Text key={`i${i}`} style={[styles.bullet, { textAlign: align }]}>• {value}</Text>)}</> : null}
        <Text style={[ui.note, { textAlign: align }]}>{`${item.mode === 'ai' ? text('تقييم بالذكاء الاصطناعي', 'AI evaluation') : text('تقييم محلي', 'Local evaluation')} · ${item.feedback}`}</Text>
        {confirmId === item.id ? <View style={styles.confirm}>
          <Text style={[ui.text, { textAlign: align }]}>{text('حذف هذا التقييم نهائيًا من السجل؟', 'Permanently remove this evaluation from history?')}</Text>
          <View style={[styles.confirmRow, { flexDirection: row }]}>
            <Pressable accessibilityRole="button" disabled={busy} onPress={() => void remove(item.id)} style={[styles.deleteButton, styles.flex]}><Text style={styles.deleteButtonText}>{text('تأكيد الحذف', 'Confirm delete')}</Text></Pressable>
            <Pressable accessibilityRole="button" disabled={busy} onPress={() => setConfirmId('')} style={[styles.cancelButton, styles.flex]}><Text style={styles.cancelText}>{text('إلغاء', 'Cancel')}</Text></Pressable>
          </View>
        </View> : <Pressable accessibilityRole="button" onPress={() => setConfirmId(item.id)}><Text style={[styles.deleteLink, { textAlign: align }]}>{text('حذف هذه النتيجة', 'Delete this result')}</Text></Pressable>}
      </View> : null}
    </View>;
  }

  return <SafeAreaView edges={['top', 'left', 'right']} style={ui.screen}>
    <ScrollView contentContainerStyle={ui.content}>
      <Pressable accessibilityRole="button" onPress={() => router.canGoBack() ? router.back() : router.replace('/interview' as never)}>
        <Text style={[ui.link, { textAlign: align }]}>{text('رجوع', 'Back')}</Text>
      </Pressable>
      <Text style={[ui.title, { textAlign: align }]}>{text('سجل المقابلات', 'Interview history')}</Text>

      {loading ? <View style={ui.card}><Text style={[ui.text, { textAlign: align }]}>{text('جارٍ تحميل النتائج…', 'Loading results…')}</Text></View> : null}
      {error ? <View style={styles.errorCard}><Text accessibilityRole="alert" style={[styles.error, { textAlign: align }]}>{error}</Text><Pressable accessibilityRole="button" onPress={() => void load()}><Text style={[ui.link, { textAlign: align }]}>{text('إعادة المحاولة', 'Try again')}</Text></Pressable></View> : null}

      {!loading && !error && sessions.length > 0 ? <>
        <View style={ui.card}>
          <View style={[styles.spaceRow, { flexDirection: row }]}>
            <Text style={[styles.sectionTitle, { textAlign: align }]}>{text('تطوّر النتيجة', 'Score over time')}</Text>
            {trend.length > 1 ? <Text style={styles.delta}>{(() => { const d = trend.at(-1)!.score - trend[0].score; return d > 0 ? text(`+${d} من أول مقابلة`, `+${d} since the first`) : d < 0 ? text(`${d} من أول مقابلة`, `${d} since the first`) : text('بدون تغيير', 'No change'); })()}</Text> : null}
          </View>
          <View accessible accessibilityLabel={`${text('النتائج من الأقدم للأحدث', 'Scores, oldest to newest')}: ${trend.map(item => item.score).join('، ')}`} style={[styles.chart, { flexDirection: row }]}>
            <View pointerEvents="none" style={[styles.goalLine, { bottom: 20 + GOAL }]} />
            {trend.map((item, i) => <View key={item.id} style={styles.barColumn}>
              <View style={[styles.bar, { height: Math.max(4, item.score) }, item.score < GOAL && styles.barLow, i === trend.length - 1 && styles.barLatest]} />
              <Text style={[styles.barLabel, i === trend.length - 1 && styles.barLabelLatest]}>{item.score}</Text>
            </View>)}
          </View>
          <Text style={[ui.note, { textAlign: align }]}>{text(`الخط المنقط هو الهدف ${GOAL}.`, `The dotted line is the ${GOAL} goal.`)}</Text>
        </View>

        <View accessibilityRole="tablist" style={[styles.filters, { flexDirection: row }]}>
          {filters.map(item => <Pressable key={item.id} accessibilityRole="tab" accessibilityState={{ selected: filter === item.id }} onPress={() => setFilter(item.id)} style={[styles.filter, filter === item.id && styles.filterActive]}>
            <Text style={[styles.filterText, filter === item.id && styles.filterTextActive]}>{item.label}</Text>
          </Pressable>)}
        </View>

        <View style={styles.list}>
          {visible.map(item => {
            const opened = openSession === item.id;
            const family = familyNames[item.careerId]?.[en ? 'en' : 'ar'] ?? item.careerId;
            return <View key={item.id} style={styles.sessionCard}>
              <Pressable accessibilityRole="button" accessibilityState={{ expanded: opened }} onPress={() => { setOpenSession(opened ? '' : item.id); setOpenAnswer(''); setConfirmId(''); }} style={[styles.sessionHead, { flexDirection: row }]}>
                <View style={[styles.scoreTile, item.score >= GOAL ? styles.tileGood : item.score >= 55 ? styles.tileMid : styles.tileLow]}><Text style={[styles.tileText, item.score < 55 && styles.lowText]}>{item.score}</Text></View>
                <View style={styles.flex}>
                  <Text style={[styles.sessionTitle, { textAlign: align }]}>{text(`مقابلة ${kindName(item.kind)} · ${family}`, `${kindName(item.kind)} interview · ${family}`)}</Text>
                  <Text style={[styles.sessionMeta, { textAlign: align }]}>{`${date(item.endedAt)} · ${count(item.answers.length)}`}</Text>
                </View>
                <Text style={styles.chevron}>{opened ? '−' : '+'}</Text>
              </Pressable>
              {opened ? <View style={styles.answers}>{item.answers.map(renderAnswer)}</View> : null}
            </View>;
          })}
          {visible.length === 0 ? <Text style={[ui.note, styles.center]}>{text('لا توجد مقابلات من هذا النوع بعد.', 'No interviews of this type yet.')}</Text> : null}
        </View>
        <Pressable accessibilityRole="button" style={ui.button} onPress={() => router.push('/interview' as never)}><Text style={ui.buttonText}>{text('مقابلة جديدة', 'New interview')}</Text></Pressable>
      </> : null}

      {!loading && !error && sessions.length === 0 ? <View style={styles.empty}>
        <View style={styles.emptyIcon}><Text style={styles.emptyGlyph}>↗</Text></View>
        <Text style={[ui.heading, { textAlign: align }]}>{text('أول مقابلة تدريبية بداية جديدة.', 'Your first practice interview is a fresh start.')}</Text>
        <Text style={[ui.text, { textAlign: align }]}>{text('تظهر النتائج هنا بعد أول مقابلة، مع تطوّرها من مرة لمرة.', 'Results appear here after your first interview, with how they change over time.')}</Text>
        <Pressable accessibilityRole="button" style={ui.button} onPress={() => router.push('/interview' as never)}><Text style={ui.buttonText}>{text('بدء أول مقابلة', 'Start the first interview')}</Text></Pressable>
      </View> : null}

      <Text style={[ui.note, { textAlign: align }]}>{text('السجل خاص بهذا الجهاز أو الحساب. التقييم إرشادي للتدريب، وليس تقييم جهة توظيف.', 'History stays within this device or account. Feedback is practice guidance, not an employer assessment.')}</Text>
    </ScrollView>
  </SafeAreaView>;
}

const styles = createAdaptiveStyles(() => ({
  flex: { flex: 1 },
  center: { textAlign: 'center' as const },
  spaceRow: { justifyContent: 'space-between' as const, alignItems: 'center' as const, gap: 8 },
  sectionTitle: { color: colors.navy, fontSize: 15, fontWeight: '700' as const },
  delta: { color: colors.primary, fontSize: 12, fontWeight: '700' as const },
  chart: { height: 130, alignItems: 'flex-end' as const, justifyContent: 'space-around' as const, paddingTop: 10 },
  goalLine: { position: 'absolute' as const, left: 0, right: 0, borderTopWidth: 1, borderStyle: 'dashed' as const, borderColor: colors.border },
  barColumn: { alignItems: 'center' as const, gap: 4, width: 30 },
  bar: { width: 18, borderRadius: 6, backgroundColor: colors.primary },
  barLow: { backgroundColor: colors.gold },
  barLatest: { backgroundColor: colors.contrastAccent },
  barLabel: { color: colors.muted, fontSize: 11, height: 16 },
  barLabelLatest: { color: colors.navy, fontWeight: '700' as const },
  filters: { gap: 6, flexWrap: 'wrap' as const },
  filter: { minHeight: 36, paddingHorizontal: 14, borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, justifyContent: 'center' as const },
  filterActive: { backgroundColor: colors.navy, borderColor: colors.navy },
  filterText: { color: colors.ink, fontSize: 13, fontWeight: '600' as const },
  filterTextActive: { color: colors.surface, fontWeight: '700' as const },
  list: { gap: 8 },
  sessionCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 16, overflow: 'hidden' as const },
  sessionHead: { alignItems: 'center' as const, gap: 12, padding: 12, minHeight: 52 },
  scoreTile: { width: 46, height: 46, borderRadius: 14, alignItems: 'center' as const, justifyContent: 'center' as const },
  tileGood: { backgroundColor: colors.mint },
  tileMid: { backgroundColor: colors.soft },
  tileLow: { backgroundColor: colors.warningSurface },
  tileText: { color: colors.primary, fontSize: 16, fontWeight: '700' as const },
  lowText: { color: colors.gold },
  sessionTitle: { color: colors.ink, fontSize: 14, fontWeight: '600' as const },
  sessionMeta: { color: colors.muted, fontSize: 12 },
  chevron: { color: colors.muted, fontSize: 18 },
  answers: { borderTopWidth: 1, borderColor: colors.border },
  answer: { borderBottomWidth: 1, borderColor: colors.soft },
  answerHead: { alignItems: 'center' as const, gap: 10, paddingHorizontal: 14, paddingVertical: 10, minHeight: 44 },
  answerScore: { width: 30, color: colors.primary, fontSize: 14, fontWeight: '700' as const, textAlign: 'center' as const },
  answerQuestion: { flex: 1, color: colors.ink, fontSize: 13, lineHeight: 20 },
  details: { paddingHorizontal: 14, paddingBottom: 12, gap: 6 },
  detailLabel: { color: colors.ink, fontSize: 13, fontWeight: '700' as const, marginTop: 4 },
  bullet: { color: colors.muted, fontSize: 13, lineHeight: 20 },
  confirm: { backgroundColor: colors.errorSurface, borderRadius: 12, padding: 10, gap: 8 },
  confirmRow: { gap: 8 },
  deleteButton: { minHeight: 44, borderRadius: 12, backgroundColor: colors.error, alignItems: 'center' as const, justifyContent: 'center' as const },
  deleteButtonText: { color: colors.onPrimary, fontSize: 13, fontWeight: '700' as const },
  cancelButton: { minHeight: 44, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center' as const, justifyContent: 'center' as const },
  cancelText: { color: colors.ink, fontSize: 13, fontWeight: '600' as const },
  deleteLink: { color: colors.error, fontSize: 13, paddingVertical: 8 },
  empty: { gap: 14 },
  emptyIcon: { width: 104, height: 104, borderRadius: 52, alignSelf: 'center' as const, alignItems: 'center' as const, justifyContent: 'center' as const, backgroundColor: colors.mint },
  emptyGlyph: { color: colors.primary, fontSize: 50, fontWeight: '300' as const },
  errorCard: { backgroundColor: colors.errorSurface, borderWidth: 1, borderColor: colors.errorBorder, borderRadius: 17, padding: 15, gap: 4 },
  error: { color: colors.error, fontSize: 14, lineHeight: 21 },
}));
