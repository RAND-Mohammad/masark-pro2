import { colors, createAdaptiveStyles } from '../constants/design';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSkillProfile } from '../hooks/use-skill-profile';
import { usePersonalProfile } from '../hooks/use-personal-profile';
import { useProfessionalCertifications } from '../hooks/use-professional-certifications';
import { useLearningPlan } from '../hooks/use-learning-plan';
import { getSkillGapReport } from '../utils/skill-gap';
import { getCareerMatches } from '../utils/career-matching';
import { careerTitles } from '../utils/career-matches';
import { certificationsByIds, professionalCertificationCopy } from '../constants/professional-certifications';
import { useState } from 'react';
import { jobPathById } from '../constants/job-paths';
import { jobPathRequirementProfile } from '../constants/job-path-requirements';
import { certificationPlanId } from '../utils/learning-plan';
import { DisclosureCard } from '../components/disclosure-card';
import { MasarakIcon } from '../components/masarak-icon';
import { useAppPreferences } from '../contexts/app-preferences-context';
import { CareerPathSteps } from '../components/career-path-steps';
import { CareerMarketInsights } from '../components/career-market-insights';

const roleStories: Record<string, { ar: string; en: string; tasksAr: string[]; tasksEn: string[] }> = {
    C01: { ar: 'حوّل احتياجات الناس إلى تطبيقات موثوقة وسهلة الاستخدام.', en: 'Turn user needs into reliable, useful software.', tasksAr: ['تحليل الاحتياج وتصميم الحل البرمجي', 'بناء التطبيقات واختبارها وتحسينها', 'التعاون مع الفريق وتوثيق العمل'], tasksEn: ['Translate needs into software designs', 'Build, test and improve applications', 'Work with a team and document decisions'] },
    C02: { ar: 'حوّل البيانات الخام إلى معلومات تساعد على اتخاذ القرار.', en: 'Turn raw data into insights that support decisions.', tasksAr: ['تنظيف البيانات واستكشافها', 'إنشاء التقارير ولوحات المؤشرات', 'شرح النتائج لأصحاب القرار'], tasksEn: ['Clean and explore datasets', 'Build reports and dashboards', 'Explain findings to decision makers'] },
    C03: { ar: 'استخدم التحليل والإحصاء لبناء نماذج تجيب عن أسئلة معقدة.', en: 'Use analytics and statistics to answer complex questions.', tasksAr: ['تهيئة البيانات وتحليلها', 'تطوير النماذج ومقارنة نتائجها', 'عرض النتائج وحدودها بوضوح'], tasksEn: ['Prepare and analyze data', 'Develop models and compare results', 'Communicate findings and limitations'] },
    C04: { ar: 'طوّر حلولًا ذكية مسؤولة انطلاقًا من البيانات والمشكلة.', en: 'Build responsible AI solutions around real problems and data.', tasksAr: ['إعداد البيانات واختيار المنهج المناسب', 'تدريب النماذج وتقييمها', 'توثيق الأداء والقيود ومراقبتها'], tasksEn: ['Prepare data and select an approach', 'Train and evaluate models', 'Document, monitor and explain limitations'] },
    C05: { ar: 'ساعد على حماية الأنظمة واكتشاف المخاطر والاستجابة لها.', en: 'Help protect systems by finding risks and responding to incidents.', tasksAr: ['مراجعة الأنظمة والسجلات الأمنية', 'تحليل التنبيهات وتحديد الأولوية', 'توثيق المخاطر والإجراءات المقترحة'], tasksEn: ['Review systems and security logs', 'Analyze alerts and prioritize incidents', 'Document risks and recommended actions'] },
    C06: { ar: 'صمّم الشبكات وراقبها وحافظ على اتصالها وأمنها.', en: 'Design, monitor and secure reliable networks.', tasksAr: ['إعداد مكونات الشبكة واختبارها', 'تشخيص مشكلات الاتصال والأداء', 'تطبيق ضوابط الشبكة وتوثيقها'], tasksEn: ['Configure and test network components', 'Troubleshoot connectivity and performance', 'Apply and document network controls'] },
    C07: { ar: 'نظّم البيانات في قواعد موثوقة وسهلة الإدارة والاسترجاع.', en: 'Organize data in dependable, maintainable databases.', tasksAr: ['تصميم هياكل البيانات والاستعلامات', 'حماية البيانات ومتابعة أدائها', 'التحقق من النسخ الاحتياطي والاستعادة'], tasksEn: ['Design data structures and queries', 'Protect data and monitor performance', 'Verify backups and recovery procedures'] },
    C08: { ar: 'شغّل الأنظمة والخدمات التقنية وحافظ على استقرارها.', en: 'Operate technology services and keep them dependable.', tasksAr: ['إعداد الأنظمة والصلاحيات', 'متابعة الأعطال والاستجابة لها', 'تحسين التوثيق والنسخ الاحتياطي'], tasksEn: ['Configure systems and access', 'Monitor and respond to incidents', 'Improve documentation and backups'] },
    C09: { ar: 'اربط احتياج العمل بالحلول والأنظمة المناسبة.', en: 'Connect business needs to practical systems and solutions.', tasksAr: ['جمع المتطلبات من أصحاب المصلحة', 'تحليل العمليات وتحديد فرص التحسين', 'توثيق الحل ومتابعة تنفيذه'], tasksEn: ['Gather stakeholder requirements', 'Analyze processes and identify improvements', 'Document solutions and support delivery'] },
};

export default function CareerScreen() {
    const [showMatchExplanation, setShowMatchExplanation] = useState(false);
    const router = useRouter();
    const { profile } = useSkillProfile();
    const personalState = usePersonalProfile();
    const certificationState = useProfessionalCertifications();
    const learningPlan = useLearningPlan();
    const { language } = useAppPreferences();
    const en = language === 'en';
    const t = (ar: string, english: string) => en ? english : ar;
    const params = useLocalSearchParams<{ id?: string }>();
    const career = jobPathById(params.id);
    const careerMatch = getCareerMatches({ skillProfile: profile, personal: personalState.personal }).find(item => item.career_id === career?.id);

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

    const roleProfile = jobPathRequirementProfile(career.id);
    const roleCertifications = certificationsByIds(roleProfile?.certificationIds ?? []);
    const story = roleStories[career.baseCareerId] ?? roleStories.C01;
    const gap = getSkillGapReport(career.id, profile?.skill_ids?.length ? profile.skill_ids : null);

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
                    {en ? career.title : careerTitles[career.id] ?? career.title}
                </Text>
                <Text style={[styles.heroDescription, en && styles.ltr]}>{en ? story.en : story.ar}</Text>
                <View style={styles.scorePanel}>
                    <View style={[styles.scoreMetrics, en && styles.rowLtr]}>
                      <View style={styles.scoreMetric}>
                        <Text style={[styles.scoreNumber, en && styles.ltr, { color: colors.contrastAccent }]}>{careerMatch?.score === null || careerMatch?.score === undefined ? '—' : `${careerMatch.score}%`}</Text>
                        <Text style={[styles.scoreLabel, en && styles.ltr]}>{t('ملاءمة المسار', 'CAREER MATCH')}</Text>
                      </View>
                      <View style={styles.scoreDivider} />
                      <View style={styles.scoreMetric}>
                        <Text style={[styles.scoreNumber, en && styles.ltr]}>{gap.score === null ? '—' : `${gap.score}%`}</Text>
                        <Text style={[styles.scoreLabel, en && styles.ltr]}>{t('تغطية الأساسيات', 'CORE SKILL READINESS')}</Text>
                      </View>
                    </View>
                </View>
                <View style={styles.tasksSection}>
                    <Text style={[styles.sectionHeading, en && styles.ltr]}>{t('ماذا ستفعل؟', 'What you’ll do')}</Text>
                    {(en ? story.tasksEn : story.tasksAr).map(task => <View key={task} style={[styles.taskRow, en && styles.rowLtr]}><MasarakIcon name="check" size={18} color={colors.primary} /><Text style={[styles.taskText, en && styles.ltr]}>{task}</Text></View>)}
                </View>
                <View style={styles.fitSection}>
                    <View style={[styles.fitHeader, en && styles.rowLtr]}>
                        <Text style={[styles.skillName, en && styles.ltr]}>{t('لماذا يناسبك هذا المسار؟', 'Why this fits')}</Text>
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={t('شرح ملاءمة المسار الموزونة', 'Weighted career match explanation')}
                            accessibilityHint={t('يعرض عوامل حساب نسبة الملاءمة', 'Shows the factors used to calculate career match')}
                            accessibilityState={{ expanded: showMatchExplanation }}
                            hitSlop={8}
                            onPress={() => setShowMatchExplanation(value => !value)}
                            style={({ pressed }) => [styles.infoButton, pressed && styles.infoPressed]}
                        ><MasarakIcon name="info" size={16} color={colors.muted} /></Pressable>
                    </View>
                    {showMatchExplanation ? <View style={styles.fitDetails}>
                        <Text style={[styles.fitTitle, en && styles.ltr]}>{t('ملاءمة المسار الموزونة', 'Weighted career match')}</Text>
                        <Text style={[styles.note, en && styles.ltr]}>{t('تجمع النسبة أربعة عوامل بأوزانها. وهي إرشادية ولا تمثل احتمال قبول أو ضمان توظيف. أما تغطية المهارات الأساسية أعلاه فهي مقياس مستقل.', 'This score combines four weighted factors. It is guidance, not a hiring probability or guarantee. The core-skill coverage shown above is a separate measure.')}</Text>
                        {careerMatch ? (['skills', 'interests', 'personality', 'education'] as const).map(key => {
                            const labels = en ? { skills: 'Skills', interests: 'Interests', personality: 'Traits', education: 'Education' } : { skills: 'المهارات', interests: 'الاهتمامات', personality: 'السمات', education: 'التعليم' };
                            return <View key={key} style={styles.breakdown}><View style={{ flex: 1 }}><Text style={[styles.note, en && styles.ltr]}>{labels[key]} · {careerMatch.breakdown[key]}% × {careerMatch.weights[key]}%</Text><View style={styles.track}><View style={[styles.trackFill, { width: `${careerMatch.breakdown[key]}%` }]} /></View></View><Text style={[styles.points, en && styles.ltr]}>{careerMatch.weightedPoints[key]} {t('نقطة', 'pts')}</Text></View>;
                        }) : <Text style={[styles.note, en && styles.ltr]}>{t('أضيفي مهاراتك واهتماماتك وبيانات تعليمك لعرض العوامل.', 'Add your skills, interests and education to see the match factors.')}</Text>}
                        {careerMatch?.matchedInterests.length ? <Text style={[styles.note, en && styles.ltr]}>{t('اهتمامات مرتبطة:', 'Related interests:')} {careerMatch.matchedInterests.join(en ? ', ' : '، ')}</Text> : null}
                        {careerMatch?.matchedTraits.length ? <Text style={[styles.note, en && styles.ltr]}>{t('سمات مرتبطة:', 'Related traits:')} {careerMatch.matchedTraits.join(en ? ', ' : '، ')}</Text> : null}
                    </View> : null}
                </View>
                <View style={[styles.tagsRow, en && styles.rowLtr]}>
                    <View style={styles.tag}><Text style={[styles.tagText, en && styles.ltr]}>{career.stage === 'entry' ? t('توجيه للمبتدئين', 'Entry-level direction') : t('توجيه للمستوى المتقدم', 'Experienced direction')}</Text></View>
                    <View style={styles.tag}><Text style={[styles.tagText, en && styles.ltr]}>{t('إرشاد مهني عام', 'Career guidance')}</Text></View>
                </View>

                <View style={styles.nextStepCard}>
                    <View style={styles.nextStepCopy}>
                        <Text style={[styles.nextStepTitle, en && styles.ltr]}>{t('الخطوة التالية: قارني مهاراتك', 'Next: compare your skills')}</Text>
                        <Text style={[styles.note, en && styles.ltr]}>{t('شاهدي المهارات المتوفرة وما يحتاج إلى تطوير لهذا المسار.', 'See which role skills you have and what to build next.')}</Text>
                    </View>
                    <Pressable accessibilityRole="button" style={styles.primaryButton} onPress={() => router.push({ pathname: '/readiness', params: { id: career.id } })}>
                        <Text style={styles.primaryButtonText}>{t('عرض فجوة المهارات', 'View skill gap')}  →</Text>
                    </Pressable>
                </View>

                <CareerMarketInsights careerId={career.baseCareerId} />

                <DisclosureCard title={t('الشهادات المهنية', 'Professional certifications')} subtitle={t('اقتراحات اختيارية لهذا المسار', 'Optional suggestions for this path')} summary={roleCertifications.length ? `${roleCertifications.length} ${t('خيارات · تكفي شهادة واحدة', 'options · one is enough')}` : t('لا توجد شهادة ذات أولوية', 'No priority certification')} status={roleCertifications.length ? t('اختياري', 'Optional') : t('لا إجراء', 'None')}>
                    <Text style={[styles.note, en && styles.ltr]}>{t('هذه خيارات اختيارية للمسار. اختاري شهادة واحدة مناسبة إن رغبتِ؛ راجعي متطلباتها الرسمية قبل إضافتها إلى خطتك.', 'These are optional path suggestions. Choose one relevant certification if you want, and check its official requirements before adding it to your plan.')}</Text>
                    {certificationState.error ? <Pressable onPress={() => void certificationState.reload()}><Text style={[styles.link, en && styles.ltr]}>{certificationState.error} {t('اضغط لإعادة التحميل.', 'Tap to reload.')}</Text></Pressable> : null}
                    {roleCertifications.map(certificate => {
                        const achieved = certificationState.achieved.includes(certificate.id);
                        const display = professionalCertificationCopy(certificate, en);
                        return <View key={certificate.id} style={styles.certificate}>
                            <Text style={[styles.skillName, en && styles.ltr]}>{display.title}</Text>
                            <Text style={[styles.note, en && styles.ltr]}>{display.provider} · {display.level}</Text>
                            <Text style={[styles.note, en && styles.ltr]}>{display.cost}</Text>
                            <Text style={[styles.note, en && styles.ltr]}>{display.note}</Text>
                            <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(certificate.url)}><Text style={[styles.link, en && styles.ltr]}>{t('صفحة الشهادة الرسمية', 'Official certification page')}</Text></Pressable>
                            <Pressable accessibilityRole="button" disabled={!learningPlan.ready || learningPlan.busy} style={styles.certButton} onPress={() => void learningPlan.change(certificationPlanId(certificate.id), !learningPlan.plan.includes(certificationPlanId(certificate.id)))}><Text style={styles.certButtonText}>{learningPlan.plan.includes(certificationPlanId(certificate.id)) ? `✓ ${t('في خطة تعلمي — إزالة', 'In my plan — remove')}` : `＋ ${t('أضف الشهادة إلى خطة تعلمي', 'Add certification to my plan')}`}</Text></Pressable>
                            <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: achieved, disabled: !certificationState.ready || certificationState.busy }} disabled={!certificationState.ready || certificationState.busy} style={[styles.certButton, achieved && styles.certButtonDone]} onPress={() => void certificationState.change(certificate.id, !achieved)}><Text style={styles.certButtonText}>{achieved ? `✓ ${t('حصلت على هذه الشهادة', 'Certification earned')}` : `□ ${t('حصلت على هذه الشهادة', 'Mark certification earned')}`}</Text></Pressable>
                        </View>;
                    })}
                </DisclosureCard>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = createAdaptiveStyles(() => ({
    screen: { flex: 1, backgroundColor: colors.background },
    content: {
        width: '100%',
        maxWidth: 520,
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
    scorePanel: { minHeight: 96, backgroundColor: colors.contrastPanel, borderRadius: 18, padding: 16, justifyContent: 'center' },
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
    nextStepCard: { backgroundColor: colors.mint, borderRadius: 17, padding: 14, gap: 12 },
    nextStepCopy: { gap: 3 },
    nextStepTitle: { color: colors.ink, fontSize: 16, lineHeight: 23, fontWeight: '700', textAlign: 'right' },
    tag: { backgroundColor: colors.mint, borderRadius: 999, paddingHorizontal: 11, paddingVertical: 7 },
    tagText: { color: colors.primary, fontSize: 12, lineHeight: 18, fontWeight: '600' },
    points: { color: colors.primary, fontSize: 15, fontWeight: '700' },
    track: { height: 5, borderRadius: 3, backgroundColor: colors.track, overflow: 'hidden', marginTop: 5 },
    trackFill: { height: '100%', backgroundColor: colors.primary, borderRadius: 3 },
    certificate: { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 16, gap: 7 },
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
