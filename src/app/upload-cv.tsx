import { colors, createAdaptiveStyles, ui } from '../constants/design';
import { useCallback, useEffect, useRef, useState } from 'react';
import * as DocumentPicker from 'expo-document-picker';
import { useFocusEffect, useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, Text, View, type TextProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CV_MIME_TYPES, formatCvSize } from '../utils/cv-file';
import { getValidatedCvFile } from '../utils/cv-upload-file';
import { analyzeCv } from '../utils/cv-api';
import { readSkillProfile, saveReviewedCv, type CvProfile, type SkillProfile } from '../utils/skill-profile';
import { clearCvSkillsAndPlan } from '../utils/clear-cv-data';
import { captureDataScope } from '../utils/scoped-storage';
import { loadSavedCv, storeCvFile, storeCvReview } from '../utils/saved-cv';
import { approvedCvAnalysis, createCvReview, cvReviewCounts, normalizeCvReview, CV_SECTIONS } from '../utils/cv-review';
import type { CvReview } from '../utils/saved-cv.types';
import type { CvAnalysis } from '../utils/skill-profile';
import type { CvSection, ReviewSection } from '../utils/cv-review';
import CvReviewSections from '../components/cv/CvReviewSections';
import { needsCvReanalysis } from '../utils/cv-parser-version.mjs';
import { createReanalysisReview, restoreCvReview } from '../utils/cv-reanalysis';
import { DisclosureCard } from '../components/disclosure-card';
import { useAppPreferences } from '../contexts/app-preferences-context';
import { MasarakIcon } from '../components/masarak-icon';
import { usePersonalProfile } from '../hooks/use-personal-profile';
import { useLearningProgress } from '../hooks/use-learning-progress';
import { useProfessionalCertifications } from '../hooks/use-professional-certifications';
import { useMarketSkills } from '../hooks/use-market-skills';
import { getCareerMatches } from '../utils/path-matching';
import { calculateCareerReadiness, CREDENTIAL_POINTS, PRACTICAL_POINTS } from '../utils/path-readiness';
import { pathCareerTitle } from '../utils/path-labels';
import { careerTitles } from '../utils/career-matches';
import { jobPathById } from '../constants/job-paths';

function compactAnalysisWarning(warning: string, en: boolean) {
  if (warning.includes('استُبعدت معلومات')) return en ? 'Some details had insufficient evidence and were excluded. Review the results.' : 'استُبعدت معلومات بلا دليل واضح في السيرة. راجع النتائج.';
  if (warning.includes('ربط بعض التواريخ')) return en ? 'Some dates were left blank because their relationship was unclear. Review them.' : 'تُركت بعض التواريخ فارغة لعدم وضوح ارتباطها. راجعها.';
  if (warning.includes('إشارات لمشاريع أو أنشطة')) return en ? 'Some project or activity references could not be verified. Review both sections, even if they look empty.' : 'تعذّر التحقق من بعض المشاريع أو الأنشطة. راجع القسمين حتى لو ظهرا فارغين.';
  if (warning.includes('احتُفظ بالبنود المصححة')) return en ? 'Your previous edits and exclusions were kept. Review possible duplicates before approving.' : 'احتفظنا بتعديلاتك واستبعاداتك السابقة. قد يظهر بند مكرر؛ راجعه قبل الاعتماد.';
  return warning;
}

const sectionNames: Record<CvSection, string> = {
  skills: 'المهارات',
  projects: 'المشاريع',
  courses: 'الدورات',
  certificates: 'الشهادات',
  education: 'التعليم',
  experiences: 'الخبرات',
};

function LocalizedCopy({ ar, english, en, style, ...props }: TextProps & { ar: string; english: string; en: boolean }) {
  return <Text {...props} style={[style, en && styles.ltr]}>{en ? english : ar}</Text>;
}

export default function UploadCvScreen() {
  const router = useRouter();
  const { language } = useAppPreferences(); const en = language === 'en';
  const t = useCallback((ar: string, english: string) => en ? english : ar, [en]);
  const names: Record<CvSection, string> = en ? { skills: 'Skills', projects: 'Projects', courses: 'Courses', certificates: 'Certifications', education: 'Education', experiences: 'Experience' } : sectionNames;
  const [file, setFile] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [consent, setConsent] = useState(false);
  const [ready, setReady] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmReanalysis, setConfirmReanalysis] = useState(false);
  const [history, setHistory] = useState<'draft' | 'approved' | null>(null);
  const [review, setReview] = useState<CvReview | null>(null);
  const [savedCv, setSavedCv] = useState<CvProfile | null>(null);
  const [skillProfile, setSkillProfile] = useState<SkillProfile | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [stage, setStage] = useState(0);
  const [renderedAt] = useState(() => Date.now());
  const [view, setView] = useState<'summary' | 'review'>('summary');
  const [replacing, setReplacing] = useState(false);
  const [showSaved, setShowSaved] = useState(false);
  const [showTips, setShowTips] = useState(false);
  const personalState = usePersonalProfile();
  const progressState = useLearningProgress();
  const certificationState = useProfessionalCertifications();
  const marketSkills = useMarketSkills();
  const locked = useRef(false);
  const active = useRef(true);
  const analysis = review?.analysis ?? null;

  useFocusEffect(useCallback(() => {
    active.current = true;
    void Promise.all([readSkillProfile(), loadSavedCv()]).then(([profile, saved]) => {
      if (!active.current) return;
      setSavedCv(profile?.cv ?? null);
      setSkillProfile(profile);
      if (saved) {
        setFile(saved.asset);
        setReview(saved.review ? normalizeCvReview(saved.review) : null);
      }
    }).catch(() => { if (active.current) setError(t('تعذر استرجاع السيرة المحفوظة. حاول فتح الصفحة مجددًا.', 'Could not restore the saved CV. Reopen this page and try again.')); })
      .finally(() => { if (active.current) setReady(true); });
    return () => { active.current = false; };
  }, [t]));

  useEffect(() => {
    if (!ready || !file || !review || busy) return;
    void storeCvReview(file.uri, review)
      .catch(() => setError(t('تعذر حفظ تعديلات المراجعة. حاول مجددًا قبل إغلاق التطبيق.', 'Could not save your review edits. Try again before closing the app.')));
  }, [ready, file, review, busy, t]);

  // The stages follow elapsed time; the last one stays until the result arrives.
  useEffect(() => {
    if (!analyzing) return;
    const timer = setInterval(() => setStage(value => Math.min(2, value + 1)), 1800);
    return () => clearInterval(timer);
  }, [analyzing]);

  async function removeCv() {
    const scope = captureDataScope();
    if (locked.current) return;
    locked.current = true; setBusy(true); setStatus(t('جارٍ حذف السيرة…', 'Deleting CV…')); setError('');
    try {
      const remaining = await clearCvSkillsAndPlan();
      scope.assertCurrent();
      personalState.setPersonal(current => current ? { ...current, careerGoal: null } : current);
      setFile(null); setReview(null); setSavedCv(remaining.cv); setSkillProfile(remaining); setConsent(false); setConfirmDelete(false); setConfirmReanalysis(false); setHistory(null); setReplacing(false); setView('summary');
    } catch { setError(t('تعذر إكمال حذف السيرة. حاول مجددًا.', 'Could not delete the CV. Try again.')); }
    finally { locked.current = false; setBusy(false); }
  }

  async function pickCv(): Promise<DocumentPicker.DocumentPickerAsset | null> {
    const scope = captureDataScope();
    if (locked.current) return null;
    locked.current = true; setBusy(true); setStatus(t('جارٍ اختيار الملف…', 'Choosing file…')); setError('');
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: CV_MIME_TYPES, multiple: false, copyToCacheDirectory: true, base64: false });
      if (result.canceled) return null;
      scope.assertCurrent();
      const selected = result.assets[0];
      if (!selected) throw new Error(t('تعذر اختيار الملف.', 'Could not choose a file.'));
      await getValidatedCvFile(selected);
      scope.assertCurrent();
      const saved = await storeCvFile(selected);
      setFile(saved.asset); setReview(null); if (file) setConsent(false); setConfirmDelete(false); setConfirmReanalysis(false); setHistory(null); setReplacing(false);
      return saved.asset;
    } catch (failure) { setError(failure instanceof Error ? failure.message : t('تعذر اختيار الملف.', 'Could not choose a file.')); return null; }
    finally { locked.current = false; setBusy(false); }
  }


  async function runAnalysis(target: DocumentPicker.DocumentPickerAsset | null = file) {
    const scope = captureDataScope();
    if (!target || !consent || locked.current) return;
    locked.current = true; setBusy(true); setStage(0); setAnalyzing(true); setStatus(t('جارٍ قراءة السيرة وتحليلها…', 'Reading and analyzing your CV…')); setError('');
    try {
      const result = await analyzeCv(target);
      scope.assertCurrent();
      const nextReview = createReanalysisReview(result, review, savedCv);
      await storeCvReview(target.uri, nextReview);
      scope.assertCurrent();
      if (!active.current) return;
      setReview(nextReview); setConfirmReanalysis(false); setHistory(null); setView('review');
    } catch (failure) { if (active.current) setError(failure instanceof Error ? failure.message : t('تعذر التحليل.', 'Analysis failed.')); }
    finally { locked.current = false; setBusy(false); setAnalyzing(false); }
  }

  async function approve() {
    const scope = captureDataScope();
    if (!review || locked.current) return;
    locked.current = true; setBusy(true); setStatus(t('جارٍ حفظ المعلومات…', 'Saving your information…')); setError('');
    try {
      const selectedSections: ReviewSection[] = ['skills', 'projects', 'courses', 'certificates', 'education', 'experiences', 'activities'];
      const hasUnnamedSelected = selectedSections.some(section => {
        const indexes = review[section] ?? [];
        const rows = review.analysis[section] ?? [];
        return indexes.some(index => {
          const row = rows[index] as unknown as Record<string, string> | undefined;
          return row && !(section === 'experiences' ? row.role ?? '' : row.name ?? '').trim();
        });
      });
      if (hasUnnamedSelected) throw new Error(t('أكمل أسماء المعلومات التي تريد حفظها أو ألغِ اختيارها.', 'Add names to the selected items you want to save, or unselect them.'));
      if (file) await storeCvReview(file.uri, review);
      scope.assertCurrent();
      await saveReviewedCv(approvedCvAnalysis(review));
      router.replace('/home');
    } catch (failure) { setError(failure instanceof Error ? failure.message : t('تعذر الحفظ.', 'Could not save.')); }
    finally { locked.current = false; setBusy(false); }
  }

  const approvedCounts = review ? cvReviewCounts(review) : null;
  const savedCounts = savedCv ? cvReviewCounts(createCvReview(savedCv)) : null;
  const oldDraft = needsCvReanalysis(analysis), oldApproved = needsCvReanalysis(savedCv);
  const previousReview = history === 'draft' ? review?.previous_review
    : history === 'approved' && review?.previous_approved ? createCvReview(review.previous_approved) : null;
  const personal = personalState.personal;
  const goalId = personal?.careerGoal ?? null;
  const pathName = (careerId: string, title: string) => en ? title : pathCareerTitle(careerId) ?? title;
  const goalTitle = goalId ? careerTitles[goalId] ?? pathCareerTitle(goalId) ?? jobPathById(goalId)?.title ?? '' : '';

  // Path preview for the result under review, with the same model as the career-path screens.
  const draftApproved = review ? approvedCvAnalysis(review) : null;
  const manualIds = skillProfile?.manual_skill_ids ?? [];
  const draftProfile: SkillProfile | null = draftApproved ? {
    version: 3,
    skill_ids: [...new Set([...manualIds, ...draftApproved.skills.map(skill => skill.mapped_skill_id).filter((id): id is string => Boolean(id))])],
    manual_skill_ids: manualIds, excluded_cv_skill_ids: [], cv: { ...draftApproved, reviewed_at: '' },
  } : null;
  const draftMatches = draftProfile ? getCareerMatches({ skillProfile: draftProfile, personal, marketSkills: marketSkills.confirmed }) : [];
  const draftPath = (goalId ? draftMatches.find(item => item.career_id === goalId || item.base_career_id === goalId) : null) ?? draftMatches[0] ?? null;
  const sectionKey = (value: CvAnalysis) => JSON.stringify(CV_SECTIONS.map(section => (value[section] ?? []).map(row => {
    const item = row as unknown as Record<string, unknown>;
    return String(item.role ?? item.name ?? '');
  })));
  const pendingDraft = Boolean(draftApproved && savedCv && sectionKey(draftApproved) !== sectionKey(savedCv));

  // What the approved CV still lacks for the chosen path, in readiness points.
  const readiness = goalId && savedCv ? calculateCareerReadiness(goalId, { skillProfile, personal, learningProgress: progressState.progress, professionalCertifications: certificationState.achieved, marketSkills: marketSkills.confirmed }) : null;
  const boosts = readiness ? [
    ...readiness.skillReport.missingCore.slice(0, 2).map(skill => ({ key: skill.skill_id, label: t(`${skill.nameAr} (أساسية)`, `${skill.name} (core skill)`), points: readiness.weights.skills / Math.max(1, readiness.skillReport.core.length) })),
    ...(!readiness.evidence.hasCertification && readiness.evidence.totalCertifications > 0 ? [{ key: 'cert', label: t('شهادة مهنية من شهادات المسار', 'A professional certificate for this path'), points: CREDENTIAL_POINTS.certification }] : []),
    ...(readiness.evidence.projects < PRACTICAL_POINTS.maxProjects ? [{ key: 'project', label: t('مشروع مرتبط بالمسار', 'A project related to this path'), points: PRACTICAL_POINTS.perProject }] : []),
    ...(readiness.evidence.experiences === 0 ? [{ key: 'experience', label: t('خبرة أو تدريب مرتبط بالمسار', 'Related experience or internship'), points: PRACTICAL_POINTS.experience }] : []),
  ].sort((a, b) => b.points - a.points).slice(0, 3) : [];
  const pointsText = (value: number) => `+${Number.isInteger(value) ? value : value.toFixed(1)}`;
  const savedDays = savedCv?.reviewed_at ? Math.max(0, Math.floor((renderedAt - new Date(savedCv.reviewed_at).getTime()) / 86400000)) : null;
  const savedWhen = savedDays === null || Number.isNaN(savedDays) ? '' : savedDays === 0 ? t('اعتُمدت اليوم', 'Approved today') : t(`آخر اعتماد قبل ${savedDays} يوم`, `Approved ${savedDays} day(s) ago`);

  const phase = !ready ? 'loading'
    : analyzing ? 'analyzing'
      : review && analysis && (!savedCv || view === 'review' || pendingDraft || oldDraft || oldApproved) ? 'review'
        : file && !review ? 'file'
          : savedCv ? 'saved' : 'start';

  const consentCard = <ConsentCard en={en} checked={consent} disabled={busy} onPress={() => setConsent(!consent)} />;
  // Choosing a file never sends it; analysis is a separate step after consent.
  const dropZone = <DropZone en={en} enabled={!busy && ready} onPress={() => void pickCv()} />;
  const deleteBlock = <>
    <Pressable accessibilityRole="button" disabled={busy} onPress={() => setConfirmDelete(true)} style={styles.deleteAction}><LocalizedCopy ar="حذف السيرة المحفوظة" english="Delete saved CV" en={en} style={styles.deleteText} /></Pressable>
    {confirmDelete ? <View style={styles.confirmBox}>
      <LocalizedCopy ar="تبي تحذف السيرة وكل المهارات والمعلومات، حتى اللي انضافت يدويًا، مع المسار المختار وخطة التعلم وتقدمها؟ تبقى بياناتك الشخصية والأكاديمية. ما تقدر ترجعها." english="Delete the CV and all skills and information, including those added manually, plus your chosen path and your learning plan with its progress? Your personal and academic details stay. This cannot be undone." en={en} style={styles.text} />
      <Pressable accessibilityRole="button" disabled={busy} onPress={() => void removeCv()}><LocalizedCopy ar="نعم، حذف السيرة" english="Yes, delete the CV" en={en} style={styles.deleteText} /></Pressable>
      <Pressable accessibilityRole="button" disabled={busy} onPress={() => setConfirmDelete(false)}><LocalizedCopy ar="إلغاء" english="Cancel" en={en} style={styles.link} /></Pressable>
    </View> : null}
  </>;
  const reanalysisBox = confirmReanalysis ? <View style={styles.confirmBox}>
    <LocalizedCopy ar="بننشئ مراجعة جديدة. معلوماتك المعتمدة ما تتغير لين تعتمد الجديدة، وتقدر ترجع للنسخة السابقة." english="A new review will be created. Approved information will stay unchanged until you approve it; check the previous version for edits that are missing." en={en} style={styles.text} />
    {!consent ? consentCard : null}
    <Pressable accessibilityRole="button" disabled={busy || !consent} onPress={() => void runAnalysis()}><LocalizedCopy ar="إعادة التحليل مع الحفاظ على تعديلاتي" english="Reanalyze and keep my edits" en={en} style={[styles.link, (!consent || busy) && styles.disabled]} /></Pressable>
    <Pressable accessibilityRole="button" disabled={busy} onPress={() => setConfirmReanalysis(false)}><LocalizedCopy ar="إلغاء إعادة التحليل" english="Cancel reanalysis" en={en} style={styles.link} /></Pressable>
  </View> : null;

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={[styles.topBar, en && styles.row]}>
          <LocalizedCopy ar="سيرتك الذاتية" english="Your CV" en={en} style={styles.pageTitle} />
          <Pressable accessibilityRole="button" accessibilityLabel={t('الخصوصية والبيانات', 'Privacy and data')} onPress={() => router.push('/privacy')} hitSlop={10}>
            <Text style={styles.more}>···</Text>
          </Pressable>
        </View>
        {oldDraft || oldApproved ? <View style={styles.warning} accessibilityRole="alert">
          <LocalizedCopy ar="نتيجة من إصدار سابق تحتاج مراجعة" english="An older result needs review" en={en} style={styles.noticeTitle} />
          <LocalizedCopy ar={analysis && !oldDraft
            ? 'آخر اعتماد محفوظ أقدم من المحلل الحالي؛ راجع النتيجة الجديدة واعتمدها لما تتأكد منها.'
            : 'نتيجة التحليل محفوظة بإصدار سابق أو غير معروف من المحلل، وتحتاج إعادة تحليل للاستفادة من الإصلاحات. ما نعيد التحليل ولا نستبدل معلوماتك تلقائيًا.'}
            english={analysis && !oldDraft
              ? 'Your last approved result predates the current analyzer. Review and approve the new result when you are satisfied with it.'
              : 'This saved result uses an older or unknown analyzer version. Reanalyze to receive the fixes; your approved information will not be replaced automatically.'}
            en={en} style={styles.note} />
          {!file ? <LocalizedCopy ar="ملف PDF غير متوفر على هذا الجهاز؛ اختره أول. معلوماتك المعتمدة تبقى مثل ما هي." english="The PDF is not available on this device. Choose it again; your approved information will remain unchanged." en={en} style={styles.note} /> : null}
        </View> : null}

        {phase === 'loading' ? <View style={styles.loadingCard}><View style={styles.skeletonLine} /><View style={styles.skeletonLineShort} /><LocalizedCopy ar="جارٍ استرجاع سيرتك…" english="Restoring your CV…" en={en} style={styles.note} /></View> : null}

        {phase === 'start' ? <>
          <View style={styles.hero}>
            <LocalizedCopy ar="أقل من دقيقة" english="UNDER A MINUTE" en={en} style={styles.heroEyebrow} />
            <LocalizedCopy ar="ارفع سيرتك، ونطلّع مهاراتك ونسبة تطابقك مع كل مسار" english="Upload your CV and we pull out your skills and your match with every path" en={en} style={styles.heroTitle} />
            <View style={styles.heroInset}>
              <LocalizedCopy ar="مثال لنتيجة التحليل" english="Example result" en={en} style={styles.heroMuted} />
              <View style={[styles.chipRow, en && styles.row]}>
                {['Python', 'SQL', 'Git', en ? 'Data analysis' : 'تحليل البيانات'].map(label => <Text key={label} style={styles.heroChip}>{label}</Text>)}
              </View>
              <LocalizedCopy ar="مهارات · مشاريع · خبرات · تعليم · شهادات" english="Skills · projects · experience · education · certificates" en={en} style={styles.heroMuted} />
            </View>
          </View>
          <StepStrip en={en} active={1} />
          {dropZone}
          <View style={[styles.trustRow, en && styles.row]}>
            {[t('على جهازك', 'On your device'), t('تراجعها قبل الحفظ', 'You review first'), t('تحذفها متى ما بغيت', 'Delete anytime')].map(label => <Text key={label} style={[styles.trustText, en && styles.ltr]}>✓ {label}</Text>)}
          </View>
          <Pressable accessibilityRole="button" onPress={() => router.push('/create-profile')} style={({ pressed }) => [styles.manualCard, en && styles.row, pressed && ui.pressed]}>
            <View style={styles.manualIcon}><MasarakIcon name="skills" size={21} /></View>
            <View style={styles.manualCopy}>
              <LocalizedCopy ar="ما عندك سيرة؟ اختيار المهارات بنفسك" english="No CV? Choose your skills yourself" en={en} style={styles.manualTitle} />
              <LocalizedCopy ar="دقيقتين، ونفس النتيجة بدون ملف." english="Two minutes, same result without a file." en={en} style={styles.manualText} />
            </View>
            <Text style={styles.manualArrow}>{en ? '›' : '‹'}</Text>
          </Pressable>
          <TipsCard en={en} open={showTips} onPress={() => setShowTips(!showTips)} />
        </> : null}

        {phase === 'file' && file ? <>
          <StepStrip en={en} active={1} />
          <FileCard en={en} name={file.name} meta={formatCvSize(file.size)} />
          {savedCv ? <LocalizedCopy ar="معلوماتك المعتمدة تبقى مثل ما هي لين تعتمد نتيجة هذا الملف." english="Your approved information stays until you approve this file's result." en={en} style={styles.note} /> : null}
          {consentCard}
          <Pressable style={[styles.button, (!consent || busy) && styles.disabled]} accessibilityRole="button" accessibilityState={{ disabled: !consent || busy }} disabled={!consent || busy} onPress={() => {
            if (savedCv) setConfirmReanalysis(true);
            else void runAnalysis();
          }}>
            <LocalizedCopy ar="تحليل السيرة الذاتية" english="Analyze CV" en={en} style={styles.buttonText} />
          </Pressable>
          {reanalysisBox}
          <Pressable accessibilityRole="button" disabled={busy} onPress={() => void pickCv()} style={[styles.secondaryButton, busy && styles.disabled]}>
            <LocalizedCopy ar="اختيار ملف آخر" english="Choose another file" en={en} style={styles.secondaryButtonText} />
          </Pressable>
          {deleteBlock}
        </> : null}

        {phase === 'analyzing' ? <>
          <StepStrip en={en} active={2} />
          <View style={styles.hero}>
            {file ? <View style={[styles.fileRow, en && styles.row]}>
              <View style={styles.heroFileIcon}><Text style={styles.heroFileIconText}>PDF</Text></View>
              <View style={styles.flex}>
                <Text numberOfLines={1} style={[styles.heroFileName, en && styles.ltr]}>{file.name}</Text>
                <Text style={[styles.heroMuted, en && styles.ltr]}>{formatCvSize(file.size)}</Text>
              </View>
            </View> : null}
            <View style={[styles.segments, en && styles.row]}>{[0, 1, 2].map(index => <View key={index} style={[styles.segment, index <= stage && styles.segmentOn]} />)}</View>
            {[t('نقرأ الملف', 'Reading the file'), t('نطلّع المهارات والمشاريع', 'Finding skills and projects'), t('نجهّز النتيجة لمراجعتك', 'Preparing your review')].map((label, index) => (
              <View key={label} style={[styles.stageRow, en && styles.row]}>
                {index < stage ? <View style={styles.stageDone}><Text style={styles.stageDoneMark}>✓</Text></View>
                  : index === stage ? <ActivityIndicator size="small" color={colors.contrastAccent} style={styles.stageSpinner} />
                    : <View style={styles.stagePending} />}
                <Text style={[styles.stageText, index > stage && styles.stageTextPending, index === stage && styles.stageTextActive, en && styles.ltr]}>{index === stage ? `${label}…` : label}</Text>
              </View>
            ))}
          </View>
          <LocalizedCopy ar="غالبًا ياخذ أقل من دقيقة. ما ينحفظ شي الحين؛ بتراجع كل معلومة في الخطوة الجاية." english="Usually under a minute. Nothing is saved yet; you review everything next." en={en} style={styles.centerNote} />
        </> : null}

        {phase === 'review' && review && analysis ? <>
          {savedCv && !pendingDraft && !oldDraft && !oldApproved ? <Pressable accessibilityRole="button" onPress={() => setView('summary')}><LocalizedCopy ar="→ رجوع لملخص السيرة" english="← Back to CV summary" en={en} style={styles.link} /></Pressable> : null}
          <StepStrip en={en} active={3} />
          <View style={styles.hero}>
            <LocalizedCopy ar="خلص التحليل · راجع وش لقينا" english="ANALYSIS DONE · REVIEW IT" en={en} style={styles.heroEyebrow} />
            <View style={[styles.heroStats, en && styles.row]}>
              {([['skills', t('مهارات', 'Skills')], ['projects', t('مشاريع', 'Projects')], ['experiences', t('خبرات', 'Experience')]] as [CvSection, string][]).map(([section, label]) => <View key={section} style={styles.heroStat}>
                <Text style={styles.heroStatValue}>{approvedCounts?.[section] ?? 0}</Text>
                <Text style={styles.heroStatLabel}>{label}</Text>
              </View>)}
            </View>
            <LocalizedCopy ar={`وكذلك: ${approvedCounts?.education ?? 0} تعليم · ${approvedCounts?.courses ?? 0} دورات · ${approvedCounts?.certificates ?? 0} شهادات`} english={`Also: ${approvedCounts?.education ?? 0} education · ${approvedCounts?.courses ?? 0} courses · ${approvedCounts?.certificates ?? 0} certificates`} en={en} style={styles.heroMuted} />
            {draftPath && draftPath.score !== null ? <View style={styles.heroInfo}>
              <Text style={[styles.heroInfoText, en && styles.ltr]}>{goalId && (draftPath.career_id === goalId || draftPath.base_career_id === goalId)
                ? t(`مسارك: ${pathName(draftPath.career_id, draftPath.title)} · عندك ${draftPath.matched} من ${draftPath.total} مهارات أساسية`, `Your path: ${draftPath.title} · ${draftPath.matched} of ${draftPath.total} core skills`)
                : t(`أقرب مسار لك: ${pathName(draftPath.career_id, draftPath.title)} · عندك ${draftPath.matched} من ${draftPath.total} مهارات أساسية`, `Closest path: ${draftPath.title} · ${draftPath.matched} of ${draftPath.total} core skills`)}</Text>
            </View> : <View style={styles.heroInfo}><Text style={[styles.heroInfoText, en && styles.ltr]}>{t('ما لقينا مهارات واضحة. تقدر تضيفها في المراجعة تحت.', 'No clear skills were found. You can add them in the review below.')}</Text></View>}
          </View>
          {analysis.warnings.length ? <View style={styles.warning}>
            <LocalizedCopy ar="ملاحظات التحليل" english="Analysis notes" en={en} style={styles.noticeTitle} />
            {analysis.warnings.map((warning, index) => <Text key={`${warning}-${index}`} style={[styles.note, en && styles.ltr]}>• {compactAnalysisWarning(warning, en)}</Text>)}
          </View> : null}
          {review.previous_review || review.previous_approved ? <View style={styles.notice}>
            <LocalizedCopy ar="نسختك السابقة محفوظة" english="Your previous version is saved" en={en} style={styles.noticeTitle} />
            {review.previous_review ? <Pressable accessibilityRole="button" disabled={busy} onPress={() => setHistory('draft')}><LocalizedCopy ar="عرض المراجعة السابقة" english="View previous review" en={en} style={styles.link} /></Pressable> : null}
            {review.previous_approved ? <Pressable accessibilityRole="button" disabled={busy} onPress={() => setHistory('approved')}><LocalizedCopy ar="عرض آخر اعتماد سابق" english="View last approved version" en={en} style={styles.link} /></Pressable> : null}
            {previousReview && history ? <>
              <LocalizedCopy ar="نسخة سابقة · للعرض والاستعادة" english="Previous version · view and restore" en={en} style={styles.note} />
              <CvReviewSections review={previousReview} onChange={() => {}} busy />
              <Pressable accessibilityRole="button" disabled={busy} onPress={() => { setReview(restoreCvReview(review, history)); setHistory(null); }}><LocalizedCopy ar="استعادة هذه المراجعة" english="Restore this review" en={en} style={styles.link} /></Pressable>
              <Pressable accessibilityRole="button" disabled={busy} onPress={() => setHistory(null)}><LocalizedCopy ar="إخفاء النسخة السابقة" english="Hide previous version" en={en} style={styles.link} /></Pressable>
            </> : null}
          </View> : null}
          <View style={styles.reviewIntro}>
            <LocalizedCopy ar="راجع المعلومات" english="Check your information" en={en} style={styles.heading} />
            <LocalizedCopy ar="كل قسم في تبويب. المعتمد ينحسب لك، والحذف يشيل المعلومة من المراجعة مع إمكانية التراجع. البند ينحسب مرة وحدة بين الدورات والشهادات." english="Each section has its own tab. Approved items count for you, and deleting removes an item from the review, with undo. An item is counted once across courses and certifications." en={en} style={styles.note} />
          </View>
          <CvReviewSections review={review} onChange={setReview} busy={busy} />
          <View style={styles.approvalNote}>
            <LocalizedCopy ar="المهارات الأساسية تدخل في التطابق والجاهزية؛ باقي المعلومات تنحفظ في ملف السيرة." english="Core skills count toward match and readiness; other details are saved in your CV profile." en={en} style={styles.note} />
          </View>
          <Pressable accessibilityRole="button" style={[styles.button, styles.approveButton, busy && styles.disabled]} disabled={busy} onPress={() => void approve()}>
            <LocalizedCopy ar="اعتماد المعلومات وحفظها" english="Approve and save information" en={en} style={styles.buttonText} />
          </Pressable>
          {consentCard}
          <View style={[styles.footerLinks, en && styles.row]}>
            <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy || !consent }} disabled={busy || !consent} onPress={() => setConfirmReanalysis(true)}><LocalizedCopy ar="إعادة التحليل" english="Reanalyze" en={en} style={[styles.link, (busy || !consent) && styles.disabled]} /></Pressable>
            <Pressable accessibilityRole="button" disabled={busy} onPress={() => void pickCv()}><LocalizedCopy ar="اختيار ملف آخر" english="Choose another file" en={en} style={styles.link} /></Pressable>
          </View>
          {reanalysisBox}
          {deleteBlock}
        </> : null}

        {phase === 'saved' && savedCv ? <>
          <View style={styles.card}>
            <View style={[styles.fileRow, en && styles.row]}>
              <View style={styles.fileIcon}><Text style={styles.fileIconText}>PDF</Text></View>
              <View style={styles.flex}>
                <Text numberOfLines={1} style={[styles.fileTitle, en && styles.ltr]}>{file?.name ?? t('سيرتك المعتمدة', 'Your approved CV')}</Text>
                {savedWhen ? <Text style={[styles.note, en && styles.ltr]}>{savedWhen}</Text> : null}
              </View>
              <Text style={styles.badge}>{t('معتمدة ✓', 'Approved ✓')}</Text>
            </View>
            <View style={[styles.statGrid, en && styles.row]}>
              {([['skills', t('مهارات', 'Skills')], ['projects', t('مشاريع', 'Projects')], ['experiences', t('خبرات', 'Experience')], ['certificates', t('شهادات', 'Certificates')]] as [CvSection, string][]).map(([section, label]) => <View key={section} style={styles.statCell}>
                <Text style={[styles.statValue, !(savedCounts?.[section]) && styles.statValueEmpty]}>{savedCounts?.[section] ?? 0}</Text>
                <Text style={styles.statLabel}>{label}</Text>
              </View>)}
            </View>
            {pendingDraft ? <Pressable accessibilityRole="button" onPress={() => setView('review')} style={[styles.pendingRow, en && styles.row]}>
              <LocalizedCopy ar="فيه مراجعة جديدة ما اعتمدتها" english="A newer review is not approved yet" en={en} style={styles.pendingText} />
              <LocalizedCopy ar="إكمال" english="Continue" en={en} style={styles.pendingAction} />
            </Pressable> : null}
            <View style={[styles.buttonRow, en && styles.row]}>
              <Pressable accessibilityRole="button" disabled={busy} onPress={() => { if (!review) setReview(createCvReview(savedCv)); setShowSaved(false); setView('review'); }} style={[styles.button, styles.flex, busy && styles.disabled]}>
                <LocalizedCopy ar="مراجعة المعلومات" english="Review details" en={en} style={styles.buttonText} />
              </Pressable>
              <Pressable accessibilityRole="button" disabled={busy} onPress={() => setReplacing(!replacing)} style={[styles.secondaryButton, styles.flex, busy && styles.disabled]}>
                <LocalizedCopy ar="استبدال السيرة" english="Replace CV" en={en} style={styles.secondaryButtonText} />
              </Pressable>
            </View>
          </View>
          {replacing ? <>
            <LocalizedCopy ar="معلوماتك المعتمدة تبقى مثل ما هي لين تعتمد نتيجة الملف الجديد." english="Your approved information stays until you approve the new file's result." en={en} style={styles.note} />
            {dropZone}
          </> : null}
          {readiness ? <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/readiness', params: { id: goalId ?? undefined } } as never)} style={({ pressed }) => [styles.hero, pressed && ui.pressed]}>
            <LocalizedCopy ar={goalTitle ? `قوّ سيرتك لمسار ${goalTitle}` : 'قوّ سيرتك لمسارك'} english="Strengthen your CV for your path" en={en} style={styles.heroEyebrow} />
            <LocalizedCopy ar="وش ينقص سيرتك عشان ترفع جاهزيتك؟" english="What would raise your readiness?" en={en} style={styles.heroTitleSmall} />
            {boosts.length ? boosts.map(item => <View key={item.key} style={[styles.boostRow, en && styles.row]}>
              <Text style={[styles.boostText, en && styles.ltr]}>{item.label}</Text>
              <Text style={styles.boostPoints}>{pointsText(item.points)}</Text>
            </View>) : <Text style={[styles.heroMuted, en && styles.ltr]}>{t('سيرتك فيها كل الأساسيات لهذا المسار.', 'Your CV covers the essentials for this path.')}</Text>}
            <LocalizedCopy ar={`جاهزيتك الحين ${readiness.score ?? 0}٪ · الأرقام من نفس حساب الجاهزية`} english={`Readiness now ${readiness.score ?? 0}% · same points as readiness`} en={en} style={styles.heroMuted} />
          </Pressable> : <Pressable accessibilityRole="button" onPress={() => router.push('/careers')} style={[styles.manualCard, en && styles.row]}>
            <View style={styles.manualIcon}><MasarakIcon name="careers" size={21} /></View>
            <View style={styles.manualCopy}>
              <LocalizedCopy ar="اختيار مسار" english="Choose a path" en={en} style={styles.manualTitle} />
              <LocalizedCopy ar="عشان نوضح لك وش ينقص سيرتك لهذا المسار." english="To see what your CV is missing for it." en={en} style={styles.manualText} />
            </View>
            <Text style={styles.manualArrow}>{en ? '›' : '‹'}</Text>
          </Pressable>}
          {showSaved ? <SavedSections cv={savedCv} en={en} names={names} t={t} /> : null}
          {deleteBlock}
        </> : null}

        {busy && !analyzing ? <View style={[styles.progress, en && styles.row]}><ActivityIndicator color={colors.primary} /><Text style={[styles.text, en && styles.ltr]}>{status}</Text></View> : null}
        {error ? <View style={styles.errorBox}><Text style={[styles.error, en && styles.ltr]} accessibilityRole="alert">{error}</Text></View> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function StepStrip({ active, en }: { active: 1 | 2 | 3; en: boolean }) {
  const labels = en ? ['Upload', 'Analysis', 'Your review'] : ['رفع', 'تحليل', 'مراجعتك'];
  return <View style={[styles.steps, en && styles.row]} accessibilityLabel={en ? `Step ${active} of 3` : `الخطوة ${active} من 3`}>
    {labels.map((label, index) => {
      const step = index + 1;
      const done = step < active, current = step === active;
      return <View key={label} style={[styles.stepItem, en && styles.row, index < 2 && styles.flex]}>
        <View style={[styles.stepDot, done && styles.stepDotDone, current && styles.stepDotCurrent]}><Text style={[styles.stepDotText, done && styles.stepDotTextDone, current && styles.stepDotTextCurrent]}>{done ? '✓' : step}</Text></View>
        <Text style={[styles.stepLabel, (done || current) && styles.stepLabelActive]}>{label}</Text>
        {index < 2 ? <View style={[styles.stepLine, done && styles.stepLineDone]} /> : null}
      </View>;
    })}
  </View>;
}

function ConsentCard({ en, checked, disabled, onPress }: { en: boolean; checked: boolean; disabled: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="checkbox" accessibilityState={{ checked, disabled }} disabled={disabled} onPress={onPress} style={[styles.consentCard, checked && styles.consentCardOn, en && styles.row]}>
    <View style={[styles.checkbox, checked && styles.checkboxSelected]}><Text style={styles.checkboxMark}>{checked ? '✓' : ''}</Text></View>
    <Text style={[styles.consentText, en && styles.ltr]}>{en ? 'I agree to send my CV text to Groq for analysis.' : 'أوافق على إرسال نص السيرة إلى Groq.'}</Text>
  </Pressable>;
}

function DropZone({ en, enabled, onPress }: { en: boolean; enabled: boolean; onPress: () => void }) {
  return <View style={[styles.dropZone, !enabled && styles.dropZoneOff]}>
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: !enabled }} disabled={!enabled} onPress={onPress}
      accessibilityLabel={en ? 'Choose your CV as an English-language PDF' : 'اختيار السيرة الذاتية بصيغة PDF باللغة الإنجليزية'}
      style={({ pressed }) => [styles.dropPress, pressed && ui.pressed]}>
      <View style={styles.uploadIcon}><MasarakIcon name="upload" size={25} /></View>
      <Text style={styles.dropTitle}>{en ? 'Choose your CV from files' : 'اختيار السيرة من الملفات'}</Text>
    </Pressable>
    <Text style={styles.dropMeta}>{en ? 'English-language PDF · Up to 10 MB · nothing is sent before your consent' : 'PDF بالإنجليزي · حتى 10 ميجا · ما يُرسل شي قبل موافقتك'}</Text>
  </View>;
}

function FileCard({ en, name, meta }: { en: boolean; name: string; meta: string }) {
  return <View style={[styles.card, styles.fileRow, en && styles.row]}>
    <View style={styles.fileIcon}><Text style={styles.fileIconText}>PDF</Text></View>
    <View style={styles.flex}>
      <Text numberOfLines={1} style={[styles.fileTitle, en && styles.ltr]}>{name}</Text>
      <Text style={[styles.note, en && styles.ltr]}>{meta}</Text>
    </View>
    <MasarakIcon name="check" size={20} />
  </View>;
}

function TipsCard({ en, open, onPress }: { en: boolean; open: boolean; onPress: () => void }) {
  const tips = en
    ? ['List your projects, and the technologies used in each.', 'Name skills directly: Python instead of "programming".', 'Add dates to each experience or internship.', 'Include certificates and courses with the issuer.']
    : ['اذكر المشاريع، وفي كل مشروع التقنيات اللي استخدمتها.', 'اكتب المهارات بأسمائها: Python بدل «برمجة».', 'حط تاريخ لكل خبرة أو تدريب.', 'أضف الشهادات والدورات مع الجهة.'];
  return <View style={styles.tips}>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={onPress} style={[styles.tipsHeader, en && styles.row]}>
      <Text style={[styles.tipsTitle, en && styles.ltr]}>{en ? 'Clearer CV = more accurate match · 4 tips' : 'سيرة أوضح = تطابق أدق · ٤ نصايح'}</Text>
      <Text style={styles.tipsArrow}>{open ? '⌃' : '⌄'}</Text>
    </Pressable>
    {open ? tips.map((tip, index) => <Text key={tip} style={[styles.tipText, en && styles.ltr]}>{index + 1}. {tip}</Text>) : null}
  </View>;
}

function SavedSections({ cv, en, names, t }: { cv: CvProfile; en: boolean; names: Record<CvSection, string>; t: (ar: string, english: string) => string }) {
  return <View style={styles.savedBlock}>
    {(['skills', 'projects', 'courses', 'certificates', 'education', 'experiences'] as CvSection[]).map(section => {
      const rows = cv[section] ?? [];
      const state = cv.section_status?.[section] ?? 'legacy';
      const stateText = state === 'not_found' ? t('ما ظهر نص واضح؛ وهذا ما يعني إن المعلومة مو موجودة.', 'No clear text was found; this does not mean the information is absent.') : state === 'uncertain' ? t('فيه نص يحتاج مراجعة أو تصنيف.', 'Text was found that needs review or classification.') : state === 'legacy' ? t('نتيجة أقدم ممكن تحتاج إعادة تحليل.', 'An older result may need reanalysis.') : t('معلومات مستخرجة ومعتمدة.', 'Information extracted and approved.');
      const first = rows[0] as unknown as Record<string, unknown> | undefined;
      const firstSummary = first ? [first.role ?? first.name, first.organization, first.major, first.dates, first.description,
        Array.isArray(first.technologies) ? first.technologies.join('، ') : '']
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0).join(' · ') : '';
      const sectionState = state === 'not_found' ? t('لا بيانات', 'No data') : state === 'uncertain' || state === 'legacy' ? t('تحتاج مراجعة', 'Review needed') : t('معتمدة', 'Approved');
      return <DisclosureCard key={section} title={names[section]} subtitle={stateText}
        summary={firstSummary || (rows.length ? t(`${rows.length} عناصر محفوظة`, `${rows.length} saved items`) : t('ما فيه عناصر في هذا القسم', 'No items in this section'))}
        status={sectionState}>
        <Text style={[styles.note, en && styles.ltr]}>{stateText}</Text>
        {rows.length ? rows.map((row, index) => <Text key={`${section}-${index}`} style={styles.savedEntry}>{[
          ...Object.entries(row).filter(([key, value]) => key !== 'evidence' && key !== 'mapped_skill_id' && key !== 'source' && value && typeof value === 'string').map(([, value]) => value as string),
          ...(Array.isArray((row as unknown as { technologies?: string[] }).technologies) ? [(row as unknown as { technologies: string[] }).technologies.join('، ')] : []),
        ].filter(Boolean).join(' · ')}</Text>) : <Text style={[styles.note, en && styles.ltr]}>{t('ما فيه معلومة معتمدة هنا. ممكن ما استُخرجت من هذا الملف.', 'No approved information here. It may not have been extracted from this file.')}</Text>}
      </DisclosureCard>;
    })}
  </View>;
}

const styles = createAdaptiveStyles(() => ({
  screen: { flex: 1, backgroundColor: colors.background },
  ltr: { textAlign: 'left', writingDirection: 'ltr' },
  row: { flexDirection: 'row' },
  flex: { flex: 1 },
  content: { width: '100%', maxWidth: 440, alignSelf: 'center', paddingHorizontal: 18, paddingTop: 10, paddingBottom: 64, gap: 12 },
  topBar: { minHeight: 38, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between' },
  pageTitle: { color: colors.navy, fontSize: 19, lineHeight: 26, fontWeight: '700', textAlign: 'right' },
  more: { color: colors.muted, fontSize: 22, lineHeight: 26, fontWeight: '700', letterSpacing: 1 },
  hero: { backgroundColor: colors.contrastPanel, borderRadius: 22, padding: 18, gap: 12 },
  heroEyebrow: { color: colors.contrastAccent, fontSize: 12, lineHeight: 17, fontWeight: '700', textAlign: 'right' },
  heroTitle: { color: colors.contrastOnPanel, fontSize: 20, lineHeight: 30, fontWeight: '800', textAlign: 'right' },
  heroTitleSmall: { color: colors.contrastOnPanel, fontSize: 17, lineHeight: 26, fontWeight: '800', textAlign: 'right' },
  heroMuted: { color: colors.contrastOnPanel, opacity: 0.75, fontSize: 12, lineHeight: 18, textAlign: 'right' },
  heroInset: { backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: 14, padding: 12, gap: 9 },
  heroChip: { color: colors.contrastOnPanel, borderWidth: 1, borderColor: colors.contrastAccent, borderRadius: 14, paddingHorizontal: 11, paddingVertical: 4, fontSize: 12, lineHeight: 17, overflow: 'hidden' },
  chipRow: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 6 },
  heroInfo: { backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 12, padding: 10 },
  heroInfoText: { color: colors.contrastOnPanel, fontSize: 13, lineHeight: 20, textAlign: 'right' },
  heroStats: { flexDirection: 'row-reverse', gap: 8 },
  heroStat: { flex: 1, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 12, paddingVertical: 10, alignItems: 'center', gap: 2 },
  heroStatValue: { color: colors.contrastAccent, fontSize: 22, lineHeight: 28, fontWeight: '800' },
  heroStatLabel: { color: colors.contrastOnPanel, opacity: 0.75, fontSize: 11, lineHeight: 15 },
  fileRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 12 },
  heroFileIcon: { width: 42, height: 42, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  heroFileIconText: { color: colors.contrastAccent, fontSize: 11, fontWeight: '800' },
  heroFileName: { color: colors.contrastOnPanel, fontSize: 14, lineHeight: 20, fontWeight: '700', textAlign: 'right' },
  segments: { flexDirection: 'row-reverse', gap: 4 },
  segment: { flex: 1, height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.14)' },
  segmentOn: { backgroundColor: colors.contrastAccent },
  stageRow: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10, minHeight: 26 },
  stageDone: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.contrastAccent, alignItems: 'center', justifyContent: 'center' },
  stageDoneMark: { color: colors.contrastPanel, fontSize: 12, fontWeight: '800' },
  stageSpinner: { width: 22, height: 22 },
  stagePending: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.3)' },
  stageText: { flex: 1, color: colors.contrastOnPanel, fontSize: 14, lineHeight: 21, textAlign: 'right' },
  stageTextActive: { fontWeight: '700' },
  stageTextPending: { opacity: 0.55 },
  centerNote: { color: colors.muted, fontSize: 12, lineHeight: 19, textAlign: 'center' },
  steps: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6 },
  stepItem: { flexDirection: 'row-reverse', alignItems: 'center', gap: 6 },
  stepDot: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.soft, alignItems: 'center', justifyContent: 'center' },
  stepDotDone: { backgroundColor: colors.primary },
  stepDotCurrent: { backgroundColor: colors.mint, borderWidth: 1.5, borderColor: colors.primary },
  stepDotText: { color: colors.muted, fontSize: 11, fontWeight: '700' },
  stepDotTextDone: { color: colors.onPrimary },
  stepDotTextCurrent: { color: colors.primary },
  stepLabel: { color: colors.muted, fontSize: 12, lineHeight: 17, fontWeight: '600' },
  stepLabelActive: { color: colors.primary },
  stepLine: { flex: 1, height: 2, borderRadius: 1, backgroundColor: colors.border },
  stepLineDone: { backgroundColor: colors.primary },
  card: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, padding: 16, borderRadius: 19, gap: 12 },
  fileIcon: { width: 46, height: 50, borderRadius: 11, backgroundColor: colors.mint, justifyContent: 'center', alignItems: 'center' },
  fileIconText: { color: colors.primary, fontSize: 11, fontWeight: '900', letterSpacing: 0.5 },
  fileTitle: { color: colors.ink, fontSize: 15, lineHeight: 22, fontWeight: '700', textAlign: 'right' },
  badge: { color: colors.primary, backgroundColor: colors.mint, borderRadius: 12, overflow: 'hidden', paddingHorizontal: 10, paddingVertical: 4, fontSize: 11, fontWeight: '700' },
  statGrid: { flexDirection: 'row-reverse', gap: 6 },
  statCell: { flex: 1, backgroundColor: colors.soft, borderRadius: 12, paddingVertical: 9, alignItems: 'center', gap: 1 },
  statValue: { color: colors.primary, fontSize: 18, lineHeight: 24, fontWeight: '800' },
  statValueEmpty: { color: colors.muted },
  statLabel: { color: colors.muted, fontSize: 11, lineHeight: 15 },
  pendingRow: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', gap: 8, backgroundColor: colors.warningSurface, borderWidth: 1, borderColor: colors.warningBorder, borderRadius: 12, padding: 10 },
  pendingText: { flex: 1, color: colors.ink, fontSize: 13, lineHeight: 19, textAlign: 'right' },
  pendingAction: { color: colors.primary, fontSize: 13, fontWeight: '700' },
  buttonRow: { flexDirection: 'row-reverse', gap: 8 },
  boostRow: { flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', gap: 10, backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 },
  boostText: { flex: 1, color: colors.contrastOnPanel, fontSize: 13, lineHeight: 19, textAlign: 'right' },
  boostPoints: { color: colors.contrastAccent, fontSize: 14, fontWeight: '800' },
  heading: { color: colors.ink, fontSize: 19, fontWeight: '700', textAlign: 'right' },
  text: { color: colors.muted, fontSize: 15, lineHeight: 25, textAlign: 'right' },
  note: { color: colors.muted, fontSize: 13, lineHeight: 21, textAlign: 'right' },
  consentCard: { flexDirection: 'row-reverse', alignItems: 'flex-start', gap: 10, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 15, paddingHorizontal: 13, paddingVertical: 12 },
  consentCardOn: { borderColor: colors.primary },
  checkbox: { width: 23, height: 23, borderRadius: 7, borderWidth: 1.5, borderColor: colors.muted, marginTop: 1, alignItems: 'center', justifyContent: 'center' },
  checkboxSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  checkboxMark: { color: colors.onPrimary, fontSize: 14, fontWeight: '800' },
  consentText: { color: colors.ink, fontSize: 13, lineHeight: 21, textAlign: 'right', flex: 1 },
  dropZone: { minHeight: 170, borderWidth: 2, borderColor: colors.primary, borderStyle: 'dashed', borderRadius: 20, backgroundColor: colors.surface, paddingHorizontal: 16, paddingVertical: 14, justifyContent: 'center', alignItems: 'center', gap: 4 },
  dropZoneOff: { borderColor: colors.border, backgroundColor: colors.soft },
  uploadIcon: { width: 56, height: 56, borderRadius: 18, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
  dropTitle: { color: colors.navy, fontSize: 16, lineHeight: 23, fontWeight: '700', textAlign: 'center' },
  dropPress: { alignSelf: 'stretch', alignItems: 'center', gap: 8, paddingVertical: 8 },
  dropMeta: { color: colors.muted, fontSize: 12, lineHeight: 17, textAlign: 'center' },
  trustRow: { flexDirection: 'row-reverse', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 },
  trustText: { color: colors.muted, fontSize: 11, lineHeight: 16, textAlign: 'right' },
  button: { backgroundColor: colors.primary, borderRadius: 13, minHeight: 50, paddingHorizontal: 14, flexDirection: 'row-reverse', gap: 10, justifyContent: 'center', alignItems: 'center' },
  buttonText: { color: colors.onPrimary, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  secondaryButton: { minHeight: 50, borderRadius: 13, borderWidth: 1, borderColor: colors.primary, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 },
  secondaryButtonText: { color: colors.primary, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  disabled: { opacity: 0.48 },
  manualCard: { minHeight: 64, flexDirection: 'row-reverse', alignItems: 'center', gap: 10, backgroundColor: colors.surface, borderRadius: 17, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12, paddingVertical: 12 },
  manualIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
  manualCopy: { flex: 1, gap: 2 },
  manualTitle: { color: colors.ink, fontSize: 14, lineHeight: 20, fontWeight: '700', textAlign: 'right' },
  manualText: { color: colors.muted, fontSize: 12, lineHeight: 17, textAlign: 'right' },
  manualArrow: { color: colors.muted, fontSize: 23, lineHeight: 25 },
  tips: { backgroundColor: colors.warningSurface, borderWidth: 1, borderColor: colors.warningBorder, borderRadius: 15, paddingHorizontal: 13, paddingVertical: 4, gap: 6 },
  tipsHeader: { minHeight: 44, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  tipsTitle: { flex: 1, color: colors.ink, fontSize: 13, lineHeight: 19, fontWeight: '700', textAlign: 'right' },
  tipsArrow: { color: colors.gold, fontSize: 16 },
  tipText: { color: colors.ink, fontSize: 13, lineHeight: 21, textAlign: 'right', paddingBottom: 4 },
  notice: { borderRightWidth: 3, borderRightColor: colors.gold, backgroundColor: colors.warningSurface, padding: 12, gap: 5, borderRadius: 9 },
  noticeTitle: { color: colors.gold, fontSize: 14, fontWeight: '800', textAlign: 'right' },
  link: { color: colors.primary, fontSize: 15, paddingVertical: 6, textAlign: 'right', fontWeight: '700' },
  footerLinks: { flexDirection: 'row-reverse', justifyContent: 'space-between', gap: 12 },
  deleteAction: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 9, marginTop: 2 },
  deleteText: { color: colors.error, fontSize: 15, fontWeight: '700', textAlign: 'right', paddingVertical: 7 },
  confirmBox: { borderRadius: 14, backgroundColor: colors.errorSurface, padding: 13, gap: 6 },
  loadingCard: { backgroundColor: colors.surface, borderRadius: 16, padding: 18, gap: 11 },
  skeletonLine: { height: 12, width: '70%', borderRadius: 6, backgroundColor: colors.soft, alignSelf: 'flex-end' },
  skeletonLineShort: { height: 10, width: '43%', borderRadius: 6, backgroundColor: colors.soft, alignSelf: 'flex-end' },
  progress: { flexDirection: 'row-reverse', gap: 10, alignItems: 'center', paddingHorizontal: 4 },
  errorBox: { backgroundColor: colors.errorSurface, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: colors.errorBorder },
  error: { color: colors.error, fontSize: 14, lineHeight: 23, textAlign: 'right' },
  reviewIntro: { gap: 5, paddingTop: 4 },
  warning: { backgroundColor: colors.warningSurface, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: colors.warningBorder, gap: 4 },
  approvalNote: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12 },
  approveButton: { minHeight: 54, marginTop: 2 },
  savedBlock: { gap: 12 },
  savedEntry: { color: colors.muted, backgroundColor: colors.background, borderRadius: 10, padding: 11, fontSize: 14, lineHeight: 23, textAlign: 'right' },
}));
