import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, ui, createAdaptiveStyles} from '../constants/design';
import { jobPathById, jobPaths } from '../constants/job-paths';
import { usePersonalProfile } from '../hooks/use-personal-profile';
import { useSkillProfile } from '../hooks/use-skill-profile';
import { getCareerMatches } from '../utils/path-matching';
import { pathCareerTitle } from '../utils/path-labels';
import { marketRowLabel } from '../utils/market-skills';
import { useMarketSkills } from '../hooks/use-market-skills';
import { useAppPreferences } from '../contexts/app-preferences-context';
import Svg, { Circle } from 'react-native-svg';
import { MasarakIcon } from '../components/masarak-icon';
import { CareerPathSteps } from '../components/career-path-steps';
import { DisclosureCard } from '../components/disclosure-card';
import { prepareNetworkingConfirmationOnce } from '../utils/skill-profile';
import { useLearningProgress } from '../hooks/use-learning-progress';
import { useProfessionalCertifications } from '../hooks/use-professional-certifications';
import { calculateCareerReadiness, CREDENTIAL_POINTS, PRACTICAL_POINTS } from '../utils/path-readiness';
import { pathCertificationsFor } from '../constants/path-certifications';
import { professionalCertificationCopy } from '../constants/professional-certifications';
import { readLearningSchedule } from '../utils/learning-schedule';
import { DEFAULT_HOURS_PER_WEEK, learningOrder, weeksText } from '../utils/learning-estimate';
import { ScoreExplanationSheet } from '../components/score-explanation-sheet';

export default function ReadinessScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const profileState = useSkillProfile();
  const { ready: profileReady, setProfile } = profileState;
  const [savingSkillId, setSavingSkillId] = useState('');
  const marketSkills = useMarketSkills();
  const [skillUpdateError, setSkillUpdateError] = useState('');
  const personalState = usePersonalProfile();
  const progressState = useLearningProgress();
  const certificationState = useProfessionalCertifications();
  const [showReadiness, setShowReadiness] = useState(false);
  // The first step is open by default; '' closes all.
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [hoursPerWeek, setHoursPerWeek] = useState(DEFAULT_HOURS_PER_WEEK);
  useEffect(() => {
    let active = true;
    void readLearningSchedule().then(value => { if (active && value) setHoursPerWeek(value.hoursPerWeek); }).catch(() => undefined);
    return () => { active = false; };
  }, []);
  const { language } = useAppPreferences();
  const en = language === 'en';
  const text = (ar: string, english: string) => en ? english : ar;
  useEffect(() => {
    if (!profileReady) return;
    let active = true;
    void prepareNetworkingConfirmationOnce()
      .then(profile => { if (active && profile) setProfile(profile); })
      .catch(() => { if (active) setSkillUpdateError(en ? 'Could not prepare skill confirmation.' : 'تعذر تجهيز تأكيد المهارات.'); });
    return () => { active = false; };
  }, [profileReady, setProfile, en]);

  const toggleSkill = async (skillId: string, selected: boolean) => {
    if (savingSkillId) return;
    setSavingSkillId(skillId);
    setSkillUpdateError('');
    // Confirms a concrete skill (for example SQL) on the path screens; skills found in the CV stay as they are.
    try { await marketSkills.toggle(skillId, !selected); }
    catch { setSkillUpdateError(text('تعذر حفظ المهارة. حاول مرة ثانية.', 'Could not save this skill. Try again.')); }
    finally { setSavingSkillId(''); }
  };
  const profile = profileState.profile;
  const personal = personalState.personal;
  const matches = getCareerMatches({
    skillProfile: profile,
    personal,
    marketSkills: marketSkills.confirmed,
  });
  const requestedId = typeof params.id === 'string' ? params.id : '';
  const requestedPath = jobPathById(requestedId)
    ?? jobPaths.find(path => path.baseCareerId === requestedId)
    ?? null;
  const goalPath = jobPathById(personal?.careerGoal)
    ?? jobPaths.find(path => path.baseCareerId === personal?.careerGoal)
    ?? null;
  const bestPath = jobPathById(matches[0]?.career_id)
    ?? jobPaths.find(path => path.baseCareerId === matches[0]?.career_id)
    ?? jobPaths[0];
  const career = requestedPath ?? goalPath ?? bestPath;
  const loading = !profileState.ready || !personalState.ready || !progressState.ready || !certificationState.ready || !marketSkills.ready;
  const error = profileState.error || personalState.error;
  // After choosing a path the number is readiness: the same number as the home screen.
  const readiness = career ? calculateCareerReadiness(career.id, { skillProfile: profile, personal, learningProgress: progressState.progress, professionalCertifications: certificationState.achieved, marketSkills: marketSkills.confirmed }) : null;
  // Concrete job-ad skills of this title (the same report the readiness number uses).
  const gap = readiness?.skillReport ?? null;
  const score = readiness?.score ?? null;
  const order = readiness ? learningOrder(readiness.skillReport.core, readiness.skillReport.missingCore.map(skill => skill.skill_id), hoursPerWeek) : null;
  const matched = gap?.matchedCore ?? [];
  const missing = gap?.missingCore ?? [];
  const total = matched.length + missing.length;

  // What the plan adds: learning every missing core skill fills the skills part.
  const projected = readiness && score !== null ? Math.min(100, score - readiness.breakdown.skills + readiness.weights.skills) : null;
  const pointsPerSkill = readiness && readiness.skillReport.core.length ? readiness.weights.skills / readiness.skillReport.core.length : 0;
  const pointsText = (value: number) => `+${Number.isInteger(value) ? value : Math.round(value * 10) / 10}`;
  const milestoneState = (order?.rows ?? []).reduce((state, row) => {
    const startWeek = Math.floor(state.hours / hoursPerWeek) + 1;
    const hours = state.hours + row.hours;
    const endWeek = Math.max(startWeek, Math.ceil(hours / hoursPerWeek));
    return { hours, items: [...state.items, { row, startWeek, endWeek }] };
  }, { hours: 0, items: [] as { row: NonNullable<typeof order>['rows'][number]; startWeek: number; endWeek: number }[] });
  const milestones = milestoneState.items;
  const evidence = readiness?.evidence;
  // The certificate to start with for this title, named in the extra step.
  const firstCertificate = career ? pathCertificationsFor(career.id).items[0]?.certification : undefined;
  const firstCertificateTitle = firstCertificate ? professionalCertificationCopy(firstCertificate, en).title : '';
  const extraSteps = readiness && evidence ? [
    ...(evidence.projects < PRACTICAL_POINTS.maxProjects ? [{ key: 'project', label: text('مشروع يجمع اللي تعلمته', 'A project that uses what you learned'), points: PRACTICAL_POINTS.perProject }] : []),
    ...(evidence.experiences === 0 ? [{ key: 'experience', label: text('تدريب أو خبرة في المسار', 'An internship or experience in this path'), points: PRACTICAL_POINTS.experience }] : []),
    ...(!evidence.hasCertification && evidence.totalCertifications > 0 ? [{ key: 'cert', label: firstCertificateTitle ? text(`شهادة مهنية للمسار، مثل ${firstCertificateTitle}`, `A professional certificate, such as ${firstCertificateTitle}`) : text('شهادة مهنية من شهادات المسار', 'A professional certificate for this path'), points: CREDENTIAL_POINTS.certification }] : []),
  ] : [];
  const accessText = (access: 'free' | 'paid' | 'freemium') => access === 'free' ? text('مجاني', 'Free') : access === 'paid' ? text('مدفوع', 'Paid') : text('المحتوى مجاني والشهادة مدفوعة', 'Free to learn, paid certificate');
  const parts = readiness ? [
    { key: 'skills', label: text('المهارات', 'Skills'), value: readiness.breakdown.skills, max: readiness.weights.skills },
    { key: 'practical', label: text('المشاريع والخبرة', 'Projects & experience'), value: readiness.breakdown.practical, max: readiness.weights.practical },
    { key: 'academic', label: text('التعليم', 'Education'), value: readiness.breakdown.academic, max: readiness.weights.academic },
    { key: 'credentials', label: text('الشهادات والدورات', 'Certificates & courses'), value: readiness.breakdown.credentials, max: readiness.weights.credentials },
  ] : [];
  const openId = expandedId ?? milestones[0]?.row.skill_id ?? null;

  return <SafeAreaView edges={['top', 'left', 'right']} style={ui.screen}>
    <ScrollView contentContainerStyle={[ui.content, styles.content]}>
      <View style={[styles.topBar, en && styles.rowLtr]}>
        <Pressable accessibilityRole="button" onPress={() => router.canGoBack() ? router.back() : router.replace('/home')} style={[styles.backButton, en && styles.rowLtr]}>
          <MasarakIcon name="arrow" size={20} color={colors.ink} />
          <Text style={[styles.topBarTitle, en && styles.ltr]}>{text('خطتك', 'Your plan')}</Text>
        </Pressable>
        <Text style={styles.more}>···</Text>
      </View>
      {career ? <CareerPathSteps active={3} careerId={career.id} /> : null}
      <View style={styles.titleBlock}>
        <Text style={[styles.eyebrow, en && styles.ltr]}>{text('خطتك تبدأ من هنا', 'Your plan starts here')}</Text>
        <Text style={[styles.pageTitle, en && styles.ltr]}>{career ? en ? career.title : pathCareerTitle(career.id) ?? career.title : text('خطتك', 'Your plan')}</Text>
      </View>

      {loading ? <View style={ui.card}><Text style={[ui.text, en && styles.ltr]}>{text('جارٍ جمع بيانات ملفك…', 'Loading your profile…')}</Text></View> : null}
      {!loading && error ? <View style={ui.card}><Text accessibilityRole="alert" style={[ui.text, styles.error]}>{error}</Text>
        <Pressable accessibilityRole="button" onPress={() => router.push('/profile')}><Text style={[ui.link, en && styles.ltr]}>{text('فتح ملفي ومراجعة المهارات', 'Open my profile and review skills')}</Text></Pressable>
      </View> : null}

      {!loading && !error && gap && readiness ? <>
        <View style={styles.hero}>
          <View style={[styles.heroTop, en && styles.rowLtr]}>
            <ProjectionRing score={score} projected={projected} label={text('الجاهزية', 'READINESS')} />
            <View style={[styles.heroCopy, en && styles.heroCopyLtr]}>
              <Text style={[styles.heroTitle, en && styles.ltr]}>{score === null ? text('الجاهزية تظهر بعد إضافة بياناتك', 'Add your details to see readiness') : score >= 70 ? text('قريب من الجاهزية', 'Close to ready') : score >= 40 ? text('تقدّم ثابت', 'Building momentum') : text('بداية قوية', 'A strong start')}</Text>
              {projected !== null && score !== null && projected > score ? <>
                <Text style={[styles.heroText, en && styles.ltr]}>{text('بعد خطتك توصل جاهزيتك إلى ', 'After your plan, readiness reaches ')}<Text style={styles.heroStrong}>{text(`${projected}٪ تقريبًا`, `about ${projected}%`)}</Text></Text>
                <Text style={[styles.heroHint, en && styles.ltr]}>{text('الجزء الفاتح بالدائرة = اللي تضيفه الخطة', 'The lighter arc is what the plan adds')}</Text>
              </> : <Text style={[styles.heroText, en && styles.ltr]}>{text(`عندك ${matched.length} من ${total} مهارات أساسية.`, `You have ${matched.length} of ${total} core skills.`)}</Text>}
            </View>
          </View>
          <View style={[styles.partsGrid, en && styles.rowLtr]}>
            {parts.map(part => <View key={part.key} style={styles.part}>
              <View style={[styles.partHead, en && styles.rowLtr]}>
                <Text style={[styles.partLabel, en && styles.ltr]}>{part.label}</Text>
                <Text style={styles.partValue}>{part.value} / {part.max}</Text>
              </View>
              <View style={[styles.partTrack, en && styles.trackLtr]}><View style={[styles.partFill, { width: `${part.max ? Math.round(100 * part.value / part.max) : 0}%` }]} /></View>
            </View>)}
          </View>
          <Pressable accessibilityRole="button" onPress={() => setShowReadiness(true)}><Text style={[styles.howLink, en && styles.ltr]}>{text('كيف حسبنا الجاهزية؟', 'How we calculated readiness')}</Text></Pressable>
        </View>

        {matched.length ? <View style={[styles.haveRow, en && styles.rowLtr]}>
          <Text style={[styles.haveLabel, en && styles.ltr]}>{text('عندك من قبل:', 'Already have:')}</Text>
          {matched.map(skill => <Text key={skill.skill_id} style={styles.haveChip}>✓ {marketRowLabel(skill, en)}</Text>)}
        </View> : null}

        <View style={[styles.sectionHead, en && styles.rowLtr]}>
          <View style={styles.flex}>
            <Text style={[styles.sectionTitle, en && styles.ltr]}>{text('طريقك للمسار', 'Your route to this path')}</Text>
            <Text style={[styles.sectionSub, en && styles.ltr]}>{milestones.length
              ? text(`${milestones.length} ${milestones.length === 1 ? 'مهارة ناقصة' : 'مهارات ناقصة'} بالترتيب الأهم · ${hoursPerWeek} ساعات بالأسبوع`, `${milestones.length} missing skill(s) by priority · ${hoursPerWeek} h a week`)
              : text('كل المهارات الأساسية موجودة في ملفك.', 'All core skills are in your profile.')}</Text>
          </View>
          {career ? <Pressable accessibilityRole="link" onPress={() => router.push({ pathname: '/roadmap', params: { id: career.id } })}><Text style={styles.sectionLink}>{text('تغيير الوقت', 'Change time')}</Text></Pressable> : null}
        </View>

        {milestones.length ? <View>
          {milestones.map(({ row, startWeek, endWeek }, index) => {
            const open = openId === row.skill_id;
            const first = index === 0;
            const resource = row.skill.resources[0];
            const last = index === milestones.length - 1;
            return <View key={row.skill_id} style={[styles.milestone, en && styles.rowLtr]}>
              <View style={styles.rail}>
                <View style={[styles.dot, first && styles.dotFirst]}><Text style={[styles.dotText, first && styles.dotTextFirst]}>{index + 1}</Text></View>
                {last ? null : <View style={styles.railLine} />}
              </View>
              <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setExpandedId(open ? '' : row.skill_id)} style={[styles.stepCard, first && styles.stepCardFirst]}>
                <View style={[styles.stepTop, en && styles.rowLtr]}>
                  <Text style={[styles.stepWeeks, en && styles.ltr]}>{startWeek === endWeek ? text(`الأسبوع ${startWeek}`, `Week ${startWeek}`) : text(`الأسبوع ${startWeek} – ${endWeek}`, `Weeks ${startWeek}–${endWeek}`)}</Text>
                  {first ? <Text style={styles.startBadge}>{text('ابدأ هنا', 'Start here')}</Text> : null}
                </View>
                <View style={[styles.stepTop, en && styles.rowLtr]}>
                  <Text style={[styles.stepName, en && styles.ltr]}>{marketRowLabel(row, en)}</Text>
                  <Text style={styles.stepPoints}>{pointsText(Math.round(pointsPerSkill))}</Text>
                </View>
                <Text style={[styles.stepMeta, en && styles.ltr]}>{text(`أساسية · ${row.hours} ساعة`, `Core · ${row.hours} h`)}</Text>
                {open && resource ? <View style={[styles.resourceBox, en && styles.rowLtr]}>
                  <View style={styles.flex}>
                    <Text style={[styles.resourceLabel, en && styles.ltr]}>{text('أول مورد', 'First resource')}</Text>
                    <Text style={[styles.resourceTitle, en && styles.ltr]}>{resource.title}</Text>
                    <Text style={[styles.resourceLabel, en && styles.ltr]}>{resource.provider} · {accessText(resource.access)}</Text>
                  </View>
                  <Pressable accessibilityRole="link" accessibilityLabel={`${resource.title} · ${resource.provider}`} onPress={() => void Linking.openURL(resource.url)} style={styles.openButton}><Text style={styles.openButtonText}>{text('فتح', 'Open')}</Text></Pressable>
                </View> : null}
              </Pressable>
            </View>;
          })}
        </View> : null}

        {extraSteps.length ? <View style={ui.card}>
          <Text style={[styles.cardTitle, en && styles.ltr]}>{text('بعد المهارات، خطوات ترفعك أكثر', 'After the skills, steps that raise you more')}</Text>
          {extraSteps.map((step, index) => <View key={step.key} style={[styles.extraRow, index > 0 && styles.extraDivider, en && styles.rowLtr]}>
            <Text style={[styles.extraText, en && styles.ltr]}>{step.label}</Text>
            <Text style={styles.stepPoints}>{pointsText(step.points)}</Text>
          </View>)}
        </View> : null}

        <DisclosureCard title={text('مهاراتك مقابل المطلوب', 'Your skills vs requirements')} subtitle={text('اضغط على مهارة عندك عشان تنحسب لك', 'Tap a skill you have to count it')} summary={`${matched.length} ${text('من', 'of')} ${total}`} status={gap.score === null ? '—' : `${gap.score}%`} statusTone="success">
          <View style={[styles.skillList, en && styles.skillListLtr]}>
            {matched.map(skill => {
              // A skill found in the CV is shown with its CV name and changed from the CV page.
              const fromCv = !marketSkills.confirmed.includes(skill.skill_id);
              return <Pressable key={skill.skill_id} accessibilityRole="checkbox" accessibilityState={{ checked: true, disabled: Boolean(savingSkillId) || fromCv }} disabled={Boolean(savingSkillId) || fromCv} onPress={() => void toggleSkill(skill.skill_id, true)} style={({ pressed }) => [styles.skillChip, styles.matchedChip, pressed && ui.pressed]}><Text style={[styles.matchedText, en && styles.ltr]}>✓ {marketRowLabel(skill, en)}{fromCv ? text(' · من ملفك', ' · from your profile') : ''}</Text></Pressable>;
            })}
            {missing.map(skill => <Pressable key={skill.skill_id} accessibilityRole="checkbox" accessibilityState={{ checked: false, disabled: Boolean(savingSkillId) }} disabled={Boolean(savingSkillId)} onPress={() => void toggleSkill(skill.skill_id, false)} style={({ pressed }) => [styles.skillChip, pressed && ui.pressed]}><Text style={[styles.missingText, en && styles.ltr]}>＋ {marketRowLabel(skill, en)}</Text></Pressable>)}
          </View>
          {skillUpdateError ? <Text accessibilityRole="alert" style={[ui.note, styles.error, en && styles.ltr]}>{skillUpdateError}</Text> : null}
          <Text style={[ui.note, en && styles.ltr]}>{text('النسبة هنا تغطية المهارات الأساسية فقط. الجاهزية فوق تجمع المهارات مع المشاريع والتعليم والشهادات.', 'This percentage is core-skill coverage only. Readiness above combines skills with projects, education and certificates.')}</Text>
        </DisclosureCard>
      </> : null}
    </ScrollView>
    {!loading && !error && career ? <View style={styles.stickyFooter}><Pressable accessibilityRole="button" style={styles.primaryButton} onPress={() => router.push({ pathname: '/roadmap', params: { id: career.id } })}>
      <Text style={styles.primaryButtonText}>{order?.totalWeeks ? text(`بناء الخطة · نحو ${weeksText(order.totalWeeks, false)}`, `Build my plan · about ${weeksText(order.totalWeeks, true)}`) : text('بناء الخطة', 'Build my plan')}</Text>
    </Pressable><Pressable accessibilityRole="button" onPress={() => router.push('/careers')}><Text style={[styles.changeLink, en && styles.ltr]}>{text('تغيير المسار', 'Change path')}</Text></Pressable></View> : null}
    <ScoreExplanationSheet visible={showReadiness} onClose={() => setShowReadiness(false)} readiness={readiness} />
  </SafeAreaView>;
}

// Current readiness, plus a lighter arc for what learning the missing skills adds.
function ProjectionRing({ score, projected, label }: { score: number | null; projected: number | null; label: string }) {
  const size = 92;
  const radius = 37;
  const stroke = 8;
  const length = 2 * Math.PI * radius;
  const now = (score ?? 0) / 100;
  const extra = Math.max(0, ((projected ?? score ?? 0) - (score ?? 0)) / 100);
  return <View style={[styles.ring, { width: size, height: size }]} accessibilityLabel={`${label} ${score ?? '—'}%`}>
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <Circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth={stroke} />
      {extra > 0 ? <Circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={colors.contrastAccent} strokeOpacity={0.35} strokeWidth={stroke} strokeDasharray={`${length * extra} ${length}`} strokeDashoffset={-length * now} transform={`rotate(-90 ${size / 2} ${size / 2})`} /> : null}
      {now > 0 ? <Circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={colors.contrastAccent} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${length * now} ${length}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} /> : null}
    </Svg>
    <View style={styles.ringCenter}>
      <Text style={styles.ringValue}>{score === null ? '—' : `${score}%`}</Text>
      <Text style={styles.ringLabel}>{label}</Text>
    </View>
  </View>;
}

const styles = createAdaptiveStyles(() => ({
  content: { maxWidth: 440, paddingBottom: 24 },
  flex: { flex: 1 },
  topBar: { minHeight: 48, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between' },
  backButton: { minHeight: 44, flexDirection: 'row-reverse', alignItems: 'center', gap: 10 },
  topBarTitle: { color: colors.ink, fontSize: 17, fontWeight: '700' },
  more: { minWidth: 32, color: colors.muted, fontSize: 24, lineHeight: 27, textAlign: 'left' },
  titleBlock: { gap: 2 },
  eyebrow: { color: colors.primary, fontSize: 12, lineHeight: 18, fontWeight: '700', textAlign: 'right' },
  pageTitle: { color: colors.navy, fontSize: 28, lineHeight: 36, fontWeight: '800', textAlign: 'right' },
  rowLtr: { flexDirection: 'row' },
  hero: { backgroundColor: colors.contrastPanel, borderRadius: 22, padding: 18, gap: 14 },
  heroTop: { flexDirection: 'row-reverse', alignItems: 'center', gap: 14 },
  heroCopy: { flex: 1, gap: 6, alignItems: 'flex-end' },
  heroCopyLtr: { alignItems: 'flex-start' },
  heroTitle: { color: colors.contrastOnPanel, fontSize: 18, lineHeight: 26, fontWeight: '700', textAlign: 'right' },
  heroText: { color: colors.contrastOnPanel, opacity: 0.88, fontSize: 13, lineHeight: 20, textAlign: 'right' },
  heroStrong: { color: colors.contrastAccent, fontWeight: '800' },
  heroHint: { color: colors.contrastOnPanel, opacity: 0.65, fontSize: 11, lineHeight: 16, textAlign: 'right' },
  ring: { alignItems: 'center', justifyContent: 'center' },
  ringCenter: { position: 'absolute', alignItems: 'center' },
  ringValue: { color: colors.contrastOnPanel, fontSize: 20, fontWeight: '800' },
  ringLabel: { color: colors.contrastOnPanel, opacity: 0.75, fontSize: 9 },
  partsGrid: { flexDirection: 'row-reverse', flexWrap: 'wrap', rowGap: 10, columnGap: 14 },
  part: { width: '46%', flexGrow: 1, gap: 4 },
  partHead: { flexDirection: 'row-reverse', justifyContent: 'space-between', gap: 6 },
  partLabel: { color: colors.contrastOnPanel, opacity: 0.8, fontSize: 11, lineHeight: 16, textAlign: 'right' },
  partValue: { color: colors.contrastOnPanel, fontSize: 11, lineHeight: 16, fontWeight: '700' },
  partTrack: { height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.12)', overflow: 'hidden', flexDirection: 'row-reverse' },
  trackLtr: { flexDirection: 'row' },
  partFill: { height: '100%', borderRadius: 3, backgroundColor: colors.contrastAccent },
  howLink: { color: colors.contrastAccent, fontSize: 12, fontWeight: '700', textAlign: 'right' },
  haveRow: { flexDirection: 'row-reverse', flexWrap: 'wrap', alignItems: 'center', gap: 7 },
  haveLabel: { color: colors.muted, fontSize: 12, textAlign: 'right' },
  haveChip: { color: colors.primary, backgroundColor: colors.mint, borderRadius: 14, overflow: 'hidden', paddingHorizontal: 10, paddingVertical: 5, fontSize: 12, fontWeight: '700' },
  sectionHead: { flexDirection: 'row-reverse', alignItems: 'flex-end', gap: 10, marginTop: 4 },
  sectionTitle: { color: colors.ink, fontSize: 18, lineHeight: 26, fontWeight: '800', textAlign: 'right' },
  sectionSub: { color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: 'right' },
  sectionLink: { color: colors.primary, fontSize: 12, fontWeight: '700', paddingVertical: 6 },
  milestone: { flexDirection: 'row-reverse', gap: 10 },
  rail: { alignItems: 'center', width: 30 },
  dot: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  dotFirst: { backgroundColor: colors.primary, borderColor: colors.primary },
  dotText: { color: colors.muted, fontSize: 13, fontWeight: '700' },
  dotTextFirst: { color: colors.onPrimary },
  railLine: { flex: 1, width: 2, backgroundColor: colors.border, marginTop: 4 },
  stepCard: { flex: 1, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 15, padding: 12, gap: 6, marginBottom: 10 },
  stepCardFirst: { borderWidth: 1.5, borderColor: colors.primary },
  stepTop: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  stepWeeks: { color: colors.muted, fontSize: 11, lineHeight: 16, textAlign: 'right' },
  startBadge: { color: colors.primary, backgroundColor: colors.mint, borderRadius: 10, overflow: 'hidden', paddingHorizontal: 8, paddingVertical: 2, fontSize: 11, fontWeight: '700' },
  stepName: { flex: 1, color: colors.ink, fontSize: 15, lineHeight: 22, fontWeight: '700', textAlign: 'right' },
  stepPoints: { color: colors.primary, fontSize: 13, fontWeight: '800' },
  stepMeta: { color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: 'right' },
  resourceBox: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8, backgroundColor: colors.soft, borderRadius: 12, padding: 10 },
  resourceLabel: { color: colors.muted, fontSize: 11, lineHeight: 16, textAlign: 'right' },
  resourceTitle: { color: colors.ink, fontSize: 13, lineHeight: 19, fontWeight: '700', textAlign: 'right' },
  openButton: { minHeight: 38, minWidth: 64, borderRadius: 10, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  openButtonText: { color: colors.onPrimary, fontSize: 12, fontWeight: '700' },
  cardTitle: { color: colors.ink, fontSize: 15, lineHeight: 22, fontWeight: '700', textAlign: 'right' },
  extraRow: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingVertical: 8 },
  extraDivider: { borderTopWidth: 1, borderTopColor: colors.border },
  extraText: { flex: 1, color: colors.ink, fontSize: 13, lineHeight: 20, textAlign: 'right' },
  skillList: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8 },
  skillListLtr: { flexDirection: 'row' },
  skillChip: { borderRadius: 13, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.soft, paddingHorizontal: 12, paddingVertical: 9 },
  matchedChip: { borderColor: colors.mint, backgroundColor: colors.mint },
  matchedText: { color: colors.primary, fontSize: 14, fontWeight: '600' },
  missingText: { color: colors.muted, fontSize: 14 },
  primaryButton: { minHeight: 54, borderRadius: 15, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center', padding: 14 },
  stickyFooter: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 10, backgroundColor: colors.surface, borderTopWidth: 1, borderColor: colors.border },
  primaryButtonText: { color: colors.onPrimary, fontSize: 16, lineHeight: 24, fontWeight: '700', textAlign: 'center' },
  error: { color: colors.error },
  changeLink: { color: colors.primary, fontSize: 14, textAlign: 'center', paddingTop: 8, paddingBottom: 2 },
  ltr: { textAlign: 'left' as const, writingDirection: 'ltr' as const },
}));
