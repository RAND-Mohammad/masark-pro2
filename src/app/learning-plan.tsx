import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { colors, createAdaptiveStyles } from '../constants/design';
import { useAppPreferences } from '../contexts/app-preferences-context';
import { useLearningPlan } from '../hooks/use-learning-plan';
import { useLearningProgress } from '../hooks/use-learning-progress';
import { useSkillLearningProgress } from '../hooks/use-skill-learning-progress';
import { usePersonalProfile } from '../hooks/use-personal-profile';
import { useSkillProfile } from '../hooks/use-skill-profile';
import { useMarketSkills } from '../hooks/use-market-skills';
import { useProfessionalCertifications } from '../hooks/use-professional-certifications';
import { useLearningResources } from '../hooks/use-learning-resources';
import { getLearningSteps, getLearningStepsEnglish } from '../constants/learning-steps';
import { getLearningResources, learningResourceTitle } from '../constants/learning-resources';
import { certificationsByIds, professionalCertificationCopy } from '../constants/professional-certifications';
import { marketSkills as marketCatalog, planSkillId } from '../constants/path-market-skills';
import { pathCertificationsFor } from '../constants/path-certifications';
import { jobPathById } from '../constants/job-paths';
import { MasarakIcon } from '../components/masarak-icon';
import { GreenHero, HeroHead, HeroHeading, HeroRow, HeroTile, HeroTiles } from '../components/home-hero';
import { displaySkillName } from '../utils/skill-labels';
import { marketRowLabel, marketSkillReport } from '../utils/market-skills';
import { certificationPlanId } from '../utils/learning-plan';
import { pathCareerTitle } from '../utils/path-labels';
import { DEFAULT_HOURS_PER_WEEK, minutesPerDay } from '../utils/learning-estimate';
import { readLearningSchedule, type LearningSchedule } from '../utils/learning-schedule';
import { changeCertificationPrep, readCertificationPrep, type CertificationPrep, type CertificationPrepMap } from '../utils/certification-prep';
import dataset from '../masarak_dataset.json';

type PlanResource = { key: string; title: string; provider: string; url: string; badge: 'free' | 'paid' | 'partly' | null; catalogId?: string; meta?: string };
type Toast = { kind: 'added' | 'removed'; ids: string[]; label: string; fromPath: boolean } | null;
type Filter = 'all' | 'active' | 'done';

const FALLBACK_SKILL_HOURS = 8;
const pad = (value: number) => String(value).padStart(2, '0');
const localDateKey = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

// Hours of the concrete job-ad skills that lead to each skills-framework id in the plan.
const hoursByPlanId = new Map<string, number>();
for (const skill of marketCatalog.values()) {
  const id = planSkillId(skill);
  if (id) hoursByPlanId.set(id, Math.max(hoursByPlanId.get(id) ?? 0, skill.hours));
}

function catalogBadge(access: string): PlanResource['badge'] {
  if (/اشتراك|subscription/u.test(access)) return 'partly';
  if (/مجاني|free/iu.test(access)) return 'free';
  return null;
}

export default function LearningPlanScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ added?: string; label?: string }>();
  const { language } = useAppPreferences();
  const en = language === 'en';
  const t = (ar: string, english: string) => en ? english : ar;
  const learning = useLearningPlan({ cleanLegacyNetworkingPlan: true });
  const courseProgress = useLearningProgress();
  const skillLearning = useSkillLearningProgress();
  const personalState = usePersonalProfile();
  const profileState = useSkillProfile();
  const marketSkills = useMarketSkills();
  const certifications = useProfessionalCertifications();
  useLearningResources();
  const [schedule, setSchedule] = useState<LearningSchedule | null>(null);
  const [prep, setPrep] = useState<CertificationPrepMap>({});
  const [detail, setDetail] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [picked, setPicked] = useState<string[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  // Arriving from a path after adding something: show it as new, with undo.
  const [toast, setToast] = useState<Toast>(() => {
    const ids = String(params.added ?? '').split(',').filter(Boolean);
    return ids.length ? { kind: 'added', ids, label: String(params.label ?? ''), fromPath: true } : null;
  });

  useFocusEffect(useCallback(() => {
    let active = true;
    void readLearningSchedule().then(value => { if (active) setSchedule(value); }).catch(() => undefined);
    void readCertificationPrep().then(value => { if (active) setPrep(value); }).catch(() => undefined);
    return () => { active = false; };
  }, []));

  const goalId = personalState.personal?.careerGoal ?? null;
  const report = goalId ? marketSkillReport(goalId, profileState.profile, marketSkills.confirmed) : null;
  const goalName = goalId ? en ? jobPathById(goalId)?.title ?? goalId : pathCareerTitle(goalId) ?? jobPathById(goalId)?.title ?? goalId : '';
  const goalCertIds = new Set(goalId ? pathCertificationsFor(goalId).items.map(item => item.certification.id) : []);
  const pathRows = report ? [...report.core, ...report.additional] : [];
  const hoursPerWeek = schedule?.hoursPerWeek ?? DEFAULT_HOURS_PER_WEEK;
  const today = new Date();

  // Skills of the plan, named as in the path when the path has them.
  const skills = learning.plan.flatMap(id => {
    const skill = dataset.skills.find(item => item.skill_id === id);
    if (!skill) return [];
    const row = pathRows.find(item => item.plan_skill_id === id);
    const name = row ? marketRowLabel(row, en) : en ? skill.name : displaySkillName(skill.name);
    const steps = en ? getLearningStepsEnglish(skill.name) : getLearningSteps(skill.name);
    const record = skillLearning.progress[id] ?? { completedSteps: [], sessions: [] };
    const checked = record.completedSteps.filter(index => index < steps.length);
    const nextIndex = steps.findIndex((_, index) => !checked.includes(index));
    const marketResources: PlanResource[] = (row?.skill.resources ?? []).map(resource => ({
      key: resource.url, title: resource.title, provider: resource.provider, url: resource.url,
      badge: resource.access === 'free' ? 'free' : resource.access === 'paid' ? 'paid' : 'partly',
    }));
    const catalogResources: PlanResource[] = getLearningResources(id).map(resource => ({
      key: resource.id, title: learningResourceTitle(resource, en), provider: resource.provider, url: resource.url,
      badge: catalogBadge(resource.access), catalogId: resource.id, meta: [resource.level, resource.duration].filter(Boolean).join(' · '),
    }));
    const resources = [...marketResources, ...catalogResources.filter(item => !marketResources.some(other => other.url === item.url))];
    const done = steps.length > 0 && checked.length === steps.length;
    const started = checked.length > 0 || record.sessions.length > 0;
    const hours = row?.hours ?? hoursByPlanId.get(id) ?? FALLBACK_SKILL_HOURS;
    return [{ id, name, steps, checked, nextIndex, record, resources, done, started, hours,
      percent: steps.length ? Math.round(100 * checked.length / steps.length) : 0 }];
  });
  const certs = learning.plan.flatMap(id => {
    if (!id.startsWith('cert:')) return [];
    const item = certificationsByIds([id.slice(5)])[0];
    if (!item) return [];
    const savedPrep: CertificationPrep = prep[item.id] ?? { stage: 0, checks: [] };
    return [{ planId: id, item, copy: professionalCertificationCopy(item, en), achieved: certifications.achieved.includes(item.id), prep: savedPrep, countsForGoal: goalCertIds.has(item.id) }];
  });

  const totalSteps = skills.reduce((sum, skill) => sum + skill.steps.length, 0);
  const checkedSteps = skills.reduce((sum, skill) => sum + skill.checked.length, 0);
  const planPercent = totalSteps ? Math.round(100 * checkedSteps / totalSteps) : 0;
  const remainingHours = skills.reduce((sum, skill) => sum + skill.hours * (1 - skill.percent / 100), 0);
  const remainingWeeks = Math.ceil(remainingHours / hoursPerWeek);
  const endDate = new Date(today.getFullYear(), today.getMonth(), today.getDate() + remainingWeeks * 7);
  const endText = endDate.toLocaleDateString(en ? 'en-US' : 'ar-SA', { calendar: 'gregory', day: 'numeric', month: 'long' });
  const nextSkill = skills.find(skill => !skill.done) ?? null;
  const studyToday = Boolean(schedule?.weekdays.includes(today.getDay()));
  const sessionMinutes = schedule ? minutesPerDay(schedule.hoursPerWeek, schedule.weekdays.length) : 0;
  const newIds = toast?.kind === 'added' ? toast.ids : [];
  const visibleToast = toast && (toast.kind === 'removed' || toast.ids.some(id => learning.plan.includes(id))) ? toast : null;

  // Days of this week with a recorded session or a completed resource.
  const activeDays = new Set<string>([
    ...Object.values(skillLearning.progress).flatMap(record => record.sessions.map(stamp => localDateKey(new Date(stamp)))),
    ...Object.values(courseProgress.progress).filter(Boolean).map(stamp => localDateKey(new Date(String(stamp)))),
  ]);
  const week = Array.from({ length: 7 }, (_, day) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + day - today.getDay());
    return { day, done: activeDays.has(localDateKey(date)), today: day === today.getDay(), study: Boolean(schedule?.weekdays.includes(day)) };
  });
  const dayNames = en ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] : ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];

  async function openResource(skillId: string, url: string, withSession: boolean) {
    if (withSession && !(await skillLearning.recordSession(skillId))) return;
    try { await Linking.openURL(url); }
    catch { Alert.alert(t('تعذر فتح المورد', 'Could not open resource'), t('تأكد من الاتصال وحاول مرة ثانية.', 'Check your connection and try again.')); }
  }
  async function removeItem(id: string, label: string) {
    await learning.change(id, false);
    setDetail(null);
    setToast({ kind: 'removed', ids: [id], label, fromPath: false });
  }
  async function undoToast() {
    if (!toast) return;
    const current = toast;
    setToast(null);
    if (current.kind === 'removed') { await learning.addItems(current.ids); return; }
    for (const id of current.ids) await learning.change(id, false);
    if (current.fromPath && router.canGoBack()) router.back();
  }
  async function addPicked(ids: string[], label: string) {
    if (!ids.length || !(await learning.addItems(ids))) return;
    setPicked([]);
    setToast({ kind: 'added', ids, label, fromPath: false });
  }
  async function changePrep(id: string, change: (current: CertificationPrep) => CertificationPrep) {
    try { setPrep(await changeCertificationPrep(id, change)); }
    catch { Alert.alert(t('تعذر الحفظ', 'Could not save'), t('حاول مرة ثانية.', 'Try again.')); }
  }

  const countLabel = (count: number) => en ? `${count} skill${count === 1 ? '' : 's'}`
    : count === 1 ? 'مهارة وحدة' : count === 2 ? 'مهارتين' : `${count} مهارات`;
  const badgeText = (value: PlanResource['badge']) => value === 'free' ? t('مجاني', 'Free') : value === 'paid' ? t('مدفوع', 'Paid') : value === 'partly' ? t('مجاني جزئيًا', 'Partly free') : '';

  function renderToast() {
    if (!visibleToast) return null;
    const name = visibleToast.label || countLabel(visibleToast.ids.length);
    const message = visibleToast.kind === 'added'
      ? t(`انضافت «${name}» لخطتك`, `“${name}” added to your plan`)
      : t(`انشالت «${name}» من خطتك`, `“${name}” removed from your plan`);
    return <View accessibilityLiveRegion="polite" style={[styles.toast, en && styles.rowLtr]}>
      <View style={styles.toastIcon}><MasarakIcon name="check" size={15} color={colors.contrastPanel} /></View>
      <Text style={[styles.toastText, en && styles.ltr]} numberOfLines={2}>{message}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={t(`تراجع: ${message}`, `Undo: ${message}`)} disabled={learning.busy} onPress={() => void undoToast()} style={styles.toastButton}>
        <Text style={styles.toastAction}>{t('تراجع', 'Undo')}</Text>
      </Pressable>
    </View>;
  }

  function badge(value: PlanResource['badge']) {
    if (!value) return null;
    return <Text style={[styles.badge, value === 'free' ? styles.badgeFree : styles.badgeWarm]}>{badgeText(value)}</Text>;
  }

  // Empty plan: the missing skills of the path, chosen freely (one is fine).
  function renderEmpty() {
    const missing = [...new Map((report?.missingCore ?? []).filter(row => row.plan_skill_id).map(row => [row.plan_skill_id, row])).values()];
    const firstCert = goalId ? pathCertificationsFor(goalId).items[0]?.certification : undefined;
    const cta = en ? `Add ${countLabel(picked.length)} to my plan`
      : picked.length === 1 ? 'إضافة المهارة لخطتي' : picked.length === 2 ? 'إضافة المهارتين لخطتي' : `إضافة ${picked.length} مهارات لخطتي`;
    // One empty-plan screen: the plan is made of skills picked from a path, so the path comes first.
    const hero = <GreenHero>
      <HeroHead english={en} label={t('خطتك فاضية', 'Your plan is empty')} chip={t('0 مهارات', '0 skills')} />
      <HeroHeading english={en} title={t('الخطة تتكوّن من المهارات اللي تنقيها من مسارك', 'Your plan is made of the skills you pick from your path')} />
      <HeroTiles english={en}>
        {goalId
          ? <HeroTile english={en} icon="check" title={goalName} detail={t('تغيير المسار', 'Change path')} onPress={() => router.push('/careers' as never)} />
          : <HeroTile english={en} icon="careers" title={t('اختيار المسار', 'Choose a path')} detail={t('لسه ما انختار مسار', 'No path chosen yet')} primary onPress={() => router.push('/careers' as never)} />}
        <HeroTile english={en} icon={goalId ? 'skills' : 'lock'} title={t('اختيار المهارات', 'Pick skills')}
          detail={!goalId ? t('تتفعّل بعد اختيار المسار', 'Opens after choosing a path') : missing.length ? t(`${missing.length} مهارات ناقصة للمسار`, `${missing.length} missing for the path`) : t('مهارات المسار', 'Path skills')}
          primary={Boolean(goalId)} disabled={!goalId} onPress={() => setPickerOpen(true)} />
      </HeroTiles>
      {!goalId ? <HeroRow english={en} icon="upload" label={t('المسار مو واضح؟ من السيرة نقترح الأنسب', 'Not sure about a path? Your CV can suggest one')} onPress={() => router.push('/upload-cv' as never)} /> : null}
    </GreenHero>;
    const example = <>
      <View style={[styles.rowBetween, en && styles.rowLtr]}>
        <Text style={[styles.cardTitle, en && styles.ltr]}>{t('كذا بتكون خطتك', 'What your plan will look like')}</Text>
        <Text style={styles.exampleTag}>{t('مثال', 'Example')}</Text>
      </View>
      <View style={styles.example} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <View style={[styles.card, styles.rowCard, en && styles.rowLtr]}>
          <View style={styles.exampleIcon}><MasarakIcon name="course" size={18} color={colors.primary} /></View>
          <View style={styles.flex}>
            <Text style={[styles.small, en && styles.ltr]}>{t('خطوة اليوم · 35 دقيقة', "Today's step · 35 min")}</Text>
            <Text style={[styles.rowTitle, en && styles.ltr]}>{t('تمارين دمج الجداول في SQL', 'SQL join exercises')}</Text>
          </View>
        </View>
        <View style={styles.card}>
          <Text style={[styles.rowTitle, en && styles.ltr]}>{t('المهارات اللي انضافت', 'Skills in the plan')}</Text>
          {[['SQL', t('8 من 20 ساعة', '8 of 20 hours'), 40], ['Power BI', t('لسه ما بدأت', 'Not started'), 0]].map(([name, hours, share]) => <View key={String(name)} style={styles.exampleRow}>
            <View style={[styles.rowBetween, en && styles.rowLtr]}><Text style={styles.rowTitle}>{name}</Text><Text style={styles.small}>{hours}</Text></View>
            <View style={styles.track}><View style={[styles.fill, { width: `${share}%` }]} /></View>
          </View>)}
        </View>
      </View>
    </>;
    if (!goalId || !pickerOpen) return <>{hero}{example}</>;
    const pickedLabel = picked.length === 1 ? marketRowLabel(missing.find(row => row.plan_skill_id === picked[0]) ?? missing[0], en) : '';
    return <>
      {hero}
      <View style={styles.card}>
        <View style={[styles.rowBetween, en && styles.rowLtr]}>
          <Text style={[styles.cardTitle, en && styles.ltr]}>{t(`ناقصة لمسار ${goalName}`, `Missing for ${goalName}`)}</Text>
          <Text style={styles.small}>{t('وحدة أو أكثر', 'One or more')}</Text>
        </View>
        {missing.length === 0 ? <Text style={[styles.note, en && styles.ltr]}>{t('عندك كل المهارات الأساسية لهذا المسار.', 'You have every core skill of this path.')}</Text> : null}
        {missing.map(row => {
          const on = picked.includes(row.plan_skill_id);
          return <Pressable key={row.skill_id} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={marketRowLabel(row, en)}
            onPress={() => setPicked(list => on ? list.filter(id => id !== row.plan_skill_id) : [...list, row.plan_skill_id])}
            style={[styles.pickRow, en && styles.rowLtr]}>
            <View style={[styles.box, on ? styles.boxOn : styles.boxOff]}>{on ? <MasarakIcon name="check" size={14} color={colors.onPrimary} /> : null}</View>
            <View style={styles.flex}>
              <Text style={[styles.rowTitle, en && styles.ltr]}>{marketRowLabel(row, en)}</Text>
              <Text style={[styles.small, en && styles.ltr]}>{t(`~${row.hours} ساعة`, `~${row.hours} hours`)}</Text>
            </View>
          </Pressable>;
        })}
        {missing.length ? picked.length
          ? <Pressable accessibilityRole="button" disabled={learning.busy} onPress={() => void addPicked(picked, pickedLabel)} style={styles.primaryButton}><Text style={styles.primaryButtonText}>{cta}</Text></Pressable>
          : <View style={styles.disabledButton}><Text style={styles.disabledButtonText}>{t('اختيار مهارة لإضافتها', 'Pick a skill to add it')}</Text></View> : null}
      </View>
      {firstCert ? <View style={[styles.card, styles.rowCard, en && styles.rowLtr]}>
        <View style={styles.certIcon}><MasarakIcon name="certificate" size={20} color={colors.gold} /></View>
        <View style={styles.flex}>
          <Text style={[styles.small, en && styles.ltr]}>{t('شهادة اختيارية للمسار', 'Optional certificate for the path')}</Text>
          <Text style={[styles.rowTitle, en && styles.ltr]}>{professionalCertificationCopy(firstCert, en).title}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={t(`إضافة ${firstCert.title} لخطتي`, `Add ${firstCert.title} to my plan`)} disabled={learning.busy} onPress={() => void addPicked([certificationPlanId(firstCert.id)], professionalCertificationCopy(firstCert, en).title)} style={styles.outlineSmall}><Text style={styles.outlineSmallText}>{t('+ لخطتي', '+ Plan')}</Text></Pressable>
      </View> : null}
      <Pressable accessibilityRole="link" onPress={() => router.push({ pathname: '/roadmap', params: { id: goalId } } as never)}><Text style={styles.centerLink}>{t('أو تصفّح المسار والاختيار منه ←', 'Or browse the path and choose →')}</Text></Pressable>
    </>;
  }

  function renderOverview() {
    const shown = skills.filter(skill => filter === 'all' ? true : filter === 'done' ? skill.done : !skill.done);
    const ring = 2 * Math.PI * 38;
    return <>
      {skills.length ? <View style={styles.hero}>
        <View style={[styles.heroTop, en && styles.rowLtr]}>
          <Svg width={92} height={92} viewBox="0 0 92 92">
            <Circle cx={46} cy={46} r={38} stroke="rgba(255,255,255,0.14)" strokeWidth={9} fill="none" />
            <Circle cx={46} cy={46} r={38} stroke={colors.contrastAccent} strokeWidth={9} fill="none" strokeLinecap="round" strokeDasharray={`${ring * planPercent / 100} ${ring}`} transform="rotate(-90 46 46)" />
          </Svg>
          <View style={styles.heroCopy}>
            <Text style={[styles.heroEyebrow, en && styles.ltr]}>{t(`تقدمك في الخطة · ${planPercent}٪`, `Plan progress · ${planPercent}%`)}</Text>
            <Text style={[styles.heroTitle, en && styles.ltr]}>{t(`${checkedSteps} من ${totalSteps} خطوة`, `${checkedSteps} of ${totalSteps} steps`)}</Text>
            <Text style={[styles.heroMuted, en && styles.ltr]}>{remainingHours <= 0 ? t('خلصت كل الخطوات', 'All steps done')
              : t(`تخلص تقريبًا ${endText} · بإيقاع ${hoursPerWeek} س/أسبوع`, `Done around ${endText} · at ${hoursPerWeek} h/week`)}</Text>
          </View>
        </View>
        <View style={[styles.week, en && styles.rowLtr]}>
          {week.map(day => <View key={day.day} style={styles.weekDay}>
            <Text style={[styles.weekName, day.today && styles.weekNameToday]}>{dayNames[day.day]}</Text>
            <View style={[styles.weekDot, day.done ? styles.weekDone : day.today && day.study ? styles.weekToday : day.study ? styles.weekStudy : styles.weekOff]}>
              {day.done ? <MasarakIcon name="check" size={13} color={colors.contrastPanel} /> : null}
            </View>
          </View>)}
        </View>
      </View> : null}

      {nextSkill && nextSkill.nextIndex >= 0 && !newIds.includes(nextSkill.id) ? <View style={styles.nextCard}>
        <View style={[styles.rowBetween, en && styles.rowLtr]}>
          <Text style={[styles.nextEyebrow, en && styles.ltr]}>{studyToday && sessionMinutes ? t(`جلسة اليوم · ${sessionMinutes} دقيقة`, `Today's session · ${sessionMinutes} min`) : t('خطوتك الجاية', 'Your next step')}</Text>
          <Text style={[styles.small, en && styles.ltr]} numberOfLines={1}>{nextSkill.name}</Text>
        </View>
        <Text style={[styles.nextTitle, en && styles.ltr]}>{t(`الخطوة ${nextSkill.nextIndex + 1} من ${nextSkill.steps.length}: `, `Step ${nextSkill.nextIndex + 1} of ${nextSkill.steps.length}: `)}{nextSkill.steps[nextSkill.nextIndex]}</Text>
        {nextSkill.resources[0] ? <View style={[styles.resourceLine, en && styles.rowLtr]}>
          <Text style={[styles.resourceLineText, en && styles.ltr]} numberOfLines={2}>{nextSkill.resources[0].title} · {nextSkill.resources[0].provider}</Text>
          {badge(nextSkill.resources[0].badge)}
        </View> : null}
        <Pressable accessibilityRole="button" disabled={skillLearning.busy} onPress={() => nextSkill.resources[0] ? void openResource(nextSkill.id, nextSkill.resources[0].url, true) : setDetail(nextSkill.id)} style={styles.primaryButton}>
          <Text style={styles.primaryButtonText}>{nextSkill.resources[0] ? t('بدء الجلسة وفتح المورد', 'Start the session & open the resource') : t('فتح خطوات المهارة', 'Open the skill steps')}</Text>
        </Pressable>
      </View> : null}

      {skills.length ? <View style={styles.section}>
        <View style={[styles.rowBetween, en && styles.rowLtr]}>
          <Text style={[styles.sectionTitle, en && styles.ltr]}>{t('المهارات', 'Skills')} <Text style={styles.sectionCount}>{skills.length}</Text></Text>
          <View accessibilityRole="tablist" style={[styles.segment, en && styles.rowLtr]}>
            {([['all', t('الكل', 'All')], ['active', t('جارية', 'Active')], ['done', t('خلصت', 'Done')]] as [Filter, string][]).map(([key, label]) =>
              <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected: filter === key }} onPress={() => setFilter(key)} style={[styles.segmentItem, filter === key && styles.segmentOn]}>
                <Text style={[styles.segmentText, filter === key && styles.segmentTextOn]}>{label}</Text>
              </Pressable>)}
          </View>
        </View>
        <View style={styles.listCard}>
          {shown.length === 0 ? <Text style={[styles.note, styles.emptyList, en && styles.ltr]}>{filter === 'done' ? t('ما خلصت مهارة للحين.', 'No skill finished yet.') : t('كل المهارات خلصت.', 'Every skill is done.')}</Text> : null}
          {shown.map(skill => {
            const index = skills.indexOf(skill);
            const status = skill.done ? t('خلصت', 'Done') : skill.started
              ? t(`جارية · ${skill.record.sessions.length} جلسات`, `In progress · ${skill.record.sessions.length} sessions`)
              : t(`ما بدأت · ~${skill.hours} ساعة`, `Not started · ~${skill.hours} hours`);
            if (newIds.includes(skill.id)) return <View key={skill.id} style={styles.newCard}>
              <View style={[styles.rowBetween, en && styles.rowLtr]}>
                <Text style={[styles.rowTitle, styles.flex, en && styles.ltr]}>{skill.name}</Text>
                <Text style={[styles.badge, styles.badgeFree]}>{t('جديدة', 'New')}</Text>
              </View>
              <Text style={[styles.small, en && styles.ltr]}>{t(`${skill.steps.length} خطوات · ~${skill.hours} ساعة`, `${skill.steps.length} steps · ~${skill.hours} hours`)}</Text>
              {skill.steps[0] ? <Text style={[styles.firstStep, en && styles.ltr]}>{t('أول خطوة: ', 'First step: ')}{skill.steps[0]}</Text> : null}
              <Pressable accessibilityRole="button" onPress={() => setDetail(skill.id)} style={styles.primaryButton}><Text style={styles.primaryButtonText}>{t('بدء أول خطوة', 'Start the first step')}</Text></Pressable>
            </View>;
            return <Pressable key={skill.id} accessibilityRole="button" accessibilityLabel={`${skill.name}، ${status}`} onPress={() => setDetail(skill.id)} style={({ pressed }) => [styles.skillRow, en && styles.rowLtr, pressed && styles.pressed]}>
              <View style={[styles.skillIndex, skill.done ? styles.skillIndexDone : skill.started ? styles.skillIndexActive : styles.skillIndexIdle]}>
                {skill.done ? <MasarakIcon name="check" size={15} color={colors.primary} /> : <Text style={[styles.skillIndexText, skill.started && styles.skillIndexTextActive]}>{index + 1}</Text>}
              </View>
              <View style={styles.flex}>
                <View style={[styles.rowBetween, en && styles.rowLtr]}>
                  <Text style={[styles.rowTitle, styles.flex, en && styles.ltr]} numberOfLines={1}>{skill.name}</Text>
                  <Text style={styles.rowCount}>{skill.checked.length}/{skill.steps.length}</Text>
                </View>
                <View style={styles.track}><View style={[styles.fill, { width: `${skill.percent}%` }]} /></View>
                <Text style={[styles.small, en && styles.ltr]}>{status}</Text>
              </View>
            </Pressable>;
          })}
        </View>
      </View> : null}

      {certs.length ? <View style={styles.section}>
        <Text style={[styles.sectionTitle, en && styles.ltr]}>{t('الشهادات', 'Certificates')} <Text style={styles.sectionCount}>{certs.length}</Text></Text>
        {certs.map(cert => {
          const stage = cert.achieved ? 2 : cert.prep.stage;
          const isNew = newIds.includes(cert.planId);
          return <Pressable key={cert.planId} accessibilityRole="button" accessibilityLabel={cert.copy.title} onPress={() => setDetail(cert.planId)} style={[styles.card, isNew && styles.cardNew]}>
            <View style={[styles.rowCard, en && styles.rowLtr]}>
              <View style={styles.certIcon}><MasarakIcon name="certificate" size={20} color={colors.gold} /></View>
              <View style={styles.flex}>
                <Text style={[styles.rowTitle, en && styles.ltr]}>{cert.copy.title}</Text>
                <Text style={[styles.small, en && styles.ltr]}>{cert.countsForGoal ? t('+٥ للجاهزية عند اجتيازها', '+5 readiness when you pass') : cert.copy.provider}</Text>
              </View>
              {isNew ? <Text style={[styles.badge, styles.badgeFree]}>{t('جديدة', 'New')}</Text> : null}
            </View>
            <View style={[styles.stages, en && styles.rowLtr]}>
              {[t('تجهيز', 'Prepare'), t('حجز الاختبار', 'Book exam'), t('اجتياز', 'Pass')].map((label, index) => <View key={label} style={[styles.stageItem, en && styles.rowLtr]}>
                <View style={[styles.stageDot, index < stage ? styles.stageDone : index === stage ? styles.stageNow : styles.stageLater]} />
                <Text style={[styles.stageLabel, index === stage && styles.stageLabelNow]}>{label}</Text>
              </View>)}
            </View>
            <Text style={[styles.link, en && styles.ltr]}>{t('تفاصيل الشهادة وخطوات التجهيز ←', 'Certificate details and preparation →')}</Text>
          </Pressable>;
        })}
      </View> : null}

      <Pressable accessibilityRole="button" onPress={() => goalId ? router.push({ pathname: '/roadmap', params: { id: goalId } } as never) : router.push('/careers' as never)} style={styles.dashedButton}>
        <Text style={styles.dashedButtonText}>{t('+ إضافة مهارة أو شهادة', '+ Add a skill or certificate')}</Text>
      </Pressable>
    </>;
  }

  function renderSkill(skill: typeof skills[number]) {
    const weeks = Math.max(1, Math.round(skill.hours / hoursPerWeek));
    return <>
      <Text style={[styles.small, en && styles.ltr]}>{goalName ? t(`مهارة في خطة ${goalName}`, `A skill in your ${goalName} plan`) : t('مهارة في خطتك', 'A skill in your plan')}</Text>
      <Text style={[styles.detailTitle, en && styles.ltr]}>{skill.name}</Text>
      <View style={[styles.chips, en && styles.rowLtr]}>
        <Text style={styles.chip}>{t(`~${skill.hours} ساعة`, `~${skill.hours} hours`)}</Text>
        <Text style={styles.chip}>{t(`~${weeks} أسابيع بإيقاعك`, `~${weeks} weeks at your pace`)}</Text>
        <Text style={styles.chip}>{t(`${skill.record.sessions.length} جلسات`, `${skill.record.sessions.length} sessions`)}</Text>
      </View>
      <View style={styles.card}>
        <View style={[styles.rowBetween, en && styles.rowLtr]}>
          <Text style={[styles.rowTitle, en && styles.ltr]}>{t(`${skill.checked.length} من ${skill.steps.length} خطوات`, `${skill.checked.length} of ${skill.steps.length} steps`)}</Text>
          <Text style={styles.rowCount}>{skill.percent}%</Text>
        </View>
        <View style={styles.trackLarge}><View style={[styles.fill, { width: `${skill.percent}%` }]} /></View>
        <Text style={[styles.small, en && styles.ltr]}>{skill.nextIndex < 0 ? t('خلصت كل خطوات المهارة.', 'Every step of this skill is done.') : t(`الجاية: ${skill.steps[skill.nextIndex]}`, `Next: ${skill.steps[skill.nextIndex]}`)}</Text>
      </View>

      <Text style={[styles.sectionTitle, en && styles.ltr]}>{t('الخطوات', 'Steps')}</Text>
      <View>
        {skill.steps.map((step, index) => {
          const done = skill.checked.includes(index);
          const current = index === skill.nextIndex;
          const resource = current ? skill.resources[0] : undefined;
          return <View key={index} style={[styles.timelineRow, en && styles.rowLtr]}>
            <View style={styles.timelineRail}>
              <Pressable accessibilityRole="checkbox" accessibilityLabel={step} accessibilityState={{ checked: done, disabled: skillLearning.busy }} disabled={skillLearning.busy}
                onPress={() => void skillLearning.changeStep(skill.id, index, !done)} style={styles.timelineHit}>
                <View style={[styles.timelineDot, done ? styles.timelineDone : current ? styles.timelineNow : styles.timelineLater]}>
                  {done ? <MasarakIcon name="check" size={13} color={colors.onPrimary} /> : null}
                </View>
              </Pressable>
              {index < skill.steps.length - 1 ? <View style={styles.timelineLine} /> : null}
            </View>
            <View style={styles.timelineCopy}>
              <Text style={[styles.stepText, done && styles.stepTextDone, en && styles.ltr]}>{step}</Text>
              {resource ? <View style={styles.stepResource}>
                <View style={[styles.rowBetween, en && styles.rowLtr]}>
                  <Text style={[styles.resourceLineText, en && styles.ltr]} numberOfLines={2}>{resource.title} · {resource.provider}</Text>
                  {badge(resource.badge)}
                </View>
                <Pressable accessibilityRole="button" disabled={skillLearning.busy} onPress={() => void openResource(skill.id, resource.url, true)} style={styles.primaryButtonSmall}>
                  <Text style={styles.primaryButtonText}>{t('بدء جلسة وفتح المورد', 'Start a session & open the resource')}</Text>
                </Pressable>
              </View> : null}
            </View>
          </View>;
        })}
      </View>

      {skill.resources.length ? <>
        <Text style={[styles.sectionTitle, en && styles.ltr]}>{t('الموارد', 'Resources')}</Text>
        <View style={styles.listCard}>
          {skill.resources.map(resource => {
            const catalogId = resource.catalogId;
            const completed = catalogId ? Boolean(courseProgress.progress[catalogId]) : false;
            return <View key={resource.key} style={styles.resourceRow}>
              <Pressable accessibilityRole="link" onPress={() => void openResource(skill.id, resource.url, false)} style={[styles.rowBetween, en && styles.rowLtr]}>
                <View style={styles.flex}>
                  <Text style={[styles.rowTitle, en && styles.ltr]}>{resource.title} ↗</Text>
                  <Text style={[styles.small, en && styles.ltr]}>{[resource.provider, resource.meta].filter(Boolean).join(' · ')}</Text>
                </View>
                {badge(resource.badge)}
              </Pressable>
              {catalogId ? <Pressable accessibilityRole="checkbox" accessibilityLabel={t(`الدورة مكتملة: ${resource.title}`, `Course complete: ${resource.title}`)} accessibilityState={{ checked: completed, disabled: !courseProgress.ready || courseProgress.busy }} disabled={!courseProgress.ready || courseProgress.busy}
                onPress={() => void courseProgress.change(catalogId, !completed)} style={[styles.courseCheck, en && styles.rowLtr]}>
                <View style={[styles.boxSmall, completed ? styles.boxOn : styles.boxOff]}>{completed ? <MasarakIcon name="check" size={12} color={colors.onPrimary} /> : null}</View>
                <Text style={[styles.small, en && styles.ltr]}>{t('الدورة مكتملة', 'Course complete')}</Text>
              </Pressable> : null}
            </View>;
          })}
        </View>
      </> : null}

      <View style={[styles.card, styles.rowCard, en && styles.rowLtr]}>
        <Text style={[styles.note, styles.flex, en && styles.ltr]}>{t('تعلمت برا التطبيق؟ تسجيل الجلسة يحسبها لك.', 'Learned outside the app? Log the session so it counts.')}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={t(`تسجيل جلسة: ${skill.name}`, `Log a session: ${skill.name}`)} disabled={skillLearning.busy} onPress={() => void skillLearning.recordSession(skill.id)} style={styles.outlineSmall}>
          <Text style={styles.outlineSmallText}>{t('+ جلسة', '+ Session')}</Text>
        </Pressable>
      </View>
      <Pressable accessibilityRole="button" disabled={learning.busy} onPress={() => void removeItem(skill.id, skill.name)}>
        <Text style={styles.removeLink}>{t('إزالة المهارة من الخطة', 'Remove the skill from the plan')}</Text>
      </Pressable>
    </>;
  }

  function renderCert(cert: typeof certs[number]) {
    const stage = cert.achieved ? 2 : cert.prep.stage;
    const stageNotes = [
      t('المهارات اللي تجهزك أول، وبعدها قائمة «قبل الحجز». ما يلزم تحديد موعد الحين.', 'Skills that prepare you first, then the “before booking” list. No date needed yet.'),
      t('حجز الموعد يكون من الصفحة الرسمية، والمراجعة على نقاط الضعف قبله.', 'Book on the official page and review weak areas before the exam.'),
      t('اجتزت الاختبار، وانحسبت الشهادة في ملفك.', 'You passed, and the certificate counts in your profile.'),
    ];
    const checks: [string, string][] = [
      [t('قراءة أهداف الاختبار الرسمية', 'Read the official exam objectives'), t('من صفحة الجهة المانحة', 'From the issuer’s page')],
      [t('اختبار تجريبي كامل', 'A full practice exam'), t('بنفس مدة الاختبار الحقيقي', 'Timed like the real exam')],
      [t('مراجعة نقاط الضعف من الاختبار التجريبي', 'Review weak areas from the practice exam'), t('جلستين قصيرة تكفي غالبًا', 'Two short sessions usually do')],
    ];
    return <>
      <View style={styles.card}>
        <View style={[styles.rowCard, en && styles.rowLtr]}>
          <View style={styles.certIconLarge}><MasarakIcon name="certificate" size={24} color={colors.gold} /></View>
          <View style={styles.flex}>
            <Text style={[styles.detailTitleSmall, en && styles.ltr]}>{cert.copy.title}</Text>
            <Text style={[styles.small, en && styles.ltr]}>{[cert.copy.provider, cert.copy.level, cert.countsForGoal ? t('+٥ للجاهزية', '+5 readiness') : ''].filter(Boolean).join(' · ')}</Text>
          </View>
        </View>
        <Text style={[styles.note, en && styles.ltr]}>{cert.copy.note}</Text>
        <Text style={[styles.small, en && styles.ltr]}>{t('التكلفة: ', 'Cost: ')}{cert.copy.cost}</Text>
        <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(cert.item.url)}><Text style={[styles.link, en && styles.ltr]}>{t('الصفحة الرسمية ↗', 'Official page ↗')}</Text></Pressable>
      </View>

      <View style={styles.card}>
        <Text style={[styles.sectionTitle, en && styles.ltr]}>{t('وين وصلت؟', 'Where are you?')}</Text>
        <View accessibilityRole="radiogroup" style={[styles.stageButtons, en && styles.rowLtr]}>
          {[t('تجهيز', 'Prepare'), t('حجز الاختبار', 'Book exam'), t('اجتياز', 'Pass')].map((label, index) => {
            const now = index === stage;
            const past = index < stage;
            return <Pressable key={label} accessibilityRole="radio" accessibilityLabel={label} accessibilityState={{ checked: now, disabled: cert.achieved || certifications.busy }} disabled={cert.achieved || certifications.busy}
              onPress={() => index === 2 ? void certifications.change(cert.item.id, true) : void changePrep(cert.item.id, current => ({ ...current, stage: index === 1 ? 1 : 0 }))}
              style={[styles.stageButton, now ? styles.stageButtonNow : past ? styles.stageButtonPast : null]}>
              <Text style={[styles.stageButtonText, now && styles.stageButtonTextNow, past && styles.stageButtonTextPast]}>{label}</Text>
              {past ? <Text style={[styles.stageButtonHint, styles.stageButtonTextPast]}>{t('خلصت ✓', 'Done ✓')}</Text> : null}
            </Pressable>;
          })}
        </View>
        <Text style={[styles.stageNote, en && styles.ltr]}>{stageNotes[stage]}</Text>
      </View>

      <Text style={[styles.sectionTitle, en && styles.ltr]}>{t('قبل الحجز', 'Before booking')}</Text>
      <View style={styles.listCard}>
        {checks.map(([title, meta], index) => {
          const done = cert.prep.checks.includes(index);
          return <Pressable key={title} accessibilityRole="checkbox" accessibilityState={{ checked: done }} accessibilityLabel={title}
            onPress={() => void changePrep(cert.item.id, current => ({ ...current, checks: done ? current.checks.filter(item => item !== index) : [...current.checks, index] }))}
            style={[styles.pickRow, styles.checkRow, en && styles.rowLtr]}>
            <View style={[styles.box, done ? styles.boxOn : styles.boxOff]}>{done ? <MasarakIcon name="check" size={14} color={colors.onPrimary} /> : null}</View>
            <View style={styles.flex}>
              <Text style={[styles.rowTitle, en && styles.ltr]}>{title}</Text>
              <Text style={[styles.small, en && styles.ltr]}>{meta}</Text>
            </View>
          </Pressable>;
        })}
      </View>

      {cert.achieved ? <View accessibilityLiveRegion="polite" style={[styles.toast, en && styles.rowLtr]}>
        <View style={styles.toastIcon}><MasarakIcon name="check" size={15} color={colors.contrastPanel} /></View>
        <Text style={[styles.toastText, en && styles.ltr]}>{t('مبروك! انحسبت في جاهزيتك وانضافت لملفك.', 'Congratulations! It counts in your readiness and profile.')}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={t('تراجع عن اجتياز الشهادة', 'Undo passing the certificate')} disabled={certifications.busy} onPress={() => void certifications.change(cert.item.id, false)} style={styles.toastButton}><Text style={styles.toastAction}>{t('تراجع', 'Undo')}</Text></Pressable>
      </View> : <Pressable accessibilityRole="button" disabled={certifications.busy || !certifications.ready} onPress={() => void certifications.change(cert.item.id, true)} style={styles.primaryButton}>
        <Text style={styles.primaryButtonText}>{cert.countsForGoal ? t('اجتزت الاختبار · +٥ للجاهزية', 'I passed · +5 readiness') : t('اجتزت الاختبار', 'I passed')}</Text>
      </Pressable>}
      <Pressable accessibilityRole="button" disabled={learning.busy} onPress={() => void removeItem(cert.planId, cert.copy.title)}>
        <Text style={styles.removeLink}>{t('إزالة الشهادة من الخطة', 'Remove the certificate from the plan')}</Text>
      </Pressable>
    </>;
  }

  const openSkill = detail ? skills.find(skill => skill.id === detail) : undefined;
  const openCert = detail ? certs.find(cert => cert.planId === detail) : undefined;
  const errors = [...new Set([learning.error, courseProgress.error, skillLearning.error, certifications.error].filter(Boolean))];

  return <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
    <ScrollView contentContainerStyle={styles.content}>
      {openSkill || openCert ? <Pressable accessibilityRole="button" onPress={() => setDetail(null)} style={styles.backRow}>
        <Text style={[styles.backText, en && styles.ltr]}>{t('→ خطتي', '← My plan')}</Text>
      </Pressable> : <View style={[styles.header, en && styles.rowLtr]}>
        <View style={styles.flex}>
          <Text style={[styles.title, en && styles.ltr]}>{t('خطتي', 'My plan')}</Text>
          <Text style={[styles.note, en && styles.ltr]}>{goalName ? t(`مسار ${goalName}`, `${goalName} path`) : t('خطة تعلّم على وقتك', 'Learning on your own time')}</Text>
        </View>
        {goalId && skills.length ? <Pressable accessibilityRole="button" accessibilityLabel={t('تغيير وقت التعلم', 'Change learning time')} onPress={() => router.push({ pathname: '/roadmap', params: { id: goalId } } as never)} style={styles.outlineSmall}>
          <Text style={styles.outlineSmallText}>{t(`${hoursPerWeek} س/أسبوع`, `${hoursPerWeek} h/week`)}</Text>
        </Pressable> : null}
      </View>}

      {renderToast()}
      {visibleToast?.kind === 'added' && visibleToast.fromPath && !detail ? <Pressable accessibilityRole="button" onPress={() => router.canGoBack() ? router.back() : router.push('/careers' as never)}>
        <Text style={styles.centerLink}>{t('→ رجوع للمسار وإضافة غيرها', '← Back to the path to add more')}</Text>
      </Pressable> : null}

      {errors.map(message => <Text key={message} accessibilityRole="alert" style={[styles.note, styles.error, en && styles.ltr]}>{message}</Text>)}

      {!learning.ready ? <Text style={[styles.note, en && styles.ltr]}>{t('جارٍ تحميل خطتك…', 'Loading your plan…')}</Text>
        : openSkill ? renderSkill(openSkill)
          : openCert ? renderCert(openCert)
            : skills.length === 0 && certs.length === 0 ? renderEmpty()
              : renderOverview()}
    </ScrollView>
  </SafeAreaView>;
}

const styles = createAdaptiveStyles(() => ({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 18, paddingTop: 14, paddingBottom: 60, gap: 14 },
  ltr: { textAlign: 'left', writingDirection: 'ltr' },
  rowLtr: { flexDirection: 'row' },
  flex: { flex: 1, minWidth: 0, gap: 2 },
  pressed: { opacity: 0.7 },
  header: { flexDirection: 'row-reverse', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 },
  title: { color: colors.navy, fontSize: 27, lineHeight: 36, fontWeight: '700', textAlign: 'right' },
  backRow: { minHeight: 44, justifyContent: 'center' },
  backText: { color: colors.primary, fontSize: 15, fontWeight: '600', textAlign: 'right' },
  note: { color: colors.muted, fontSize: 13, lineHeight: 20, textAlign: 'right' },
  small: { color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: 'right' },
  error: { color: colors.error },
  link: { color: colors.primary, fontSize: 13, fontWeight: '700', textAlign: 'right', paddingVertical: 4 },
  centerLink: { color: colors.primary, fontSize: 14, fontWeight: '600', textAlign: 'center', paddingVertical: 10 },
  emptyList: { padding: 14 },
  rowBetween: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 18, padding: 15, gap: 10 },
  example: { opacity: 0.6, gap: 12 },
  exampleTag: { color: colors.muted, backgroundColor: colors.soft, borderRadius: 99, paddingHorizontal: 9, paddingVertical: 2, fontSize: 11, fontWeight: '700', overflow: 'hidden' },
  exampleIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
  exampleRow: { gap: 5 },
  cardNew: { borderWidth: 2, borderColor: colors.primary },
  rowCard: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10 },
  cardTitle: { color: colors.navy, fontSize: 16, lineHeight: 24, fontWeight: '700', textAlign: 'right' },
  rowTitle: { color: colors.ink, fontSize: 14, lineHeight: 21, fontWeight: '700', textAlign: 'right' },
  rowCount: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  section: { gap: 10 },
  sectionTitle: { color: colors.navy, fontSize: 17, lineHeight: 25, fontWeight: '700', textAlign: 'right' },
  sectionCount: { color: colors.muted, fontSize: 13, fontWeight: '500' },
  toast: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10, backgroundColor: colors.contrastPanel, borderRadius: 16, paddingVertical: 6, paddingRight: 12, paddingLeft: 6 },
  toastIcon: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.contrastAccent, alignItems: 'center', justifyContent: 'center' },
  toastText: { flex: 1, color: colors.contrastOnPanel, fontSize: 13, lineHeight: 20, textAlign: 'right' },
  toastButton: { minHeight: 44, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' },
  toastAction: { color: colors.contrastAccent, fontSize: 13, fontWeight: '800' },
  hero: { backgroundColor: colors.contrastPanel, borderRadius: 22, padding: 18, gap: 14 },
  heroTop: { flexDirection: 'row-reverse', alignItems: 'center', gap: 16 },
  heroCopy: { flex: 1, gap: 4 },
  heroEyebrow: { color: colors.contrastAccent, fontSize: 12, fontWeight: '700', textAlign: 'right' },
  heroTitle: { color: colors.contrastOnPanel, fontSize: 18, lineHeight: 27, fontWeight: '700', textAlign: 'right' },
  heroMuted: { color: colors.contrastOnPanel, opacity: 0.78, fontSize: 12, lineHeight: 19, textAlign: 'right' },
  week: { flexDirection: 'row-reverse', justifyContent: 'space-between' },
  weekDay: { alignItems: 'center', gap: 4, flex: 1 },
  weekName: { color: colors.contrastOnPanel, opacity: 0.6, fontSize: 10 },
  weekNameToday: { opacity: 1, fontWeight: '700' },
  weekDot: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  weekDone: { backgroundColor: colors.contrastAccent },
  weekToday: { borderWidth: 2, borderStyle: 'dashed', borderColor: colors.contrastAccent },
  weekStudy: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  weekOff: { width: 6, height: 6, borderRadius: 3, marginVertical: 11, backgroundColor: 'rgba(255,255,255,0.25)' },
  nextCard: { backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.primary, borderRadius: 20, padding: 15, gap: 10 },
  nextEyebrow: { color: colors.primary, fontSize: 12, fontWeight: '700', textAlign: 'right' },
  nextTitle: { color: colors.navy, fontSize: 16, lineHeight: 25, fontWeight: '700', textAlign: 'right' },
  resourceLine: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8, backgroundColor: colors.soft, borderRadius: 12, padding: 10 },
  resourceLineText: { flex: 1, color: colors.ink, fontSize: 12, lineHeight: 18, textAlign: 'right' },
  badge: { overflow: 'hidden', borderRadius: 7, paddingHorizontal: 8, paddingVertical: 2, fontSize: 11, fontWeight: '700' },
  badgeFree: { backgroundColor: colors.successSurface, color: colors.primary },
  badgeWarm: { backgroundColor: colors.warningSurface, color: colors.gold },
  primaryButton: { minHeight: 50, borderRadius: 14, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 },
  primaryButtonSmall: { minHeight: 44, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  primaryButtonText: { color: colors.onPrimary, fontSize: 14, fontWeight: '700', textAlign: 'center' },
  disabledButton: { minHeight: 50, borderRadius: 14, backgroundColor: colors.track, alignItems: 'center', justifyContent: 'center' },
  disabledButtonText: { color: colors.muted, fontSize: 14, fontWeight: '600' },
  outlineSmall: { minHeight: 44, paddingHorizontal: 12, borderRadius: 11, borderWidth: 1, borderColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  outlineSmallText: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  dashedButton: { minHeight: 50, borderRadius: 14, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.muted, alignItems: 'center', justifyContent: 'center' },
  dashedButtonText: { color: colors.primary, fontSize: 14, fontWeight: '700' },
  segment: { flexDirection: 'row-reverse', gap: 3, backgroundColor: colors.soft, borderRadius: 11, padding: 3 },
  segmentItem: { minHeight: 36, paddingHorizontal: 10, borderRadius: 9, justifyContent: 'center' },
  segmentOn: { backgroundColor: colors.surface },
  segmentText: { color: colors.muted, fontSize: 12 },
  segmentTextOn: { color: colors.ink, fontWeight: '700' },
  listCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 18, overflow: 'hidden' },
  skillRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 12, padding: 14, borderBottomWidth: 1, borderBottomColor: colors.soft },
  skillIndex: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  skillIndexActive: { backgroundColor: colors.primary },
  skillIndexDone: { backgroundColor: colors.mint },
  skillIndexIdle: { backgroundColor: colors.soft },
  skillIndexText: { color: colors.muted, fontSize: 13, fontWeight: '700' },
  skillIndexTextActive: { color: colors.onPrimary },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.track, overflow: 'hidden', marginVertical: 3 },
  trackLarge: { height: 8, borderRadius: 4, backgroundColor: colors.track, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4, backgroundColor: colors.primary },
  newCard: { margin: 10, padding: 14, gap: 8, borderRadius: 16, borderWidth: 2, borderColor: colors.primary, backgroundColor: colors.surface },
  firstStep: { color: colors.ink, fontSize: 13, lineHeight: 20, textAlign: 'right', backgroundColor: colors.soft, borderRadius: 12, padding: 10, overflow: 'hidden' },
  certIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.warningSurface, alignItems: 'center', justifyContent: 'center' },
  certIconLarge: { width: 48, height: 48, borderRadius: 14, backgroundColor: colors.warningSurface, alignItems: 'center', justifyContent: 'center' },
  stages: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  stageItem: { flexDirection: 'row-reverse', alignItems: 'center', gap: 5 },
  stageDot: { width: 16, height: 16, borderRadius: 8 },
  stageDone: { backgroundColor: colors.primary },
  stageNow: { backgroundColor: colors.mint, borderWidth: 2, borderColor: colors.primary },
  stageLater: { borderWidth: 2, borderColor: colors.border },
  stageLabel: { color: colors.muted, fontSize: 11 },
  stageLabelNow: { color: colors.primary, fontWeight: '700' },
  pickRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 12, minHeight: 56, borderTopWidth: 1, borderTopColor: colors.soft, paddingVertical: 8 },
  checkRow: { paddingHorizontal: 14 },
  box: { width: 24, height: 24, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  boxSmall: { width: 20, height: 20, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: colors.primary },
  boxOff: { borderWidth: 1.5, borderColor: colors.muted },
  detailTitle: { color: colors.navy, fontSize: 24, lineHeight: 34, fontWeight: '700', textAlign: 'right' },
  detailTitleSmall: { color: colors.navy, fontSize: 19, lineHeight: 28, fontWeight: '700', textAlign: 'right' },
  chips: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 6 },
  chip: { overflow: 'hidden', color: colors.ink, fontSize: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, borderRadius: 9, paddingHorizontal: 10, paddingVertical: 4 },
  timelineRow: { flexDirection: 'row-reverse', gap: 10 },
  timelineRail: { width: 44, alignItems: 'center' },
  timelineHit: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  timelineDot: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  timelineDone: { backgroundColor: colors.primary },
  timelineNow: { backgroundColor: colors.mint, borderWidth: 2, borderColor: colors.primary },
  timelineLater: { backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.border },
  timelineLine: { flex: 1, width: 2, minHeight: 10, backgroundColor: colors.border },
  timelineCopy: { flex: 1, paddingTop: 11, paddingBottom: 14, gap: 8 },
  stepText: { color: colors.ink, fontSize: 14, lineHeight: 22, fontWeight: '600', textAlign: 'right' },
  stepTextDone: { color: colors.muted },
  stepResource: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 12, gap: 10 },
  resourceRow: { padding: 14, gap: 8, borderBottomWidth: 1, borderBottomColor: colors.soft },
  courseCheck: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8, minHeight: 40 },
  stageButtons: { flexDirection: 'row-reverse', gap: 6 },
  stageButton: { flex: 1, minHeight: 60, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', gap: 2, paddingHorizontal: 4 },
  stageButtonNow: { borderWidth: 2, borderColor: colors.primary, backgroundColor: colors.mint },
  stageButtonPast: { borderColor: colors.primary, backgroundColor: colors.primary },
  stageButtonText: { color: colors.muted, fontSize: 13, fontWeight: '600', textAlign: 'center' },
  stageButtonTextNow: { color: colors.primary, fontWeight: '700' },
  stageButtonTextPast: { color: colors.onPrimary },
  stageButtonHint: { fontSize: 10 },
  stageNote: { color: colors.ink, fontSize: 13, lineHeight: 21, textAlign: 'right', backgroundColor: colors.soft, borderRadius: 12, padding: 10, overflow: 'hidden' },
  removeLink: { color: colors.error, fontSize: 13, fontWeight: '600', textAlign: 'center', paddingVertical: 12 },
}));
