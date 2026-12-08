import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Linking, Platform, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DisclosureCard } from '../components/disclosure-card';
import { CareerPathSteps } from '../components/career-path-steps';
import { MasarakIcon } from '../components/masarak-icon';
import { colors, createAdaptiveStyles, ui } from '../constants/design';
import { useAppPreferences } from '../contexts/app-preferences-context';
import { jobPathById, jobPaths } from '../constants/job-paths';
import { useLearningPlan } from '../hooks/use-learning-plan';
import { useMarketSkills } from '../hooks/use-market-skills';
import { marketRowLabel, marketSkillReport } from '../utils/market-skills';
import { useLearningResources } from '../hooks/use-learning-resources';
import { usePersonalProfile } from '../hooks/use-personal-profile';
import { useSkillProfile } from '../hooks/use-skill-profile';
import { getCareerMatches } from '../utils/path-matching';
import { LEARNING_HOURS_OPTIONS, readLearningSchedule, saveLearningSchedule, type LearningSchedule } from '../utils/learning-schedule';
import { DEFAULT_HOURS_PER_WEEK, firstWeekTasks, learningOrder, minutesPerDay, weeksText } from '../utils/learning-estimate';
import { LearningReminderError, REMINDER_TIME_OPTIONS, formatReminderTime, readLearningReminderEnabled, readLearningReminderTime, setLearningReminderEnabled } from '../utils/path-reminder';

const ROADMAP_SKILLS = 6;

export default function RoadmapScreen() {
  useLearningResources();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const requestedId = Array.isArray(params.id) ? params.id[0] : params.id;
  const { language } = useAppPreferences();
  const [renderedAt] = useState(() => Date.now());
  const en = language === 'en';
  const t = (ar: string, english: string) => en ? english : ar;
  const skillState = useSkillProfile();
  const personalState = usePersonalProfile();
  const learning = useLearningPlan();
  const marketSkills = useMarketSkills();
  const [schedule, setSchedule] = useState<LearningSchedule | null>(null);
  const [scheduleReady, setScheduleReady] = useState(false);
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [reminderOn, setReminderOn] = useState(false);
  const [reminderTime, setReminderTime] = useState('19:00');
  const [reminderBusy, setReminderBusy] = useState(false);
  const [reminderNote, setReminderNote] = useState('');
  const [starting, setStarting] = useState(false);
  useEffect(() => {
    let active = true;
    void Promise.all([readLearningReminderEnabled(), readLearningReminderTime()])
      .then(([enabled, time]) => { if (active) { setReminderOn(enabled); setReminderTime(time); } })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);
  useEffect(() => {
    let active = true;
    void readLearningSchedule().then(value => { if (active) setSchedule(value); }).catch(() => {
      if (active) setScheduleError(language === 'en' ? 'Could not load your saved learning time.' : 'تعذّر تحميل وقت التعلم المحفوظ.');
    }).finally(() => { if (active) setScheduleReady(true); });
    return () => { active = false; };
  }, [language]);
  const matches = getCareerMatches({ skillProfile: skillState.profile, personal: personalState.personal, marketSkills: marketSkills.confirmed });
  const career = jobPathById(requestedId)
    ?? jobPaths.find(path => path.baseCareerId === requestedId)
    ?? jobPathById(personalState.personal?.careerGoal)
    ?? jobPaths.find(path => path.baseCareerId === personalState.personal?.careerGoal)
    ?? jobPathById(matches[0]?.career_id)
    ?? jobPaths.find(path => path.baseCareerId === matches[0]?.career_id)
    ?? jobPaths[0]
    ?? null;
  // Concrete job-ad skills of this title; missing ones first, in priority order.
  const report = career ? marketSkillReport(career.id, skillState.profile, marketSkills.confirmed) : null;
  const matchedIds = new Set(report?.matchedCore.map(row => row.skill_id) ?? []);
  const coreSkills = report ? [...report.missingCore, ...report.matchedCore].slice(0, ROADMAP_SKILLS) : [];
  const weekdays = en ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] : ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
  const weekdayNames = en ? ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] : ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  // Durations come from each skill's estimated hours (see learning-estimate).
  const allCore = report?.core ?? [];
  const missingIds = report?.missingCore.map(item => item.skill_id) ?? [];
  // "My plan" still follows the skills-framework competency behind each missing skill.
  const missingPlanIds = [...new Set(report?.missingCore.map(item => item.plan_skill_id) ?? [])];
  const hours = schedule?.hoursPerWeek ?? DEFAULT_HOURS_PER_WEEK;
  const order = learningOrder(allCore, missingIds, hours);
  const firstWeek = schedule ? firstWeekTasks(order.rows[0]?.name, schedule.weekdays, schedule.hoursPerWeek, en) : [];
  const hoursOptions = LEARNING_HOURS_OPTIONS;
  const paceNames: Record<number, { ar: string; en: string; tagAr: string; tagEn: string }> = {
    3: { ar: 'خفيف', en: 'Light', tagAr: 'مع الدوام أو الدراسة', tagEn: 'Alongside work or study' },
    5: { ar: 'متوازن', en: 'Balanced', tagAr: 'الأنسب لأغلب الناس', tagEn: 'Suits most people' },
    7: { ar: 'جاد', en: 'Serious', tagAr: 'لو تبي تخلص أسرع', tagEn: 'To finish sooner' },
    10: { ar: 'مكثف', en: 'Intensive', tagAr: 'وقت فراغ كامل', tagEn: 'Plenty of free time' },
  };
  // Quick choices; the Saudi weekend is Friday and Saturday.
  const dayPresets = [
    { key: 'work', label: t('أيام الدوام', 'Workdays'), days: [0, 1, 2, 3, 4] },
    { key: 'alternate', label: t('يوم ويوم', 'Every other day'), days: [0, 2, 4] },
    { key: 'weekend', label: t('الويكند', 'Weekend'), days: [5, 6] },
  ];
  const perDay = schedule?.weekdays.length ? minutesPerDay(schedule.hoursPerWeek, schedule.weekdays.length) : 0;
  const dayCountText = (count: number, english: boolean) => english ? (count === 1 ? '1 day' : `${count} days`) : count === 1 ? 'يوم واحد' : count === 2 ? 'يومين' : `${count} أيام`;
  const monthsAr = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const monthsEn = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const end = order.totalWeeks ? new Date(renderedAt + order.totalWeeks * 7 * 86400000) : null;
  const endDate = end ? `${end.getDate()} ${(en ? monthsEn : monthsAr)[end.getMonth()]}` : null;

  async function updateSchedule(next: LearningSchedule) {
    setSchedule(next);
    setScheduleError(null);
    if (!next.weekdays.length) return;
    try {
      setSchedule(await saveLearningSchedule(next));
      // A running reminder follows the new study days.
      if (reminderOn) await setLearningReminderEnabled(true, language, reminderTime).catch(() => undefined);
    }
    catch { setScheduleError(t('تعذّر حفظ وقت الخطة. حاول مرة ثانية.', 'Could not save plan time. Please try again.')); }
  }

  async function updateReminder(enabled: boolean, time = reminderTime) {
    if (reminderBusy) return;
    setReminderBusy(true); setReminderNote('');
    try { await setLearningReminderEnabled(enabled, language, time); setReminderOn(enabled); setReminderTime(time); }
    catch (failure) {
      const code = failure instanceof LearningReminderError ? failure.code : 'schedule-failed';
      setReminderNote(code === 'permission-denied'
        ? t('لم يُسمح بالإشعارات، فلن يصل التذكير. يمكن السماح بها من إعدادات الجهاز.', 'Notifications are not allowed, so no reminder will arrive. You can allow them in device settings.')
        : code === 'unsupported' ? t('التذكير يعمل في تطبيق الجوال فقط.', 'Reminders work in the mobile app only.')
        : t('تعذّر ضبط التذكير. حاول مرة ثانية.', 'Could not set the reminder. Try again.'));
    } finally { setReminderBusy(false); }
  }

  // The person chooses the skills. Starting the plan adds only the first missing skill,
  // and only when none of this path's skills is in My Plan yet; nothing is removed.
  async function startPlan() {
    if (starting) return;
    setStarting(true);
    try {
      const chosen = missingPlanIds.some(id => learning.plan.includes(id));
      const first = report?.missingCore.find(row => row.plan_skill_id);
      if (learning.ready && !chosen && first && await learning.addItems([first.plan_skill_id])) {
        router.push({ pathname: '/learning-plan', params: { added: first.plan_skill_id, label: marketRowLabel(first, en) } } as never);
      } else router.push('/learning-plan' as never);
    } finally { setStarting(false); }
  }

  // Adding or removing one skill keeps the person on this page.
  async function togglePlanSkill(skill: { plan_skill_id: string }, inPlan: boolean) {
    await learning.change(skill.plan_skill_id, !inPlan);
  }

  return <SafeAreaView edges={['top', 'left', 'right']} style={ui.screen}>
    <ScrollView contentContainerStyle={styles.content}>
      <View style={[styles.topBar, en && styles.rowLtr]}>
        <Pressable accessibilityRole="button" onPress={() => router.canGoBack() ? router.back() : router.replace('/home')} style={[styles.backButton, en && styles.rowLtr]}>
          <MasarakIcon name="arrow" size={19} color={colors.ink} />
          <Text style={[styles.topBarTitle, en && styles.ltr]}>{t('خطتك', 'Your plan')}</Text>
        </Pressable>
        <Text style={styles.more}>···</Text>
      </View>

      {career ? <CareerPathSteps active={3} careerId={career.id} /> : null}

      <View style={styles.titleBlock}>
        <Text style={[styles.pageTitle, en && styles.ltr]}>{t('كم وقت عندك؟', 'How much time do you have?')}</Text>
        <Text style={[styles.subtitle, en && styles.ltr]}>{t('اختر الإيقاع والأيام، وتشوف متى تخلص على طول. تقدر تغيّرها أي وقت.', 'Pick a pace and days to see when you finish. You can change them any time.')}</Text>
      </View>

      {!skillState.ready || !personalState.ready || !learning.ready || !marketSkills.ready ? <View style={ui.card}><Text style={[ui.text, en && styles.ltr]}>{t('جارٍ تجهيز خطتك من ملفك…', 'Building your plan from your profile…')}</Text></View> : null}
      {skillState.error || personalState.error || learning.error || scheduleError ? <View style={styles.errorBox}>
        <Text accessibilityRole="alert" style={[styles.errorText, en && styles.ltr]}>{skillState.error || personalState.error || learning.error || scheduleError}</Text>
        {learning.error ? <Pressable accessibilityRole="button" onPress={() => void learning.reload()}><Text style={[ui.link, en && styles.ltr]}>{t('إعادة تحميل الخطة', 'Reload plan')}</Text></Pressable> : null}
      </View> : null}

      <Text style={[styles.groupTitle, en && styles.ltr]}>{t('الإيقاع', 'Pace')}</Text>
      <View style={[styles.paceGrid, en && styles.rowLtr]}>
        {hoursOptions.map(option => {
          const selected = schedule?.hoursPerWeek === option;
          const pace = paceNames[option];
          const weeks = order.totalHours ? Math.ceil(order.totalHours / option) : 0;
          return <Pressable key={option} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => void updateSchedule({ hoursPerWeek: option, weekdays: schedule?.weekdays ?? [] })} style={({ pressed }) => [styles.paceCard, selected && styles.paceCardOn, pressed && ui.pressed]}>
            <View style={[styles.paceHead, en && styles.rowLtr]}>
              <Text style={[styles.paceName, en && styles.ltr]}>{en ? pace?.en : pace?.ar}</Text>
              <Text style={[styles.paceHours, selected && styles.paceHoursOn]}>{t(`${option} س/أسبوع`, `${option} h/wk`)}</Text>
            </View>
            <Text style={[styles.paceWeeks, selected && styles.paceWeeksOn, en && styles.ltr]}>{weeks ? t(`تخلص بعد ${weeksText(weeks, false)}`, `Done in ${weeksText(weeks, true)}`) : t('المهارات الأساسية مكتملة', 'Core skills complete')}</Text>
            <Text style={[styles.paceTag, en && styles.ltr]}>{en ? pace?.tagEn : pace?.tagAr}</Text>
          </Pressable>;
        })}
      </View>

      <View style={[styles.daysHead, en && styles.rowLtr]}>
        <Text style={[styles.groupTitle, en && styles.ltr]}>{t('أيام التعلّم', 'Study days')}</Text>
        <View style={[styles.presetRow, en && styles.rowLtr]}>
          {dayPresets.map(preset => <Pressable key={preset.key} accessibilityRole="button" onPress={() => void updateSchedule({ hoursPerWeek: schedule?.hoursPerWeek ?? DEFAULT_HOURS_PER_WEEK, weekdays: preset.days })} style={({ pressed }) => [styles.preset, pressed && ui.pressed]}><Text style={styles.presetText}>{preset.label}</Text></Pressable>)}
        </View>
      </View>
      <View style={[styles.dayRow, en && styles.rowLtr]}>
        {weekdays.map((day, index) => {
          const selected = Boolean(schedule?.weekdays.includes(index));
          return <Pressable key={day} accessibilityRole="button" accessibilityState={{ selected }} accessibilityLabel={weekdayNames[index]} onPress={() => { const base = schedule ?? { hoursPerWeek: DEFAULT_HOURS_PER_WEEK, weekdays: [] }; const nextDays = selected ? base.weekdays.filter(value => value !== index) : [...base.weekdays, index].sort((a, b) => a - b); if (nextDays.length) void updateSchedule({ ...base, weekdays: nextDays }); }} style={[styles.dayButton, selected && styles.dayButtonOn]}>
            <Text style={[styles.dayText, selected && styles.dayTextOn]}>{day}</Text>
            {selected && perDay ? <Text style={styles.dayMinutes}>{perDay}{t('د', 'm')}</Text> : null}
          </Pressable>;
        })}
      </View>

      <View style={styles.summary}>
        <Text style={[styles.summaryEyebrow, en && styles.ltr]}>{t('ملخص خطتك', 'Your plan summary')}</Text>
        {schedule && schedule.weekdays.length ? <>
          <Text style={[styles.summaryTitle, en && styles.ltr]}>{order.totalWeeks
            ? t(`${schedule.hoursPerWeek} ساعات على ${dayCountText(schedule.weekdays.length, false)}، وتخلص المهارات الناقصة بعد ${weeksText(order.totalWeeks, false)}`, `${schedule.hoursPerWeek} h over ${dayCountText(schedule.weekdays.length, true)}; the missing skills take ${weeksText(order.totalWeeks, true)}`)
            : t('المهارات الأساسية مكتملة؛ الخطة تركز على المشاريع والشهادة.', 'Core skills are complete; the plan focuses on projects and a certificate.')}</Text>
          <View style={[styles.statRow, en && styles.rowLtr]}>
            <View style={styles.stat}><Text style={styles.statValue}>{perDay}</Text><Text style={styles.statLabel}>{t('دقيقة باليوم', 'min a day')}</Text></View>
            <View style={styles.stat}><Text style={styles.statValue}>{order.totalWeeks}</Text><Text style={styles.statLabel}>{t('أسبوع', 'weeks')}</Text></View>
            <View style={styles.stat}><Text style={[styles.statValue, styles.statDate]}>{endDate ?? '—'}</Text><Text style={styles.statLabel}>{t('تخلص تقريبًا', 'about done by')}</Text></View>
          </View>
          {order.totalHours ? <Text style={[styles.summaryNote, en && styles.ltr]}>{t(`تقدير: المهارات الناقصة تحتاج نحو ${order.totalHours} ساعة.`, `Estimate: the missing skills need about ${order.totalHours} hours.`)}</Text> : null}
        </> : <Text style={[styles.summaryTitle, en && styles.ltr]}>{scheduleReady ? t('اختر الإيقاع والأيام عشان نحسب لك متى تخلص.', 'Pick a pace and days to see when you finish.') : t('جارٍ تحميل وقت خطتك…', 'Loading your schedule…')}</Text>}
      </View>

      {firstWeek.length ? <View style={ui.card}>
        <Text style={[styles.cardTitle, en && styles.ltr]}>{t('أسبوعك الأول', 'Your first week')}</Text>
        <Text style={[styles.note, en && styles.ltr]}>{t('البداية بمهارة:', 'Starting with:')} {order.rows[0] ? marketRowLabel(order.rows[0], en) : ''}</Text>
        {firstWeek.map(item => <View key={item.day} style={[styles.previewRow, en && styles.rowLtr]}><Text style={[styles.previewDay, en && styles.ltr]}>{weekdayNames[item.day]}</Text><Text style={[styles.previewSkill, en && styles.ltr]}>{item.task}</Text><Text style={styles.previewMinutes}>{item.minutes} {t('د', 'min')}</Text></View>)}
      </View> : null}

      <View style={ui.card}>
        <View style={[styles.reminderRow, en && styles.rowLtr]}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={[styles.cardTitle, en && styles.ltr]}>{t('تذكير في أيام التعلّم', 'Reminder on study days')}</Text>
            <Text style={[styles.note, en && styles.ltr]}>{reminderOn ? t(`الساعة ${formatReminderTime(reminderTime, false)} · في أيامك المختارة`, `At ${formatReminderTime(reminderTime, true)} · on your study days`) : t('غير مفعّل', 'Off')}{Platform.OS === 'web' ? t(' · يعمل في تطبيق الجوال فقط', ' · mobile app only') : ''}</Text>
          </View>
          <Switch accessibilityLabel={t('تذكير التعلّم', 'Learning reminder')} value={reminderOn} disabled={reminderBusy || Platform.OS === 'web'} onValueChange={value => void updateReminder(value)} trackColor={{ false: colors.border, true: colors.primary }} thumbColor={colors.surface} />
        </View>
        {reminderOn ? <View style={[styles.choiceRow, en && styles.rowLtr]}>{REMINDER_TIME_OPTIONS.map(time => <Pressable key={time} accessibilityRole="button" accessibilityState={{ selected: reminderTime === time }} disabled={reminderBusy} onPress={() => void updateReminder(true, time)} style={[styles.choice, reminderTime === time && styles.choiceSelected]}><Text style={[styles.choiceText, reminderTime === time && styles.choiceTextSelected]}>{formatReminderTime(time, en)}</Text></Pressable>)}</View> : null}
        {reminderNote ? <Text accessibilityRole="alert" style={[styles.note, en && styles.ltr]}>{reminderNote}</Text> : null}
      </View>

      {coreSkills.length ? <Text style={[styles.groupTitle, en && styles.ltr]}>{t('المهارات في خطتك', 'Skills in your plan')}</Text> : null}
      {coreSkills.length ? <Text style={[styles.note, en && styles.ltr]}>{t('أضف المهارات اللي تبيها بس. لو ما اخترت ولا وحدة، «بدء الخطة» يضيف أول مهارة ناقصة.', 'Add only the skills you want. If you pick none, “Start my plan” adds just the first missing skill.')}</Text> : null}

      {coreSkills.length ? <>
        {coreSkills.map((skill, index) => {
          const have = matchedIds.has(skill.skill_id);
          const inPlan = learning.plan.includes(skill.plan_skill_id);
          const label = marketRowLabel(skill, en);
          const alternatives = / or | أو /.test(en ? skill.name : skill.nameAr);
          const status = have ? t('عندك ✓', 'You have it ✓') : inPlan ? t('مضافة إلى خطتي', 'In My Plan') : t('ناقصة', 'Missing');
          return <DisclosureCard key={skill.skill_id} title={label} subtitle={t('مهارة أساسية', 'Core skill')} summary={status} status={`${have ? '✓ ' : ''}${String(index + 1).padStart(2, '0')}`} statusTone={have || inPlan ? 'success' : 'neutral'} defaultExpanded={false}>
              <View style={styles.skillDetails}>
                <Text style={[styles.skillDescription, en && styles.ltr]}>{alternatives
                  ? t(`مطلوبة في إعلانات هذا المسار، وتكفي وحدة منها. تحتاج نحو ${skill.hours} ساعة.`, `Asked for in this path's job ads; one of them is enough. About ${skill.hours} hours.`)
                  : t(`مطلوبة في إعلانات هذا المسار. تحتاج نحو ${skill.hours} ساعة.`, `Asked for in this path's job ads. About ${skill.hours} hours.`)}</Text>
                {skill.matchedBy ? <Text style={[styles.note, en && styles.ltr]}>{t(`موجودة في سيرتك: ${skill.matchedBy}`, `In your CV: ${skill.matchedBy}`)}</Text> : null}
                {skill.skill.resources.map(resource => <Pressable key={resource.url} accessibilityRole="link" onPress={() => void Linking.openURL(resource.url)} style={styles.resourceInfo}>
                  <Text style={[styles.detailHeading, en && styles.ltr]}>{resource.title} ↗</Text>
                  <Text style={[styles.resourceMeta, en && styles.ltr]}>{resource.provider} · {resource.access === 'free' ? t('مجاني', 'Free') : resource.access === 'paid' ? t('مدفوع', 'Paid') : t('المحتوى مجاني والشهادة مدفوعة', 'Free to learn, paid certificate')}</Text>
                </Pressable>)}
                {have ? null : <Pressable accessibilityRole="button" disabled={!learning.ready || learning.busy} style={styles.planButton} onPress={() => void togglePlanSkill(skill, inPlan)}><Text style={styles.planButtonText}>{inPlan ? `✓ ${t('أضيفت إلى خطتي — إزالة', 'Added to plan — remove')}` : `＋ ${t('إضافة المهارة إلى خطتي', 'Add skill to My Plan')}`}</Text></Pressable>}
              </View>
          </DisclosureCard>;
        })}
      </> : <View style={ui.card}>
        <Text style={[ui.heading, en && styles.ltr]}>{t('لم نتمكن من تكوين خارطة لهذا المسار', 'Could not build a roadmap for this path')}</Text>
        <Text style={[ui.text, en && styles.ltr]}>{t('الخارطة تظهر بعد اختيار مسار مهني أو إعادة تحميل الملف.', 'Choose a career path first or reload your profile.')}</Text>
        <Pressable accessibilityRole="button" style={ui.button} onPress={() => router.push('/careers' as never)}><Text style={ui.buttonText}>{t('استكشاف المسارات', 'Explore career paths')}</Text></Pressable>
      </View>}
    </ScrollView>
    <View style={styles.stickyFooter}><Pressable accessibilityRole="button" disabled={starting} style={[styles.primaryButton, starting && styles.planButtonDisabled]} onPress={() => void startPlan()}><Text style={styles.primaryButtonText}>{starting ? t('جارٍ الحفظ…', 'Saving…') : order.totalWeeks && schedule?.weekdays.length ? t(`بدء الخطة · ${weeksText(order.totalWeeks, false)}`, `Start my plan · ${weeksText(order.totalWeeks, true)}`) : t('بدء الخطة', 'Start my plan')}</Text></Pressable></View>
  </SafeAreaView>;
}

const styles = createAdaptiveStyles(() => ({
  titleBlock: { gap: 4, marginTop: 2 },
  subtitle: { color: colors.muted, fontSize: 13, lineHeight: 20, textAlign: 'right' },
  groupTitle: { color: colors.ink, fontSize: 14, lineHeight: 20, fontWeight: '700', textAlign: 'right' },
  cardTitle: { color: colors.ink, fontSize: 15, lineHeight: 22, fontWeight: '700', textAlign: 'right' },
  paceGrid: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8 },
  paceCard: { width: '48%', flexGrow: 1, borderRadius: 15, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, padding: 12, gap: 3 },
  paceCardOn: { borderWidth: 2, borderColor: colors.primary, backgroundColor: colors.mint },
  paceHead: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  paceName: { color: colors.ink, fontSize: 15, lineHeight: 22, fontWeight: '700', textAlign: 'right' },
  paceHours: { color: colors.muted, fontSize: 11, fontWeight: '600' },
  paceHoursOn: { color: colors.primary },
  paceWeeks: { color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: 'right' },
  paceWeeksOn: { color: colors.primary, fontWeight: '700' },
  paceTag: { color: colors.muted, fontSize: 11, lineHeight: 16, textAlign: 'right' },
  daysHead: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' },
  presetRow: { flexDirection: 'row-reverse', gap: 6 },
  preset: { minHeight: 32, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, paddingHorizontal: 10, justifyContent: 'center' },
  presetText: { color: colors.ink, fontSize: 11 },
  dayRow: { flexDirection: 'row-reverse', gap: 5 },
  dayButton: { flex: 1, minHeight: 52, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', gap: 2 },
  dayButtonOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  dayText: { color: colors.muted, fontSize: 11, fontWeight: '600' },
  dayTextOn: { color: colors.onPrimary, fontWeight: '700' },
  dayMinutes: { color: colors.onPrimary, opacity: 0.85, fontSize: 9 },
  summary: { backgroundColor: colors.contrastPanel, borderRadius: 20, padding: 16, gap: 10 },
  summaryEyebrow: { color: colors.contrastAccent, fontSize: 12, fontWeight: '700', textAlign: 'right' },
  summaryTitle: { color: colors.contrastOnPanel, fontSize: 17, lineHeight: 26, fontWeight: '700', textAlign: 'right' },
  statRow: { flexDirection: 'row-reverse', gap: 8 },
  stat: { flex: 1, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 12, paddingVertical: 10, alignItems: 'center', gap: 2 },
  statValue: { color: colors.contrastAccent, fontSize: 18, lineHeight: 26, fontWeight: '800' },
  statDate: { fontSize: 15 },
  statLabel: { color: colors.contrastOnPanel, opacity: 0.75, fontSize: 11 },
  summaryNote: { color: colors.contrastOnPanel, opacity: 0.65, fontSize: 11, lineHeight: 16, textAlign: 'right' },
  content: { width: '100%', maxWidth: 440, alignSelf: 'center', paddingHorizontal: 18, paddingTop: 10, paddingBottom: 16, gap: 13 },
  topBar: { minHeight: 46, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between' },
  backButton: { minHeight: 44, flexDirection: 'row-reverse', alignItems: 'center', gap: 10 },
  topBarTitle: { color: colors.ink, fontSize: 17, fontWeight: '700' },
  more: { minWidth: 32, color: colors.muted, fontSize: 24, lineHeight: 28, textAlign: 'left' },
  pageTitle: { color: colors.navy, fontSize: 27, lineHeight: 34, fontWeight: '800', textAlign: 'right', marginTop: 3 },
  explorerHint: { backgroundColor: colors.mint, borderRadius: 14, padding: 12 },
  planHintText: { color: colors.ink, fontSize: 12, lineHeight: 19, textAlign: 'right' },
  skillDetails: { gap: 10 },
  skillDescription: { color: colors.ink, fontSize: 14, lineHeight: 22, textAlign: 'right' },
  detailHeading: { color: colors.ink, fontSize: 14, lineHeight: 20, fontWeight: '700', textAlign: 'right' },
  resourceInfo: { backgroundColor: colors.soft, borderRadius: 13, padding: 12, gap: 5 },
  resourceMeta: { color: colors.muted, fontSize: 11, lineHeight: 18, textAlign: 'right' },
  courseButton: { minHeight: 44, borderWidth: 1, borderColor: colors.border, borderRadius: 12, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 12 },
  courseButtonText: { color: colors.primary, fontSize: 13, fontWeight: '700', textAlign: 'center' },
  planButton: { minHeight: 48, borderRadius: 13, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center', padding: 12 },
  planButtonAdded: { backgroundColor: colors.mint },
  planButtonText: { color: colors.onPrimary, fontSize: 14, lineHeight: 20, fontWeight: '700', textAlign: 'center' },
  planButtonAddedText: { color: colors.primary },
  planButtonDisabled: { opacity: 0.55 },
  pacePanel: { backgroundColor: colors.soft, borderRadius: 14, padding: 12, gap: 9 },
  pacePanelTitle: { color: colors.ink, fontSize: 14, lineHeight: 20, fontWeight: '700', textAlign: 'right' },
  pacePanelHint: { color: colors.muted, fontSize: 11, lineHeight: 17, textAlign: 'right' },
  paceLabel: { color: colors.ink, fontSize: 12, lineHeight: 18, fontWeight: '700', textAlign: 'right' },
  choiceRow: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 7 },
  choice: { minHeight: 38, flexGrow: 1, flexBasis: '20%', paddingHorizontal: 8, borderWidth: 1, borderColor: colors.border, borderRadius: 11, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  choiceSelected: { backgroundColor: colors.mint, borderColor: colors.primary },
  choiceText: { color: colors.ink, fontSize: 12, textAlign: 'center' },
  choiceTextSelected: { color: colors.primary, fontWeight: '700' },
  dayChoice: { width: 37, height: 37, borderWidth: 1, borderColor: colors.border, borderRadius: 20, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  dayChoiceText: { color: colors.ink, fontSize: 10, textAlign: 'center' },
  paceEstimate: { backgroundColor: colors.mint, borderRadius: 11, padding: 10, gap: 5 },
  paceEstimateText: { color: colors.ink, fontSize: 11, lineHeight: 17, textAlign: 'right' },
  previewRow: { minHeight: 32, flexDirection: 'row-reverse', alignItems: 'center', gap: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
  previewDay: { width: 62, color: colors.muted, fontSize: 12, textAlign: 'right' },
  previewMinutes: { color: colors.muted, fontSize: 11, textAlign: 'left' },
  reminderRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 12 },
  previewSkill: { flex: 1, color: colors.ink, fontSize: 13, textAlign: 'right' },
  stickyFooter: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12, backgroundColor: colors.surface, borderTopWidth: 1, borderColor: colors.border },
  primaryButton: { minHeight: 52, borderRadius: 14, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center', padding: 14 },
  primaryButtonText: { color: colors.onPrimary, fontSize: 16, lineHeight: 23, fontWeight: '700', textAlign: 'center' },
  paceSavedText: { color: colors.primary, fontSize: 11, lineHeight: 17, fontWeight: '700', textAlign: 'right' },
  note: { flex: 1, color: colors.muted, fontSize: 12, lineHeight: 20, textAlign: 'right' },
  errorBox: { borderRadius: 14, borderWidth: 1, borderColor: colors.errorBorder, backgroundColor: colors.errorSurface, padding: 13, gap: 4 },
  errorText: { color: colors.error, fontSize: 13, lineHeight: 20, textAlign: 'right' },
  rowLtr: { flexDirection: 'row' },
  ltr: { textAlign: 'left', writingDirection: 'ltr' },
}));

