import { colors, createAdaptiveStyles } from '../constants/design';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSkillProfile } from '../hooks/use-skill-profile';
import { usePersonalProfile } from '../hooks/use-personal-profile';
import { useProfessionalCertifications } from '../hooks/use-professional-certifications';
import { useLearningPlan } from '../hooks/use-learning-plan';
import { marketRowLabel, marketSkillReport } from '../utils/market-skills';
import { useMarketSkills } from '../hooks/use-market-skills';
import { getCareerMatches } from '../utils/path-matching';
import { pathCareerTitle } from '../utils/path-labels';
import { professionalCertificationCopy } from '../constants/professional-certifications';
import { certificationTierLabel, certificationTierOrder, pathCertificationsFor } from '../constants/path-certifications';
import { useState } from 'react';
import { jobPathById, jobPaths } from '../constants/job-paths';
import { familyIdForPath } from '../constants/career-profile-options';
import { certificationPlanId } from '../utils/learning-plan';
import { DisclosureCard } from '../components/disclosure-card';
import { MasarakIcon } from '../components/masarak-icon';
import { useAppPreferences } from '../contexts/app-preferences-context';
import { CareerPathSteps } from '../components/career-path-steps';
import { saveCareerGoal } from '../utils/personal-profile';
import { ScoreExplanationSheet } from '../components/score-explanation-sheet';

const roleStories: Record<string, { ar: string; en: string; tasksAr: string[]; tasksEn: string[] }> = {
    C01: { ar: 'تحويل احتياجات الناس إلى تطبيقات موثوقة وسهلة الاستخدام.', en: 'Turn user needs into reliable, useful software.', tasksAr: ['تحليل الاحتياج وتصميم الحل البرمجي', 'بناء التطبيقات واختبارها وتحسينها', 'التعاون مع الفريق وتوثيق العمل'], tasksEn: ['Translate needs into software designs', 'Build, test and improve applications', 'Work with a team and document decisions'] },
    C02: { ar: 'تحويل البيانات الخام إلى معلومات تساعد على اتخاذ القرار.', en: 'Turn raw data into insights that support decisions.', tasksAr: ['تنظيف البيانات واستكشافها', 'إنشاء التقارير ولوحات المؤشرات', 'شرح النتائج لأصحاب القرار'], tasksEn: ['Clean and explore datasets', 'Build reports and dashboards', 'Explain findings to decision makers'] },
    C03: { ar: 'استخدام التحليل والإحصاء لبناء نماذج تجيب عن أسئلة معقدة.', en: 'Use analytics and statistics to answer complex questions.', tasksAr: ['تهيئة البيانات وتحليلها', 'تطوير النماذج ومقارنة نتائجها', 'عرض النتائج وحدودها بوضوح'], tasksEn: ['Prepare and analyze data', 'Develop models and compare results', 'Communicate findings and limitations'] },
    C04: { ar: 'تطوير حلول ذكية مسؤولة انطلاقًا من البيانات والمشكلة.', en: 'Build responsible AI solutions around real problems and data.', tasksAr: ['إعداد البيانات واختيار المنهج المناسب', 'تدريب النماذج وتقييمها', 'توثيق الأداء والقيود ومراقبتها'], tasksEn: ['Prepare data and select an approach', 'Train and evaluate models', 'Document, monitor and explain limitations'] },
    C05: { ar: 'حماية الأنظمة واكتشاف المخاطر والاستجابة لها.', en: 'Help protect systems by finding risks and responding to incidents.', tasksAr: ['مراجعة الأنظمة والسجلات الأمنية', 'تحليل التنبيهات وتحديد الأولوية', 'توثيق المخاطر والإجراءات المقترحة'], tasksEn: ['Review systems and security logs', 'Analyze alerts and prioritize incidents', 'Document risks and recommended actions'] },
    C06: { ar: 'تصميم الشبكات ومراقبتها والحفاظ على اتصالها وأمنها.', en: 'Design, monitor and secure reliable networks.', tasksAr: ['إعداد مكونات الشبكة واختبارها', 'تشخيص مشكلات الاتصال والأداء', 'تطبيق ضوابط الشبكة وتوثيقها'], tasksEn: ['Configure and test network components', 'Troubleshoot connectivity and performance', 'Apply and document network controls'] },
    C07: { ar: 'تنظيم البيانات في قواعد موثوقة وسهلة الإدارة والاسترجاع.', en: 'Organize data in dependable, maintainable databases.', tasksAr: ['تصميم هياكل البيانات والاستعلامات', 'حماية البيانات ومتابعة أدائها', 'التحقق من النسخ الاحتياطي والاستعادة'], tasksEn: ['Design data structures and queries', 'Protect data and monitor performance', 'Verify backups and recovery procedures'] },
    C08: { ar: 'تشغيل الأنظمة والخدمات التقنية والحفاظ على استقرارها.', en: 'Operate technology services and keep them dependable.', tasksAr: ['إعداد الأنظمة والصلاحيات', 'متابعة الأعطال والاستجابة لها', 'تحسين التوثيق والنسخ الاحتياطي'], tasksEn: ['Configure systems and access', 'Monitor and respond to incidents', 'Improve documentation and backups'] },
    C09: { ar: 'ربط احتياج العمل بالحلول والأنظمة المناسبة.', en: 'Connect business needs to practical systems and solutions.', tasksAr: ['جمع المتطلبات من أصحاب المصلحة', 'تحليل العمليات وتحديد فرص التحسين', 'توثيق الحل ومتابعة تنفيذه'], tasksEn: ['Gather stakeholder requirements', 'Analyze processes and identify improvements', 'Document solutions and support delivery'] },
};

export default function CareerScreen() {
    const [showMatchExplanation, setShowMatchExplanation] = useState(false);
    const [showAllTitles, setShowAllTitles] = useState(false);
    const [goalBusy, setGoalBusy] = useState(false);
    const [goalError, setGoalError] = useState('');
    const router = useRouter();
    const { profile } = useSkillProfile();
    const marketSkills = useMarketSkills();
    const personalState = usePersonalProfile();
    const certificationState = useProfessionalCertifications();
    const learningPlan = useLearningPlan();
    const { language } = useAppPreferences();
    const en = language === 'en';
    const t = (ar: string, english: string) => en ? english : ar;
    const params = useLocalSearchParams<{ id?: string }>();
    const career = jobPathById(params.id);
    const careerMatch = getCareerMatches({ skillProfile: profile, personal: personalState.personal, marketSkills: marketSkills.confirmed }).find(item => item.career_id === career?.id);

    if (!career) {
        return (
            <SafeAreaView style={styles.screen}>
                <View style={styles.content}>
                    <Text style={[styles.title, en && styles.ltr]}>{t('لم يتم العثور على الوظيفة', 'Career path not found')}</Text>
                    <Pressable onPress={() => router.replace('/home')}>
                        <Text style={[styles.link, en && styles.ltr]}>{t('العودة للرئيسية', 'Back to home')}</Text>
                    </Pressable>
                </View>
            </SafeAreaView>
        );
    }

    // Adding or removing a certificate keeps the person on this page.
    const toggleCertificateInPlan = async (id: string) => {
      const planId = certificationPlanId(id);
      await learningPlan.change(planId, !learningPlan.plan.includes(planId));
    };
    // Certifications of this title, from where to start to what comes after experience.
    const pathCertifications = pathCertificationsFor(career.id);
    const roleCertifications = pathCertifications.items.map(item => item.certification);
    const story = roleStories[career.baseCareerId] ?? roleStories.C01;
    // Titles of the same path family in a fixed order, so the chosen one stays where it was tapped.
    const familyTitles = jobPaths.filter(path => familyIdForPath(path) === familyIdForPath(career));
    const shownTitles = showAllTitles ? familyTitles : [...new Set([...familyTitles.slice(0, 2), career])];
    const titleName = (path: typeof career) => en ? path.title : pathCareerTitle(path.id) ?? path.title;
    // Switching the title updates this page in place: the required skills and the match follow it.
    const switchTitle = (id: string) => { if (id !== career.id) router.setParams({ id }); };
    // Concrete job-ad skills of this title (languages, tools), checked against the CV and confirmed skills.
    const gap = marketSkillReport(career.id, profile, marketSkills.confirmed);
    const openSkillGap = () => router.push({ pathname: '/readiness', params: { id: career.id } });
    const confirmCareerGoal = async () => {
        if (goalBusy) return;
        setGoalBusy(true); setGoalError('');
        try {
            const saved = await saveCareerGoal(career.id);
            personalState.setPersonal(saved);
            openSkillGap();
        } catch {
            setGoalError(t('تعذر حفظ المسار. حاول مرة ثانية.', 'Could not save this path. Try again.'));
        } finally { setGoalBusy(false); }
    };

    return (
        <SafeAreaView style={styles.screen}>
            <ScrollView contentContainerStyle={styles.content}>
                <View style={[styles.topBar, en && styles.rowLtr]}>
                    <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                        if (router.canGoBack()) router.back();
                        else router.replace('/home');
                    }}
                    style={[styles.backButton, en && styles.rowLtr]}
                    ><MasarakIcon name="arrow" size={20} color={colors.ink} /><Text style={[styles.topBarTitle, en && styles.ltr]}>{t('استكشف هذا المسار', 'Explore this path')}</Text></Pressable>
                    <Text style={styles.topBarMore}>···</Text>
                </View>
                <CareerPathSteps active={2} careerId={career.id} />
                <Text style={[styles.eyebrow, en && styles.ltr]}>{t('المسار المقترح لك', 'YOUR RECOMMENDED DIRECTION')}</Text>
                <Text style={styles.title}>
                    {en ? career.title : pathCareerTitle(career.id) ?? career.title}
                </Text>
                <Text style={[styles.heroDescription, en && styles.ltr]}>{en ? story.en : story.ar}</Text>
                <View style={styles.tasksCard}>
                    <Text style={[styles.sectionHeading, en && styles.ltr]}>{t('وش يكون في يومك؟', 'What you’ll do day to day')}</Text>
                    {(en ? story.tasksEn : story.tasksAr).map(task => <View key={task} style={[styles.taskRow, en && styles.rowLtr]}><MasarakIcon name="check" size={18} color={colors.primary} /><Text style={[styles.taskText, en && styles.ltr]}>{task}</Text></View>)}
                    <View style={styles.titlesDivider} />
                    <View style={[styles.titleChips, en && styles.skillChipsLtr]}>
                        <Text style={[styles.note, en && styles.ltr]}>{t('المسمّى الوظيفي:', 'Job title:')}</Text>
                        {shownTitles.map(path => <Pressable key={path.id} accessibilityRole="button" accessibilityState={{ selected: path.id === career.id }} onPress={() => switchTitle(path.id)} style={[styles.titleChip, path.id === career.id && styles.titleChipCurrent]}><Text style={[styles.titleChipText, path.id === career.id && styles.titleChipTextCurrent, en && styles.ltr]}>{path.id === career.id ? `✓ ${titleName(path)}` : titleName(path)}</Text></Pressable>)}
                        {familyTitles.length > shownTitles.length || showAllTitles ? <Pressable accessibilityRole="button" accessibilityState={{ expanded: showAllTitles }} onPress={() => setShowAllTitles(value => !value)} style={styles.titleChip}><Text style={styles.titleChipText}>{showAllTitles ? t('إخفاء', 'Hide') : `+${familyTitles.length - shownTitles.length} ${t('أخرى', 'more')}`}</Text></Pressable> : null}
                    </View>
                    {familyTitles.length > 1 ? <Text style={[styles.note, en && styles.ltr]}>{t(`المهارات والتطابق تحت محسوبة لمسمّى «${titleName(career)}». اختيار مسمّى ثاني يحدّثها.`, `Skills and match below are for "${titleName(career)}". Pick another title to update them.`)}</Text> : null}
                </View>
                <View style={styles.scorePanel}>
                  <View style={[styles.skillPanelHeader, en && styles.rowLtr]}>
                    <Text style={[styles.confirmTitle, { color: colors.contrastOnPanel }, en && styles.ltr]}>{t('مهاراتك مقابل المطلوب', 'Your skills vs requirements')}</Text>
                    <Text style={[styles.skillPanelCount, en && styles.ltr]}>{gap.matchedCore.length} {t('من', 'of')} {gap.matchedCore.length + gap.missingCore.length}</Text>
                  </View>
                  <View style={[styles.segmentTrack, en && styles.rowLtr]}>{gap.matchedCore.concat(gap.missingCore).map((skill, index) => <View key={skill.skill_id} style={[styles.segment, index < gap.matchedCore.length ? styles.segmentMatched : styles.segmentMissing]} />)}</View>
                  <View style={[styles.skillChips, en && styles.skillChipsLtr]}>
                    {gap.matchedCore.map(skill => <View key={skill.skill_id} style={styles.skillChipMatched}><Text style={[styles.skillChipMatchedText, en && styles.ltr]}>✓ {marketRowLabel(skill, en)}</Text></View>)}
                    {gap.missingCore.map(skill => <View key={skill.skill_id} style={styles.skillChipMissing}><Text style={[styles.skillChipMissingText, en && styles.ltr]}>{marketRowLabel(skill, en)}</Text></View>)}
                  </View>
                  <Pressable accessibilityRole="button" accessibilityState={{ expanded: showMatchExplanation }} onPress={() => setShowMatchExplanation(true)}><Text style={[styles.modalLink, { color: colors.contrastAccent }, en && styles.ltr]}>{t('ⓘ كيف حسبنا التطابق؟', 'ⓘ How we calculated this')}</Text></Pressable>
                </View>

                <DisclosureCard title={t('الشهادات المهنية', 'Professional certifications')} subtitle={t('المطلوبة في إعلانات هذا المسمى', 'Asked for in ads for this title')} summary={roleCertifications.length ? `${roleCertifications.length} ${t('خيارات · تكفي شهادة واحدة', 'options · one is enough')}` : t('لا توجد شهادة ذات أولوية', 'No priority certification')} status={roleCertifications.length ? t('اختياري', 'Optional') : t('لا إجراء', 'None')}>
                    {pathCertifications.note ? <Text style={[styles.certPathNote, en && styles.ltr]}>{en ? pathCertifications.note.en : pathCertifications.note.ar}</Text> : null}
                    {roleCertifications.length ? <Text style={[styles.note, en && styles.ltr]}>{t('مرتبة من الأسهل للبداية إلى ما يأتي بعد الخبرة، وتكفي شهادة واحدة مناسبة. الأسعار والشروط تتغير، فراجع الصفحة الرسمية قبل التسجيل.', 'Ordered from where to start to what comes after experience; one relevant certification is enough. Prices and requirements change, so check the official page before registering.')}</Text> : null}
                    {certificationState.error ? <Pressable onPress={() => void certificationState.reload()}><Text style={[styles.link, en && styles.ltr]}>{certificationState.error} {t('اضغط لإعادة التحميل.', 'Tap to reload.')}</Text></Pressable> : null}
                    {certificationTierOrder.map(tier => {
                      const tierItems = pathCertifications.items.filter(item => item.tier === tier);
                      return tierItems.length ? <View key={tier} style={styles.certTierGroup}>
                        <Text style={[styles.certTier, en && styles.ltr]}>{certificationTierLabel(tier, en)}</Text>
                        {tierItems.map(({ certification: certificate }) => {
                        const achieved = certificationState.achieved.includes(certificate.id);
                        const display = professionalCertificationCopy(certificate, en);
                        return <View key={certificate.id} style={styles.certificate}>
                            <Text style={[styles.skillName, en && styles.ltr]}>{display.title}</Text>
                            <Text style={[styles.note, en && styles.ltr]}>{display.provider} · {display.level}</Text>
                            <Text style={[styles.note, en && styles.ltr]}>{display.cost}</Text>
                            <Text style={[styles.note, en && styles.ltr]}>{display.note}</Text>
                            <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(certificate.url)}><Text style={[styles.link, en && styles.ltr]}>{t('صفحة الشهادة الرسمية', 'Official certification page')}</Text></Pressable>
                            <Pressable accessibilityRole="button" disabled={!learningPlan.ready || learningPlan.busy} style={styles.certButton} onPress={() => void toggleCertificateInPlan(certificate.id)}><Text style={styles.certButtonText}>{learningPlan.plan.includes(certificationPlanId(certificate.id)) ? `✓ ${t('في خطة تعلمي — إزالة', 'In my plan — remove')}` : `＋ ${t('أضف الشهادة إلى خطة تعلمي', 'Add certification to my plan')}`}</Text></Pressable>
                            <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: achieved, disabled: !certificationState.ready || certificationState.busy }} disabled={!certificationState.ready || certificationState.busy} style={[styles.certButton, achieved && styles.certButtonDone]} onPress={() => void certificationState.change(certificate.id, !achieved)}><Text style={styles.certButtonText}>{achieved ? `✓ ${t('حصلت على هذه الشهادة', 'Certification earned')}` : `□ ${t('حصلت على هذه الشهادة', 'Mark certification earned')}`}</Text></Pressable>
                        </View>;
                        })}
                      </View> : null;
                    })}
                </DisclosureCard>
            </ScrollView>
            <View style={styles.stickyFooter}>
              {goalError ? <Text accessibilityRole="alert" style={[styles.goalError, en && styles.ltr]}>{goalError}</Text> : null}
              <Pressable accessibilityRole="button" disabled={goalBusy} style={[styles.primaryButton, goalBusy && styles.disabledButton]} onPress={() => personalState.personal?.careerGoal === career.id ? openSkillGap() : void confirmCareerGoal()}>
                <Text style={styles.primaryButtonText}>{goalBusy ? t('جارٍ الحفظ…', 'Saving…') : t('اختيار هذا المسار', 'Choose this path')}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={() => router.push('/careers')}><Text style={[styles.confirmSecondaryText, en && styles.ltr]}>{t('مقارنة بمسار آخر', 'Compare another path')}</Text></Pressable>
            </View>
            <ScoreExplanationSheet visible={showMatchExplanation} onClose={() => setShowMatchExplanation(false)} match={careerMatch} />
        </SafeAreaView>
    );
}

const styles = createAdaptiveStyles(() => ({
    screen: { flex: 1, backgroundColor: colors.background },
    content: {
        width: '100%',
        maxWidth: 440,
        alignSelf: 'center',
        paddingHorizontal: 18,
        paddingTop: 10,
        gap: 13,
        paddingBottom: 44,
    },
    topBar: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
    backButton: { minHeight: 44, flexDirection: 'row-reverse', alignItems: 'center', gap: 11 },
    topBarTitle: { color: colors.ink, fontSize: 17, fontWeight: '700' },
    topBarMore: { color: colors.muted, fontSize: 25, lineHeight: 28, letterSpacing: 2 },
    eyebrow: { color: colors.primary, fontSize: 12, fontWeight: '800', textAlign: 'right', marginTop: 2 },
    title: {
        color: colors.navy,
        fontSize: 29,
        lineHeight: 36,
        fontWeight: '700',
        textAlign: 'right',
    },
    heroDescription: { color: colors.muted, fontSize: 15, lineHeight: 23, textAlign: 'right', marginTop: -4 },
    tasksSection: { gap: 10, paddingTop: 2, paddingBottom: 2 },
    titlesDivider: { height: 1, backgroundColor: colors.border, marginVertical: 2 },
    titleChips: { flexDirection: 'row-reverse', flexWrap: 'wrap', alignItems: 'center', gap: 7 },
    titleChip: { minHeight: 32, justifyContent: 'center', borderWidth: 1, borderColor: colors.border, backgroundColor: colors.soft, borderRadius: 16, paddingHorizontal: 11, paddingVertical: 5 },
    titleChipCurrent: { borderColor: colors.primary, backgroundColor: colors.mint },
    titleChipText: { color: colors.ink, fontSize: 12, textAlign: 'right' },
    titleChipTextCurrent: { color: colors.primary, fontWeight: '700' },
    tasksCard: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 18, padding: 16, gap: 11 },
    sectionHeading: { color: colors.navy, fontSize: 18, lineHeight: 25, fontWeight: '700', textAlign: 'right' },
    taskRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10, minHeight: 27 },
    taskText: { flex: 1, color: colors.ink, fontSize: 15, lineHeight: 23, textAlign: 'right' },
    heading: {
        color: colors.ink,
        fontSize: 18,
        fontWeight: '700',
        textAlign: 'right',
    },
    section: { gap: 14 },
    card: {
        backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
        padding: 16,
        borderRadius: 17,
        gap: 10,
    },
    skillName: {
        color: colors.ink,
        fontSize: 16,
        fontWeight: '600',
    },
    english: {
        color: colors.muted,
        fontSize: 14,
        lineHeight: 22,
    },
    link: {
        color: colors.primary,
        fontSize: 15,
        textAlign: 'right',
        paddingVertical: 8,
    },
    note: {
        color: colors.muted,
        fontSize: 13,
        lineHeight: 21,
        textAlign: 'right',
    },
    breakdown: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
    factorCopy: { flex: 1, gap: 3 },
    factorLabel: { color: colors.ink, fontSize: 13, lineHeight: 20, fontWeight: '600', textAlign: 'right' },
    formulaBox: { backgroundColor: colors.mint, borderRadius: 13, padding: 12, gap: 7 },
    formulaText: { color: colors.ink, fontSize: 12, lineHeight: 19, textAlign: 'right' },
    totalFormula: { color: colors.primary, fontSize: 14, lineHeight: 22, fontWeight: '800', textAlign: 'right' },
    scorePanel: { backgroundColor: colors.contrastPanel, borderRadius: 18, padding: 16, gap: 12 },
    skillPanelHeader: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
    skillPanelCount: { color: colors.contrastAccent, fontSize: 14, fontWeight: '800', textAlign: 'right' },
    segmentTrack: { flexDirection: 'row-reverse', gap: 5 },
    segment: { flex: 1, height: 6, borderRadius: 5 },
    segmentMatched: { backgroundColor: colors.contrastAccent },
    segmentMissing: { backgroundColor: 'rgba(255,255,255,0.22)' },
    skillChips: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 7 },
    skillChipsLtr: { flexDirection: 'row' },
    skillChipMatched: { backgroundColor: colors.contrastAccent, borderRadius: 16, paddingHorizontal: 11, paddingVertical: 7 },
    skillChipMatchedText: { color: colors.contrastPanel, fontSize: 12, lineHeight: 17, fontWeight: '700', textAlign: 'right' },
    skillChipMissing: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)', borderRadius: 16, paddingHorizontal: 11, paddingVertical: 7 },
    skillChipMissingText: { color: colors.contrastOnPanel, fontSize: 12, lineHeight: 17, textAlign: 'right' },
    modalLink: { color: colors.primary, fontSize: 13, lineHeight: 20, fontWeight: '700', textAlign: 'right' },
    stickyFooter: { paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12, backgroundColor: colors.surface, borderTopWidth: 1, borderColor: colors.border, gap: 4 },
    modalBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(8,18,24,0.56)' },
    modalDismiss: { flex: 1 },
    bottomSheet: { backgroundColor: colors.surface, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 18, paddingBottom: 28, gap: 13 },
    sheetHandle: { width: 44, height: 4, borderRadius: 3, backgroundColor: colors.border, alignSelf: 'center', marginBottom: 2 },
    factorRow: { flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: colors.border },
    missingProfile: { backgroundColor: colors.warningSurface, borderColor: colors.warningBorder, borderWidth: 1, borderRadius: 14, padding: 12, gap: 7 },
    missingText: { color: colors.ink, fontSize: 13, lineHeight: 20, textAlign: 'right' },
    scoreMetrics: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-around', gap: 10 },
    scoreMetric: { flex: 1, alignItems: 'center', gap: 4 },
    scoreDivider: { width: 1, alignSelf: 'stretch', backgroundColor: colors.contrastOnPanel, opacity: 0.22 },
    scoreNumber: { color: colors.contrastOnPanel, fontSize: 31, lineHeight: 38, fontWeight: '800', textAlign: 'center' },
    scoreLabel: { color: colors.contrastOnPanel, opacity: 0.78, fontSize: 10, lineHeight: 15, fontWeight: '600', textAlign: 'center' },
    fitSection: { gap: 8, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 17, paddingHorizontal: 16, paddingVertical: 12 },
    fitHeader: { minHeight: 44, flexDirection: 'row-reverse', alignItems: 'center', gap: 9 },
    infoButton: { padding: 2, opacity: 0.68 },
    infoPressed: { opacity: 0.42 },
    fitDetails: { gap: 9, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 11 },
    fitTitle: { color: colors.ink, fontSize: 15, lineHeight: 22, fontWeight: '700', textAlign: 'right' },
    tagsRow: { flexDirection: 'row-reverse', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
    confirmCard: { gap: 10, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.primary, borderRadius: 17, padding: 14 },
    confirmTitle: { color: colors.ink, fontSize: 16, lineHeight: 23, fontWeight: '700', textAlign: 'right' },
    confirmSecondary: { minHeight: 42, justifyContent: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 12 },
    confirmSecondaryText: { color: colors.primary, fontSize: 13, lineHeight: 19, fontWeight: '600', textAlign: 'center' },
    goalError: { color: colors.error, fontSize: 13, lineHeight: 20, textAlign: 'right' },
    tag: { backgroundColor: colors.mint, borderRadius: 999, paddingHorizontal: 11, paddingVertical: 7 },
    tagText: { color: colors.primary, fontSize: 12, lineHeight: 18, fontWeight: '600' },
    points: { color: colors.primary, fontSize: 15, fontWeight: '700' },
    track: { height: 5, borderRadius: 3, backgroundColor: colors.track, overflow: 'hidden', marginTop: 5 },
    trackFill: { height: '100%', backgroundColor: colors.primary, borderRadius: 3 },
    certificate: { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 16, gap: 7 },
    certTierGroup: { gap: 8 },
    certTier: { color: colors.primary, fontSize: 13, fontWeight: '800', textAlign: 'right', marginTop: 4 },
    certPathNote: { color: colors.ink, fontSize: 13, lineHeight: 21, textAlign: 'right', backgroundColor: colors.mint, borderRadius: 12, padding: 12 },
    gapSummary: { flexDirection: 'row-reverse', alignItems: 'stretch', justifyContent: 'space-between', gap: 12, backgroundColor: colors.mint, borderRadius: 15, padding: 14 },
    gapSummaryItem: { flex: 1, gap: 4 },
    gapSummaryNumber: { color: colors.primary, fontSize: 20, lineHeight: 26, fontWeight: '800', textAlign: 'right' },
    gapChipList: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8 },
    gapChip: { backgroundColor: colors.mint, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9 },
    gapChipText: { color: colors.primary, fontSize: 14, lineHeight: 20, fontWeight: '600', textAlign: 'right' },
    gapSkillCard: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 13, padding: 10, gap: 12, minHeight: 54 },
    gapSkillHeading: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10 },
    rowLtr: { flexDirection: 'row' },
    gapCheck: { color: colors.primary, fontSize: 18, fontWeight: '800' },
    gapPlus: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.mint, color: colors.primary, textAlign: 'center', textAlignVertical: 'center', fontSize: 18, fontWeight: '700', overflow: 'hidden' },
    gapSkillName: { color: colors.ink, fontSize: 15, fontWeight: '700', textAlign: 'right' },
    gapSkillMeta: { color: colors.muted, fontSize: 13, lineHeight: 20, textAlign: 'right' },
    gapPlanButton: { borderWidth: 1, borderColor: colors.primary, borderRadius: 12, padding: 10, minHeight: 42, justifyContent: 'center' },
    skillPill: { borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.soft, paddingHorizontal: 12, paddingVertical: 8, maxWidth: '58%' },
    skillPillText: { color: colors.primary, fontSize: 14, lineHeight: 20, fontWeight: '600' },
    primaryButton: { minHeight: 52, borderRadius: 14, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center', padding: 14 },
    primaryButtonText: { color: colors.onPrimary, fontSize: 16, lineHeight: 23, fontWeight: '700', textAlign: 'center' },
    actionRow: { minHeight: 44, borderBottomWidth: 1, borderBottomColor: colors.border, justifyContent: 'center', paddingVertical: 8 },
    actionRowText: { color: colors.primary, fontSize: 15, fontWeight: '600', textAlign: 'right' },
    disabledButton: { opacity: 0.55 },
    certButton: { borderWidth: 1, borderColor: colors.primary, borderRadius: 12, padding: 12, minHeight: 46, justifyContent: 'center' },
    certButtonDone: { backgroundColor: colors.mint },
    certButtonText: { color: colors.primary, fontSize: 15, fontWeight: '600', textAlign: 'center' },
    ltr: { textAlign: 'left', writingDirection: 'ltr' },
}));
