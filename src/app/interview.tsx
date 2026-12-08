import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CloudCard } from '../components/cloud-card';
import { colors, ui, createAdaptiveStyles } from '../constants/design';
import { jobPaths, resolveBaseCareerId, type JobPath } from '../constants/job-paths';
import { marketSkills, marketTemplateFor, planSkillId } from '../constants/path-market-skills';
import { interviewQuestions, type InterviewQuestion } from '../data/interview-bank.mjs';
import { useInterview } from '../hooks/use-interview';
import { useLearningPlan } from '../hooks/use-learning-plan';
import { usePersonalProfile } from '../hooks/use-personal-profile';
import { useAppPreferences } from '../contexts/app-preferences-context';
import { pathCareerTitle } from '../utils/path-labels';
import type { InterviewResult } from '../utils/interview-types';
import { averageScore, groupInterviewSessions, type InterviewKind } from '../utils/interview-sessions';

function currentTimestamp() { return Date.now(); }

// Interview practice as a conversation: setup → one question at a time → feedback per answer → report.
type Language = 'ar' | 'en';
type Stage = 'setup' | 'chat' | 'feedback' | 'report';
type Entry = { result?: InterviewResult; skipped?: boolean };
type Session = { questions: InterviewQuestion[]; index: number; entries: Record<string, Entry>; kind: InterviewKind; startedAt: number; finishedAt: number | null };

const COUNTS = [3, 5, 8] as const;
const MINUTES: Record<number, number> = { 3: 10, 5: 15, 8: 25 };
const PASS_SCORE = 70;

const validCareer = (value: string | undefined) => {
  const resolved = value ? resolveBaseCareerId(value) : '';
  return /^C0[1-9]$/.test(resolved) ? resolved : '';
};
function initialPathId(routeCareer: string, goal: string | null | undefined) {
  const routePath = jobPaths.find(path => path.id === routeCareer);
  if (routePath) return routePath.id;
  const routeBase = validCareer(routeCareer);
  if (routeBase) return jobPaths.find(path => path.baseCareerId === routeBase)?.id ?? '';
  const goalPath = jobPaths.find(path => path.id === goal);
  if (goalPath) return goalPath.id;
  const goalBase = validCareer(goal ?? undefined);
  // No path was chosen anywhere: nothing is preselected, the person picks one.
  return goalBase ? jobPaths.find(path => path.baseCareerId === goalBase)?.id ?? '' : '';
}

// Wording avoids gendered verb forms (nouns, passive voice or past tense), so it reads the same for anyone.
const copy = {
  ar: {
    back: 'رجوع', history: 'السجل', setupTitle: 'مقابلة تجريبية', setupSubtitle: 'سؤال بعد سؤال، وملاحظات بعد كل إجابة',
    lastPractice: 'آخر تدريب', goal: 'الهدف 70+', path: 'المسار', change: 'تغيير', hidePaths: 'إخفاء',
    pathHint: 'الأسئلة التقنية خاصة بهذا المسمى الوظيفي', noPath: 'ما فيه مسار محدد. اختيار المسمى الوظيفي يحدد الأسئلة التقنية.', pickPathFirst: 'اختيار المسار أولًا، وبعدها تبدأ المقابلة.', search: 'ابحث عن مسمى وظيفي', noPaths: 'لا توجد نتائج مطابقة.',
    type: 'نوع المقابلة', count: 'عدد الأسئلة', notAvailable: 'غير متاح هنا',
    kinds: { technical: ['تقنية', 'مفاهيم المسار وأدواته وحل المشكلات'], behavioral: ['سلوكية', 'مواقف سابقة والعمل مع الفريق'], mixed: ['مختلطة', 'مثل المقابلة الحقيقية: النوعان معًا'] },
    questionsCount: (n: number) => n === 1 ? 'سؤال واحد' : n === 2 ? 'سؤالان' : `${n} ${n <= 10 ? 'أسئلة' : 'سؤالًا'}`, minutes: (n: number) => `~${n} ${n <= 10 ? 'دقائق' : 'دقيقة'}`,
    evaluation: 'التقييم والأسئلة', aiEval: 'تقييم أدق بالذكاء الاصطناعي',
    aiEvalNote: 'التفعيل يعني الموافقة على إرسال نص الإجابة والسؤال ومفاهيمه فقط إلى Groq، بدون السيرة أو بيانات الحساب.',
    aiQuestions: 'أسئلة جديدة بالذكاء الاصطناعي (3 أسئلة)',
    aiQuestionsNote: 'التفعيل يعني الموافقة على إرسال المسمى الوظيفي ونوع المقابلة فقط إلى Groq لتوليد الأسئلة.',
    localNote: 'التقييم المحلي يبحث عن المفاهيم الأساسية في الإجابة، وقد لا يفهم السياق كاملًا.',
    aiUnavailable: 'التقييم بالذكاء الاصطناعي غير مهيأ حاليًا؛ التقييم المحلي متاح.',
    language: 'لغة المقابلة', arabic: 'العربية', english: 'English',
    guest: 'تصفح الأسئلة متاح بدون حساب، أما التقييم وحفظ النتائج فيحتاجان تسجيل الدخول.', signIn: 'تسجيل الدخول أو إنشاء حساب',
    historyFull: 'وصل السجل إلى 100 نتيجة. حذف نتائج قديمة من السجل يسمح بحفظ تقييمات جديدة.',
    start: 'بدء المقابلة', starting: 'جارٍ تجهيز الأسئلة…', loading: 'جارٍ تحميل السجل…',
    summary: (kind: string, count: string, time: string) => `مقابلة ${kind} · ${count} · ${time}`,
    disclaimer: 'أسئلة تدريبية، ليست من بنك شركة، ولا تتنبأ بالتوظيف أو تثبت كفاءة.',
    today: 'اليوم', yesterday: 'أمس', daysAgo: (n: number) => n === 2 ? 'قبل يومين' : `قبل ${n} ${n <= 10 ? 'أيام' : 'يومًا'}`,
    lastValue: (score: number, when: string) => `${score} من 100 · ${when}`,
    end: 'إنهاء المقابلة', interviewTitle: (kind: string, title: string) => `مقابلة ${kind} · ${title}`,
    progress: (i: number, n: number) => `سؤال ${i} من ${n}`,
    greeting: (title: string, n: string) => `أهلًا بك. هذه مقابلة تدريبية لمسار ${title}، عدد أسئلتها ${n}. الأفضل أن تكون الإجابة من تجربة حقيقية، أو مثالًا افتراضيًا مع توضيح ذلك.`,
    technicalTag: 'سؤال تقني', behavioralTag: 'سؤال سلوكي', hint: 'تلميح', hideHint: 'إخفاء التلميح', hintTitle: 'أفكار قد تساعد',
    skip: 'تخطي السؤال', skipped: 'تم تخطي السؤال', answer: 'الإجابة',
    placeholder: 'الإجابة هنا… مثال حقيقي، أو افتراضي مع توضيح ذلك.', chars: (n: number) => `${n} حرف`,
    send: 'إرسال الإجابة', evaluating: 'جارٍ تقييم الإجابة…', missing: 'ناقص:', complete: 'غطّت الإجابة المفاهيم الأساسية', feedback: 'الملاحظات',
    retry: 'إعادة الإجابة', next: 'السؤال التالي', finish: 'عرض التقرير', signInToAnswer: 'تسجيل الدخول مطلوب لتقييم الإجابات وحفظها.',
    minChars: 'الإجابة تحتاج 10 أحرف على الأقل.', maxChars: 'الحد الأقصى للإجابة 6000 حرف.',
    toChat: 'المقابلة', toReport: 'التقرير', continue: 'متابعة المقابلة',
    verdict: (score: number) => score >= 80 ? 'إجابة قوية' : score >= 60 ? 'جيدة، وينقصها القليل' : score >= 40 ? 'بداية جيدة، وتنقصها نقاط مهمة' : 'بحاجة إلى تدريب أكثر',
    conceptsTechnical: 'المفاهيم التي يتوقعها المقابل', conceptsBehavioral: 'عناصر الإجابة القوية', covered: 'ظهر في الإجابة', notCovered: 'لم يظهر بعد',
    strengths: 'نقاط قوة', improvements: 'للتطوير', notes: 'ملاحظات', yourAnswer: 'الإجابة', none: 'لا شيء بعد',
    guidance: 'تقييم إرشادي للتدريب، وليس حكمًا على الكفاءة أو التوظيف.', modeAi: 'تقييم بالذكاء الاصطناعي', modeLocal: 'تقييم محلي',
    reportMeta: (kind: string, n: string, minutes: number) => `انتهت المقابلة · ${kind} · ${n} · ${minutes} ${minutes <= 10 && minutes > 2 ? 'دقائق' : 'دقيقة'}`,
    outOf: 'من 100', headline: (score: number) => score >= 80 ? 'أداء قوي' : score >= 65 ? 'أداء جيد' : score >= 50 ? 'بداية جيدة، وفيه مجال للتحسن' : 'بحاجة إلى تدريب أكثر',
    vsLast: (d: number) => d > 0 ? `+${d} عن آخر مقابلة` : d < 0 ? `${d} عن آخر مقابلة` : 'نفس نتيجة آخر مقابلة',
    perQuestion: 'نتيجة كل سؤال', questionRow: (i: number, behavioral: boolean) => `${i} · ${behavioral ? 'سلوكي' : 'تقني'}`, skippedRow: 'تم تخطيه',
    best: 'أعلى نتيجة', weakest: 'أقل نتيجة', questionScore: (i: number, score: number) => `سؤال ${i} · ${score} من 100`,
    weakSkills: 'مهارات تحتاج تدريبًا', weakHint: 'الإضافة تبقى في هذه الصفحة، والمهارة تظهر في «خطتي».',
    weakWhy: (i: number, score: number) => `سؤال ${i}: ${score} من 100`, inPlan: '✓ في خطتي', addPlan: '+ لخطتي',
    addAria: (name: string) => `إضافة ${name} إلى الخطة`, removeAria: (name: string) => `إزالة ${name} من الخطة`,
    noWeak: 'لا توجد مهارة أقل من 70 في هذه المقابلة.', practiseWeak: (n: number) => `تدريب على الأسئلة الأضعف (${n})`,
    newInterview: 'مقابلة جديدة', noAnswers: 'لم تُقيَّم أي إجابة في هذه المقابلة.',
  },
  en: {
    back: 'Back', history: 'History', setupTitle: 'Practice interview', setupSubtitle: 'One question at a time, with feedback after each answer',
    lastPractice: 'Last practice', goal: 'Goal 70+', path: 'Path', change: 'Change', hidePaths: 'Hide',
    pathHint: 'Technical questions are specific to this job title', noPath: 'No path is set. The job title decides the technical questions.', pickPathFirst: 'Choose a path first, then start the interview.', search: 'Search job titles', noPaths: 'No matching results.',
    type: 'Interview type', count: 'Number of questions', notAvailable: 'Not available here',
    kinds: { technical: ['Technical', 'Path concepts, tools and problem solving'], behavioral: ['Behavioral', 'Past situations and teamwork'], mixed: ['Mixed', 'Like a real interview: both together'] },
    questionsCount: (n: number) => n === 1 ? '1 question' : `${n} questions`, minutes: (n: number) => `~${n} min`,
    evaluation: 'Evaluation and questions', aiEval: 'More precise AI evaluation',
    aiEvalNote: 'Turning this on means agreeing to send only the answer, the question and its concepts to Groq — never your CV or account details.',
    aiQuestions: 'New AI-generated questions (3 questions)',
    aiQuestionsNote: 'Turning this on means agreeing to send only the job title and interview type to Groq to generate questions.',
    localNote: 'Local evaluation looks for the key concepts in an answer and may miss context.',
    aiUnavailable: 'AI evaluation is not configured right now; local evaluation is available.',
    language: 'Interview language', arabic: 'العربية', english: 'English',
    guest: 'Questions can be explored without an account; evaluation and saved results need sign-in.', signIn: 'Sign in or create an account',
    historyFull: 'History has reached 100 results. Deleting older results from history allows new evaluations to be saved.',
    start: 'Start interview', starting: 'Preparing questions…', loading: 'Loading history…',
    summary: (kind: string, count: string, time: string) => `${kind} interview · ${count} · ${time}`,
    disclaimer: 'Practice questions — not company interview questions, hiring predictions, or proof of competency.',
    today: 'today', yesterday: 'yesterday', daysAgo: (n: number) => `${n} days ago`,
    lastValue: (score: number, when: string) => `${score}/100 · ${when}`,
    end: 'End interview', interviewTitle: (kind: string, title: string) => `${kind} interview · ${title}`,
    progress: (i: number, n: number) => `Question ${i} of ${n}`,
    greeting: (title: string, n: string) => `Welcome. This is a practice interview for ${title} with ${n}. Real examples work best; say so when an example is hypothetical.`,
    technicalTag: 'Technical question', behavioralTag: 'Behavioral question', hint: 'Hint', hideHint: 'Hide hint', hintTitle: 'Ideas that may help',
    skip: 'Skip question', skipped: 'Question skipped', answer: 'Your answer',
    placeholder: 'Answer here… a real example, or a hypothetical one stated as such.', chars: (n: number) => `${n} characters`,
    send: 'Send answer', evaluating: 'Evaluating the answer…', missing: 'Missing:', complete: 'The answer covered the key concepts', feedback: 'Feedback',
    retry: 'Answer again', next: 'Next question', finish: 'See report', signInToAnswer: 'Sign in to evaluate and save answers.',
    minChars: 'An answer needs at least 10 characters.', maxChars: 'Answers are limited to 6000 characters.',
    toChat: 'Interview', toReport: 'Report', continue: 'Continue interview',
    verdict: (score: number) => score >= 80 ? 'Strong answer' : score >= 60 ? 'Good, missing a little' : score >= 40 ? 'A good start, missing key points' : 'Needs more practice',
    conceptsTechnical: 'Concepts an interviewer expects', conceptsBehavioral: 'Parts of a strong answer', covered: 'In the answer', notCovered: 'Not mentioned yet',
    strengths: 'Strengths', improvements: 'To improve', notes: 'Feedback', yourAnswer: 'The answer', none: 'Nothing yet',
    guidance: 'Practice guidance, not a judgment of competence or hiring.', modeAi: 'AI evaluation', modeLocal: 'Local evaluation',
    reportMeta: (kind: string, n: string, minutes: number) => `Interview finished · ${kind} · ${n} · ${minutes} min`,
    outOf: 'of 100', headline: (score: number) => score >= 80 ? 'Strong performance' : score >= 65 ? 'Good performance' : score >= 50 ? 'A good start, with room to improve' : 'Needs more practice',
    vsLast: (d: number) => d > 0 ? `+${d} vs last interview` : d < 0 ? `${d} vs last interview` : 'Same as last interview',
    perQuestion: 'Score per question', questionRow: (i: number, behavioral: boolean) => `${i} · ${behavioral ? 'Behavioral' : 'Technical'}`, skippedRow: 'Skipped',
    best: 'Best answer', weakest: 'Weakest answer', questionScore: (i: number, score: number) => `Question ${i} · ${score}/100`,
    weakSkills: 'Skills to practise', weakHint: 'Adding keeps this page open; the skill appears in My Plan.',
    weakWhy: (i: number, score: number) => `Question ${i}: ${score}/100`, inPlan: '✓ In my plan', addPlan: '+ My plan',
    addAria: (name: string) => `Add ${name} to my plan`, removeAria: (name: string) => `Remove ${name} from my plan`,
    noWeak: 'No skill scored under 70 in this interview.', practiseWeak: (n: number) => `Practise the weakest questions (${n})`,
    newInterview: 'New interview', noAnswers: 'No answers were evaluated in this interview.',
  },
};

// Questions for a new interview. `offset` rotates the order so repeated interviews start differently.
function pickQuestions(pool: InterviewQuestion[], kind: InterviewKind, count: number, offset: number) {
  const rotate = (items: InterviewQuestion[]) => items.length ? items.map((_, i) => items[(i + offset) % items.length]) : items;
  const technical = rotate(pool.filter(item => item.type !== 'behavioral'));
  const behavioral = rotate(pool.filter(item => item.type === 'behavioral'));
  if (kind === 'technical') return technical.slice(0, count);
  if (kind === 'behavioral') return behavioral.slice(0, count);
  const picked: InterviewQuestion[] = [];
  for (let i = 0; picked.length < count && (i < technical.length || i < behavioral.length); i++) {
    if (behavioral[i]) picked.push(behavioral[i]);
    if (picked.length < count && technical[i]) picked.push(technical[i]);
  }
  return picked;
}

export default function InterviewScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ careerId?: string | string[]; id?: string | string[]; language?: string }>();
  const preferences = useAppPreferences();
  const routeParam = Array.isArray(params.careerId) ? params.careerId[0] : params.careerId
    ?? (Array.isArray(params.id) ? params.id[0] : params.id) ?? '';
  const profileState = usePersonalProfile();
  const [language, setLanguage] = useState<Language>(() => params.language === 'en' ? 'en' : params.language === 'ar' ? 'ar' : preferences.language);
  const [selectedPathOverride, setSelectedPathOverride] = useState(() => initialPathId(routeParam, null));
  const [touchedRole, setTouchedRole] = useState(false);
  const [rolePickerOpen, setRolePickerOpen] = useState(false);
  const [roleSearch, setRoleSearch] = useState('');
  const [kind, setKind] = useState<InterviewKind>('mixed');
  const [count, setCount] = useState<number>(5);
  const [aiEvaluation, setAiEvaluation] = useState(false);
  const [aiQuestions, setAiQuestions] = useState(false);
  const [stage, setStage] = useState<Stage>('setup');
  const [session, setSession] = useState<Session | null>(null);
  const [draft, setDraft] = useState('');
  const [hintOpen, setHintOpen] = useState(false);
  const [feedbackId, setFeedbackId] = useState('');
  const [feedbackFrom, setFeedbackFrom] = useState<'chat' | 'report'>('chat');
  const [now, setNow] = useState(() => Date.now());
  const transcript = useRef<{ scrollToEnd?: (options: { animated: boolean }) => void } | null>(null);

  const selectedPathId = !touchedRole && profileState.ready ? initialPathId(routeParam, profileState.personal?.careerGoal) : selectedPathOverride;
  const path = jobPaths.find(item => item.id === selectedPathId) ?? null;
  const careerId = path ? resolveBaseCareerId(path.id) : '';
  // Titles in one family (SOC analyst, penetration tester…) each get their own technical questions.
  const role = path ? marketTemplateFor(path.id)?.name ?? null : null;
  const interview = useInterview(careerId, language, role);
  const learning = useLearningPlan();
  const t = copy[language];
  const en = language === 'en';
  const align = en ? 'left' as const : 'right' as const;
  const row = en ? 'row' as const : 'row-reverse' as const;
  const startSide = en ? 'flex-start' as const : 'flex-end' as const;
  const endSide = en ? 'flex-end' as const : 'flex-start' as const;
  const pathTitle = path ? en ? path.title : pathCareerTitle(path.id) : '';
  const pickerOpen = rolePickerOpen || !path;
  const kindName = (value: InterviewKind) => t.kinds[value][0];

  const curated = interviewQuestions(careerId, language, role);
  const poolSize = (value: InterviewKind) => aiQuestions ? (value === 'mixed' ? 0 : 3)
    : value === 'technical' ? curated.filter(item => item.type !== 'behavioral').length
      : value === 'behavioral' ? curated.filter(item => item.type === 'behavioral').length : curated.length;
  const countAvailable = (value: number) => aiQuestions ? value === 3 : value <= poolSize(kind);
  const effectiveCount = aiQuestions ? 3 : Math.min(count, poolSize(kind));
  const sessions = useMemo(() => groupInterviewSessions(interview.history), [interview.history]);
  const historyFull = interview.history.length >= 100;
  const aiReady = interview.signedIn && interview.aiConfigured;
  const visiblePaths = useMemo(() => {
    const query = roleSearch.trim().toLocaleLowerCase();
    return query ? jobPaths.filter(item => item.title.toLocaleLowerCase().includes(query) || pathCareerTitle(item.id).includes(query)) : jobPaths;
  }, [roleSearch]);

  useEffect(() => {
    if (stage !== 'chat') return undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [stage]);

  const current = session ? session.questions[session.index] : undefined;
  const currentEntry = current && session ? session.entries[current.id] : undefined;
  const answered = session ? session.questions.filter(item => session.entries[item.id]?.result) : [];

  function relativeDay(iso: string) {
    const days = Math.max(0, Math.floor((now - Date.parse(iso)) / 86400000));
    return days === 0 ? t.today : days === 1 ? t.yesterday : t.daysAgo(days);
  }
  function clock(ms: number) {
    const total = Math.max(0, Math.floor(ms / 1000));
    return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
  }
  function skillName(id: string | undefined) {
    const skill = id ? marketSkills.get(id) : undefined;
    return skill ? (en ? skill.en : skill.ar) : '';
  }

  function choosePath(item: JobPath) {
    if (interview.busy) return;
    setTouchedRole(true); setSelectedPathOverride(item.id); setRolePickerOpen(false); setRoleSearch(''); setAiQuestions(false);
  }
  function chooseKind(value: InterviewKind) {
    setKind(value);
    const size = poolSize(value);
    if (!aiQuestions && count > size) setCount(COUNTS.filter(option => option <= size).at(-1) ?? 3);
  }
  function toggleAiQuestions() {
    const next = !aiQuestions;
    setAiQuestions(next);
    if (next && kind === 'mixed') setKind('technical');
  }

  function begin(questions: InterviewQuestion[], sessionKind: InterviewKind) {
    if (!questions.length) return;
    const startedAt = currentTimestamp();
    setSession({ questions, index: 0, entries: {}, kind: sessionKind, startedAt, finishedAt: null });
    setDraft(''); setHintOpen(false); setFeedbackId(''); setNow(startedAt); setStage('chat');
  }
  async function startInterview() {
    if (interview.busy) return;
    if (aiQuestions && aiReady) {
      const generated = await interview.generate(kind === 'behavioral' ? 'behavioral' : 'technical', true);
      if (generated) begin(generated.map(item => ({ ...item, type: item.type ?? (kind === 'behavioral' ? 'behavioral' : 'technical') })), kind);
      return;
    }
    begin(pickQuestions(curated, kind, effectiveCount, interview.history.length), kind);
  }
  async function sendAnswer() {
    if (!current || interview.busy || !interview.signedIn || historyFull) return;
    const text = draft.trim();
    if (text.length < 10 || draft.length > 6000) return;
    const useAi = aiReady && aiEvaluation;
    const result = await interview.submit(current.id, text, useAi, useAi);
    if (!result) return;
    setSession(value => value && { ...value, entries: { ...value.entries, [current.id]: { result } } });
    setDraft(''); setHintOpen(false);
  }
  function finish() {
    setSession(value => value && { ...value, finishedAt: value.finishedAt ?? Date.now() });
    setStage('report');
  }
  function advance() {
    if (!session) return;
    if (session.index >= session.questions.length - 1) { finish(); return; }
    setSession({ ...session, index: session.index + 1 });
    setDraft(''); setHintOpen(false);
  }
  function skip() {
    if (!session || !current || interview.busy) return;
    const entries = { ...session.entries, [current.id]: { skipped: true } };
    if (session.index >= session.questions.length - 1) { setSession({ ...session, entries, finishedAt: session.finishedAt ?? Date.now() }); setStage('report'); return; }
    setSession({ ...session, entries, index: session.index + 1 });
    setDraft(''); setHintOpen(false);
  }
  function retryCurrent() {
    if (!session || !current) return;
    const previous = session.entries[current.id]?.result?.answer ?? '';
    const entries = { ...session.entries };
    delete entries[current.id];
    setSession({ ...session, entries });
    setDraft(previous); setStage('chat');
  }
  function endInterview() {
    if (interview.busy) return;
    if (answered.length) finish(); else { setSession(null); setStage('setup'); }
  }
  function openFeedback(id: string, from: 'chat' | 'report') { setFeedbackId(id); setFeedbackFrom(from); setStage('feedback'); }
  function openSignIn() { router.push({ pathname: '/account', params: { mode: 'login', redirect: '/interview' } }); }

  // ——— Setup ———
  function renderSetup() {
    const last = sessions[0];
    const kinds: InterviewKind[] = ['technical', 'behavioral', 'mixed'];
    return <SafeAreaView edges={['top', 'left', 'right']} style={ui.screen}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={ui.content}>
        <View style={[styles.topRow, { flexDirection: row }]}>
          <Pressable accessibilityRole="button" onPress={() => router.canGoBack() ? router.back() : router.replace('/home')}><Text style={[ui.link, { textAlign: align }]}>{t.back}</Text></Pressable>
          <Pressable accessibilityRole="button" onPress={() => router.push('/interview-history' as never)}><Text style={[ui.link, styles.strongLink]}>{t.history}</Text></Pressable>
        </View>

        <View style={styles.hero}>
          <View style={[styles.heroTop, { flexDirection: row }]}>
            <View style={styles.heroIcon}><Text style={styles.heroGlyph}>?</Text></View>
            <View style={styles.flex}>
              <Text style={[styles.heroTitle, { textAlign: align }]}>{t.setupTitle}</Text>
              <Text style={[styles.heroText, { textAlign: align }]}>{t.setupSubtitle}</Text>
            </View>
          </View>
          {last ? <View style={[styles.lastRow, { flexDirection: row }]}>
            <Text style={styles.lastLabel}>{t.lastPractice}</Text>
            <Text style={[styles.lastValue, { textAlign: align }]}>{t.lastValue(last.score, relativeDay(last.endedAt))}</Text>
            <Text style={styles.lastGoal}>{t.goal}</Text>
          </View> : null}
        </View>

        <View style={ui.card}>
          <View style={[styles.spaceRow, { flexDirection: row }]}>
            <Text style={[styles.sectionTitle, { textAlign: align }]}>{t.path}</Text>
            {path ? <Pressable accessibilityRole="button" accessibilityState={{ expanded: rolePickerOpen }} disabled={interview.busy} onPress={() => setRolePickerOpen(value => !value)}><Text style={styles.smallLink}>{rolePickerOpen ? t.hidePaths : t.change}</Text></Pressable> : null}
          </View>
          {path ? <View style={[styles.pathBox, { flexDirection: row }]}>
            <View style={styles.pathIcon}><Text style={styles.pathGlyph}>✦</Text></View>
            <View style={styles.flex}>
              <Text style={[styles.pathTitle, { textAlign: align }]}>{pathTitle}</Text>
              <Text style={[styles.pathHint, { textAlign: align }]}>{t.pathHint}</Text>
            </View>
          </View> : <Text style={[styles.optionText, { textAlign: align }]}>{t.noPath}</Text>}
          {pickerOpen ? <>
            <TextInput accessibilityLabel={t.search} value={roleSearch} onChangeText={setRoleSearch} placeholder={t.search} placeholderTextColor={colors.muted} style={[ui.input, { textAlign: align }]} />
            <ScrollView style={styles.pathList} nestedScrollEnabled keyboardShouldPersistTaps="handled">
              {visiblePaths.length ? visiblePaths.map(item => <Pressable key={item.id} accessibilityRole="button" accessibilityState={{ selected: item.id === path?.id }} onPress={() => choosePath(item)} style={[styles.pathOption, item.id === path?.id && styles.pathOptionActive]}>
                <Text style={[styles.pathOptionText, { textAlign: align }]}>{en ? item.title : pathCareerTitle(item.id)}</Text>
              </Pressable>) : <Text style={[ui.note, { textAlign: align }]}>{t.noPaths}</Text>}
            </ScrollView>
          </> : null}
        </View>

        <Text style={[styles.sectionTitle, { textAlign: align }]}>{t.type}</Text>
        <View accessibilityRole="radiogroup" style={styles.stack}>
          {kinds.map(value => {
            const selected = kind === value;
            const disabled = aiQuestions && value === 'mixed';
            return <Pressable key={value} accessibilityRole="radio" accessibilityState={{ checked: selected, disabled }} disabled={disabled} onPress={() => chooseKind(value)} style={[styles.option, { flexDirection: row }, selected && styles.optionActive, disabled && styles.disabled]}>
              <View style={[styles.radio, selected && styles.radioActive]} />
              <View style={styles.flex}>
                <Text style={[styles.optionTitle, { textAlign: align }]}>{t.kinds[value][0]}</Text>
                <Text style={[styles.optionText, { textAlign: align }]}>{disabled ? t.notAvailable : t.kinds[value][1]}</Text>
              </View>
            </Pressable>;
          })}
        </View>

        <Text style={[styles.sectionTitle, { textAlign: align }]}>{t.count}</Text>
        <View accessibilityRole="radiogroup" style={[styles.countRow, { flexDirection: row }]}>
          {COUNTS.map(value => {
            const available = countAvailable(value);
            const selected = available && value === effectiveCount;
            return <Pressable key={value} accessibilityRole="radio" accessibilityLabel={`${t.questionsCount(value)}${available ? '' : ` · ${t.notAvailable}`}`} accessibilityState={{ checked: selected, disabled: !available }} disabled={!available} onPress={() => setCount(value)} style={[styles.countOption, selected && styles.countActive, !available && styles.disabled]}>
              <Text style={[styles.countTitle, selected && styles.countTitleActive]}>{t.questionsCount(value)}</Text>
              <Text style={[styles.countText, selected && styles.countTextActive]}>{t.minutes(MINUTES[value])}</Text>
            </Pressable>;
          })}
        </View>

        <View style={ui.card}>
          <Text style={[styles.sectionTitle, { textAlign: align }]}>{t.evaluation}</Text>
          {aiReady ? <>
            <Pressable accessibilityRole="switch" accessibilityLabel={t.aiEval} accessibilityState={{ checked: aiEvaluation }} onPress={() => setAiEvaluation(value => !value)} style={[styles.switchRow, { flexDirection: row }]}>
              <View style={styles.flex}><Text style={[styles.optionTitle, { textAlign: align }]}>{t.aiEval}</Text><Text style={[styles.optionText, { textAlign: align }]}>{t.aiEvalNote}</Text></View>
              <View style={[styles.switchTrack, aiEvaluation && styles.switchOn, { alignItems: aiEvaluation === en ? 'flex-end' : 'flex-start' }]}><View style={styles.switchThumb} /></View>
            </Pressable>
            <Pressable accessibilityRole="switch" accessibilityLabel={t.aiQuestions} accessibilityState={{ checked: aiQuestions }} onPress={toggleAiQuestions} style={[styles.switchRow, { flexDirection: row }]}>
              <View style={styles.flex}><Text style={[styles.optionTitle, { textAlign: align }]}>{t.aiQuestions}</Text><Text style={[styles.optionText, { textAlign: align }]}>{t.aiQuestionsNote}</Text></View>
              <View style={[styles.switchTrack, aiQuestions && styles.switchOn, { alignItems: aiQuestions === en ? 'flex-end' : 'flex-start' }]}><View style={styles.switchThumb} /></View>
            </Pressable>
          </> : interview.signedIn ? <Text style={[ui.note, { textAlign: align }]}>{t.aiUnavailable}</Text> : null}
          {!aiEvaluation || !aiReady ? <Text style={[styles.noteBox, { textAlign: align }]}>{t.localNote}</Text> : null}
          <View style={[styles.spaceRow, { flexDirection: row }]}>
            <Text style={[styles.optionTitle, { textAlign: align }]}>{t.language}</Text>
            <View style={[styles.languageSwitch, { flexDirection: row }]}>
              {(['ar', 'en'] as const).map(option => <Pressable key={option} accessibilityRole="button" accessibilityState={{ selected: language === option }} disabled={interview.busy} onPress={() => { if (language !== option) { setLanguage(option); setAiQuestions(false); } }} style={[styles.languageButton, language === option && styles.languageActive]}>
                <Text style={[styles.languageText, language === option && styles.languageTextActive]}>{option === 'ar' ? t.arabic : t.english}</Text>
              </Pressable>)}
            </View>
          </View>
        </View>

        {!interview.signedIn ? <View style={styles.infoBox}>
          <Text style={[ui.text, { textAlign: align }]}>{t.guest}</Text>
          <Pressable accessibilityRole="button" onPress={openSignIn}><Text style={[ui.link, styles.strongLink, { textAlign: align }]}>{t.signIn}</Text></Pressable>
        </View> : null}
        {historyFull ? <View style={styles.warningBox}>
          <Text style={[ui.text, { textAlign: align }]}>{t.historyFull}</Text>
          <Pressable accessibilityRole="button" onPress={() => router.push('/interview-history' as never)}><Text style={[ui.link, { textAlign: align }]}>{t.history}</Text></Pressable>
        </View> : null}
        {interview.error ? <Text accessibilityRole="alert" style={[styles.error, { textAlign: align }]}>{interview.error}</Text> : null}

        <Pressable accessibilityRole="button" disabled={interview.busy || effectiveCount === 0 || !path} onPress={() => void startInterview()} style={[ui.button, (interview.busy || effectiveCount === 0 || !path) && ui.pressed]}>
          <Text style={ui.buttonText}>{interview.busy ? t.starting : t.start}</Text>
        </Pressable>
        <Text style={[ui.note, styles.center]}>{path ? t.summary(kindName(kind), t.questionsCount(effectiveCount), t.minutes(MINUTES[effectiveCount] ?? effectiveCount * 3)) : t.pickPathFirst}</Text>
        <Text style={[ui.note, { textAlign: align }]}>{t.disclaimer}</Text>
        <CloudCard language={language} />
      </ScrollView>
    </SafeAreaView>;
  }

  // ——— Chat ———
  function interviewerBubble(key: string, children: ReactNode, tag?: string) {
    return <View key={key} style={[styles.bubbleRow, { flexDirection: row, alignSelf: startSide }]}>
      <View style={styles.avatar}><Text style={styles.avatarGlyph}>م</Text></View>
      <View style={styles.interviewerBubble}>
        {tag ? <Text style={[styles.bubbleTag, { textAlign: align }]}>{tag}</Text> : null}
        <Text style={[styles.bubbleText, { textAlign: align }]}>{children}</Text>
      </View>
    </View>;
  }
  function scoreChip(question: InterviewQuestion, result: InterviewResult) {
    const missing = result.mode === 'local' ? result.improvements[0] : undefined;
    return <Pressable key={`${question.id}-chip`} accessibilityRole="button" accessibilityLabel={`${t.feedback}: ${result.score}`} onPress={() => openFeedback(question.id, 'chat')} style={[styles.chip, { flexDirection: row, alignSelf: endSide }]}>
      <Text style={styles.chipScore}>{result.score}</Text>
      <Text style={styles.chipText}>{missing ? `${t.missing} ${missing}` : result.improvements.length ? result.improvements[0] : t.complete}</Text>
      <Text style={styles.chipLink}>{t.feedback}</Text>
    </Pressable>;
  }
  function renderChat() {
    if (!session) return null;
    const n = session.questions.length;
    const done = !!currentEntry?.result;
    const last = session.index >= n - 1;
    const tooShort = draft.trim().length < 10;
    const tooLong = draft.length > 6000;
    return <SafeAreaView edges={['top', 'left', 'right']} style={ui.screen}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.chatHeader}>
          <View style={[styles.headerRow, { flexDirection: row }]}>
            <Pressable accessibilityRole="button" accessibilityLabel={t.end} onPress={endInterview} style={styles.closeButton}><Text style={styles.closeGlyph}>×</Text></Pressable>
            <View style={styles.flex}>
              <Text numberOfLines={1} style={[styles.chatTitle, { textAlign: align }]}>{t.interviewTitle(kindName(session.kind), pathTitle)}</Text>
              <Text style={[styles.chatMeta, { textAlign: align }]}>{t.progress(session.index + 1, n)}</Text>
            </View>
            <Text style={styles.timer}>{clock(now - session.startedAt)}</Text>
          </View>
          <View style={[styles.progressRow, { flexDirection: row }]}>
            {session.questions.map((item, i) => <View key={item.id} style={[styles.progressPart, (i < session.index || (i === session.index && done)) && styles.progressDone, i === session.index && !done && styles.progressNow]} />)}
          </View>
        </View>

        <ScrollView ref={transcript as never} onContentSizeChange={() => transcript.current?.scrollToEnd?.({ animated: true })} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.transcript}>
          {interviewerBubble('greeting', t.greeting(pathTitle, t.questionsCount(n)))}
          {session.questions.slice(0, session.index + 1).map((question, i) => {
            const entry = session.entries[question.id];
            const behavioral = question.type === 'behavioral';
            const skill = skillName(question.skill);
            const tag = `${behavioral ? t.behavioralTag : t.technicalTag}${skill ? ` · ${skill}` : ''}`;
            return <View key={question.id} style={styles.turn}>
              {interviewerBubble(`${question.id}-q`, question.prompt, tag)}
              {i === session.index && hintOpen && !entry ? <View style={[styles.hintBubble, { alignSelf: startSide }]}>
                <Text style={[styles.hintTitle, { textAlign: align }]}>{t.hintTitle}</Text>
                <Text style={[styles.hintText, { textAlign: align }]}>{question.concepts.join(' · ')}</Text>
              </View> : null}
              {entry?.result ? <>
                <View style={[styles.userBubble, { alignSelf: endSide }]}><Text style={[styles.userText, { textAlign: align }]}>{entry.result.answer}</Text></View>
                {scoreChip(question, entry.result)}
              </> : null}
              {entry?.skipped ? <Text style={[styles.skippedText, { alignSelf: endSide }]}>{t.skipped}</Text> : null}
            </View>;
          })}
          {interview.busy ? <View style={[styles.typing, { flexDirection: row, alignSelf: startSide }]}><View style={styles.avatar}><Text style={styles.avatarGlyph}>…</Text></View><Text style={styles.chatMeta}>{t.evaluating}</Text></View> : null}
          {interview.error ? <Text accessibilityRole="alert" style={[styles.error, { textAlign: align }]}>{interview.error}</Text> : null}
        </ScrollView>

        {done ? <View style={[styles.footer, styles.footerRow, { flexDirection: row }]}>
          <Pressable accessibilityRole="button" disabled={interview.busy} onPress={retryCurrent} style={[styles.secondaryButton, styles.flex]}><Text style={styles.secondaryText}>{t.retry}</Text></Pressable>
          <Pressable accessibilityRole="button" disabled={interview.busy} onPress={advance} style={[ui.button, styles.flex]}><Text style={ui.buttonText}>{last ? t.finish : t.next}</Text></Pressable>
        </View> : !interview.signedIn ? <View style={styles.footer}>
          <Text style={[ui.text, { textAlign: align }]}>{t.signInToAnswer}</Text>
          <View style={[styles.footerRow, { flexDirection: row }]}>
            <Pressable accessibilityRole="button" onPress={openSignIn} style={[ui.button, styles.flex]}><Text style={ui.buttonText}>{t.signIn}</Text></Pressable>
            <Pressable accessibilityRole="button" onPress={skip} style={[styles.secondaryButton, styles.flex]}><Text style={styles.secondaryText}>{last ? t.finish : t.next}</Text></Pressable>
          </View>
        </View> : <View style={styles.footer}>
          <View style={[styles.toolRow, { flexDirection: row }]}>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: hintOpen }} onPress={() => setHintOpen(value => !value)} style={styles.tool}><Text style={[styles.toolText, styles.hintToolText]}>{hintOpen ? t.hideHint : t.hint}</Text></Pressable>
            <Pressable accessibilityRole="button" disabled={interview.busy} onPress={skip} style={styles.tool}><Text style={styles.toolText}>{t.skip}</Text></Pressable>
          </View>
          {historyFull ? <Text style={[styles.error, { textAlign: align }]}>{t.historyFull}</Text> : null}
          <View style={[styles.composer, { flexDirection: row }]}>
            <View style={styles.flex}>
              <TextInput accessibilityLabel={t.answer} value={draft} onChangeText={setDraft} multiline editable={!interview.busy} placeholder={t.placeholder} placeholderTextColor={colors.muted}
                style={[styles.input, { textAlign: align, writingDirection: en ? 'ltr' : 'rtl' }]} />
              <Text style={[styles.counter, tooLong && styles.counterError, { textAlign: en ? 'right' : 'left' }]}>{tooLong ? t.maxChars : draft.length > 0 && tooShort ? t.minChars : t.chars(draft.length)}</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel={t.send} disabled={interview.busy || tooShort || tooLong || historyFull} onPress={() => void sendAnswer()} style={[styles.sendButton, (interview.busy || tooShort || tooLong || historyFull) && styles.sendDisabled]}>
              <Text style={styles.sendGlyph}>{en ? '→' : '←'}</Text>
            </Pressable>
          </View>
        </View>}
      </KeyboardAvoidingView>
    </SafeAreaView>;
  }

  // ——— Feedback for one answer ———
  function renderFeedback() {
    const question = session?.questions.find(item => item.id === feedbackId);
    const result = question && session?.entries[question.id]?.result;
    if (!session || !question || !result) return null;
    const behavioral = question.type === 'behavioral';
    const isCurrent = current?.id === question.id && stage === 'feedback' && feedbackFrom === 'chat';
    const covered = new Set(result.strengths);
    return <SafeAreaView edges={['top', 'left', 'right']} style={ui.screen}>
      <ScrollView contentContainerStyle={ui.content}>
        <Pressable accessibilityRole="button" onPress={() => setStage(feedbackFrom)}><Text style={[ui.link, { textAlign: align }]}>{feedbackFrom === 'chat' ? t.toChat : t.toReport}</Text></Pressable>
        <View style={[ui.card, { flexDirection: row, alignItems: 'center' }]}>
          <View style={[styles.ring, result.score < PASS_SCORE && styles.ringLow]}><Text style={styles.ringScore}>{result.score}</Text></View>
          <View style={styles.flex}>
            <Text style={[styles.verdict, { textAlign: align }]}>{t.verdict(result.score)}</Text>
            <Text style={[ui.note, { textAlign: align }]}>{question.prompt}</Text>
          </View>
        </View>
        {result.mode === 'local' ? <View style={ui.card}>
          <Text style={[styles.sectionTitle, { textAlign: align }]}>{behavioral ? t.conceptsBehavioral : t.conceptsTechnical}</Text>
          {question.concepts.map(concept => {
            const ok = covered.has(concept);
            return <View key={concept} style={[styles.checkRow, { flexDirection: row }]}>
              <View style={[styles.checkDot, ok ? styles.checkOk : styles.checkMissing]}>{ok ? <Text style={styles.checkGlyph}>✓</Text> : null}</View>
              <View style={styles.flex}>
                <Text style={[styles.optionTitle, { textAlign: align }]}>{concept}</Text>
                <Text style={[styles.optionText, { textAlign: align }]}>{ok ? t.covered : t.notCovered}</Text>
              </View>
            </View>;
          })}
        </View> : <View style={[styles.pairRow, { flexDirection: row }]}>
          <View style={[styles.pairCard, styles.goodCard]}>
            <Text style={[styles.pairTitle, styles.goodTitle, { textAlign: align }]}>{t.strengths}</Text>
            {result.strengths.length ? result.strengths.map((item, i) => <Text key={`s${i}`} style={[styles.pairText, { textAlign: align }]}>• {item}</Text>) : <Text style={[styles.pairText, { textAlign: align }]}>{t.none}</Text>}
          </View>
          <View style={[styles.pairCard, styles.improveCard]}>
            <Text style={[styles.pairTitle, styles.improveTitle, { textAlign: align }]}>{t.improvements}</Text>
            {result.improvements.length ? result.improvements.map((item, i) => <Text key={`i${i}`} style={[styles.pairText, { textAlign: align }]}>• {item}</Text>) : <Text style={[styles.pairText, { textAlign: align }]}>{t.none}</Text>}
          </View>
        </View>}
        <View style={ui.card}>
          <Text style={[styles.sectionTitle, { textAlign: align }]}>{t.yourAnswer}</Text>
          <Text style={[ui.text, { textAlign: align, writingDirection: en ? 'ltr' : 'rtl' }]}>{result.answer}</Text>
          {result.mode === 'ai' ? <>
            <Text style={[styles.sectionTitle, { textAlign: align }]}>{t.notes}</Text>
            <Text style={[ui.text, { textAlign: align }]}>{result.feedback}</Text>
          </> : null}
        </View>
        <Text style={[ui.note, { textAlign: align }]}>{`${result.mode === 'ai' ? t.modeAi : t.modeLocal} · ${t.guidance}`}</Text>
        <View style={[styles.footerRow, { flexDirection: row }]}>
          {isCurrent ? <Pressable accessibilityRole="button" onPress={retryCurrent} style={[styles.secondaryButton, styles.flex]}><Text style={styles.secondaryText}>{t.retry}</Text></Pressable> : null}
          <Pressable accessibilityRole="button" onPress={() => setStage(feedbackFrom)} style={[ui.button, styles.flex]}><Text style={ui.buttonText}>{feedbackFrom === 'chat' ? t.continue : t.toReport}</Text></Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>;
  }

  // ——— Report ———
  function renderReport() {
    if (!session) return null;
    const results = answered.map(item => session.entries[item.id].result!);
    const score = averageScore(results);
    const minutes = Math.max(1, Math.round(((session.finishedAt ?? now) - session.startedAt) / 60000));
    const ids = new Set(results.map(item => item.id));
    const previous = sessions.find(item => !item.results.some(result => ids.has(result.id)) && Date.parse(item.endedAt) < session.startedAt);
    const scored = session.questions.map((question, i) => ({ question, i: i + 1, result: session.entries[question.id]?.result }));
    const ranked = scored.filter(item => item.result).sort((a, b) => b.result!.score - a.result!.score);
    const weakest = session.questions.filter(item => { const entry = session.entries[item.id]; return entry?.skipped || !entry || (entry.result && entry.result.score < PASS_SCORE); });
    const weakSkills = [...new Map(scored.filter(item => item.result && item.result.score < PASS_SCORE && item.question.skill && marketSkills.get(item.question.skill))
      .map(item => [item.question.skill!, item] as const)).values()];
    return <SafeAreaView edges={['top', 'left', 'right']} style={ui.screen}>
      <ScrollView contentContainerStyle={ui.content}>
        <Pressable accessibilityRole="button" onPress={() => { setSession(null); setStage('setup'); }}><Text style={[ui.link, { textAlign: align }]}>{t.setupTitle}</Text></Pressable>
        <View style={styles.hero}>
          <Text style={[styles.heroText, { textAlign: align }]}>{t.reportMeta(kindName(session.kind), t.questionsCount(session.questions.length), minutes)}</Text>
          {results.length ? <View style={[styles.heroTop, { flexDirection: row }]}>
            <View style={styles.bigRing}><Text style={styles.bigScore}>{score}</Text><Text style={styles.bigOutOf}>{t.outOf}</Text></View>
            <View style={styles.flex}>
              <Text style={[styles.heroTitle, { textAlign: align }]}>{t.headline(score)}</Text>
              {previous ? <Text style={[styles.deltaPill, { alignSelf: startSide }]}>{t.vsLast(score - previous.score)}</Text> : null}
            </View>
          </View> : <Text style={[styles.heroTitle, { textAlign: align }]}>{t.noAnswers}</Text>}
        </View>

        <View style={ui.card}>
          <Text style={[styles.sectionTitle, { textAlign: align }]}>{t.perQuestion}</Text>
          {scored.map(item => {
            const label = t.questionRow(item.i, item.question.type === 'behavioral');
            const content = <>
              <Text style={[styles.barLabel, { textAlign: align }]}>{label}</Text>
              {item.result ? <View style={[styles.barTrack, { flexDirection: row }]}><View style={[styles.barFill, { width: `${item.result.score}%` }, item.result.score < PASS_SCORE && styles.barLow]} /></View>
                : <Text style={[styles.optionText, styles.flex, { textAlign: align }]}>{t.skippedRow}</Text>}
              <Text style={styles.barScore}>{item.result ? item.result.score : '—'}</Text>
            </>;
            return item.result
              ? <Pressable key={item.question.id} accessibilityRole="button" accessibilityLabel={`${label}: ${item.result.score}`} onPress={() => openFeedback(item.question.id, 'report')} style={[styles.barRow, { flexDirection: row }]}>{content}</Pressable>
              : <View key={item.question.id} style={[styles.barRow, { flexDirection: row }]}>{content}</View>;
          })}
        </View>

        {ranked.length > 1 ? <View style={[styles.pairRow, { flexDirection: row }]}>
          <View style={[styles.pairCard, styles.goodCard]}>
            <Text style={[styles.pairTitle, styles.goodTitle, { textAlign: align }]}>{t.best}</Text>
            <Text style={[styles.pairText, { textAlign: align }]}>{t.questionScore(ranked[0].i, ranked[0].result!.score)}</Text>
            <Text numberOfLines={2} style={[styles.optionText, { textAlign: align }]}>{skillName(ranked[0].question.skill) || ranked[0].question.prompt}</Text>
          </View>
          <View style={[styles.pairCard, styles.improveCard]}>
            <Text style={[styles.pairTitle, styles.improveTitle, { textAlign: align }]}>{t.weakest}</Text>
            <Text style={[styles.pairText, { textAlign: align }]}>{t.questionScore(ranked.at(-1)!.i, ranked.at(-1)!.result!.score)}</Text>
            <Text numberOfLines={2} style={[styles.optionText, { textAlign: align }]}>{skillName(ranked.at(-1)!.question.skill) || ranked.at(-1)!.question.prompt}</Text>
          </View>
        </View> : null}

        {results.length ? <View style={ui.card}>
          <Text style={[styles.sectionTitle, { textAlign: align }]}>{t.weakSkills}</Text>
          {weakSkills.length ? <>
            <Text style={[ui.note, { textAlign: align }]}>{t.weakHint}</Text>
            {weakSkills.map(item => {
              const skill = marketSkills.get(item.question.skill!)!;
              const name = en ? skill.en : skill.ar;
              const planId = planSkillId(skill);
              const inPlan = !!planId && learning.plan.includes(planId);
              return <View key={skill.id} style={[styles.skillRow, { flexDirection: row }]}>
                <View style={styles.flex}>
                  <Text style={[styles.optionTitle, { textAlign: align }]}>{name}</Text>
                  <Text style={[styles.optionText, { textAlign: align }]}>{t.weakWhy(item.i, item.result!.score)}</Text>
                </View>
                {planId ? <Pressable accessibilityRole="button" accessibilityLabel={inPlan ? t.removeAria(name) : t.addAria(name)} disabled={!learning.ready || learning.busy} onPress={() => void learning.change(planId, !inPlan)} style={[styles.planButton, inPlan && styles.planButtonOn]}>
                  <Text style={styles.planButtonText}>{inPlan ? t.inPlan : t.addPlan}</Text>
                </Pressable> : null}
              </View>;
            })}
          </> : <Text style={[ui.note, { textAlign: align }]}>{t.noWeak}</Text>}
          {learning.error ? <Text style={[styles.error, { textAlign: align }]}>{learning.error}</Text> : null}
        </View> : null}

        {weakest.length ? <Pressable accessibilityRole="button" onPress={() => begin(weakest, session.kind)} style={ui.button}><Text style={ui.buttonText}>{t.practiseWeak(weakest.length)}</Text></Pressable> : null}
        <Pressable accessibilityRole="button" onPress={() => { setSession(null); setStage('setup'); }} style={ui.outline}><Text style={ui.outlineText}>{t.newInterview}</Text></Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.push('/interview-history' as never)}><Text style={[ui.link, styles.center]}>{t.history}</Text></Pressable>
        <Text style={[ui.note, { textAlign: align }]}>{t.guidance}</Text>
      </ScrollView>
    </SafeAreaView>;
  }

  if (stage === 'chat' && session) return renderChat();
  if (stage === 'feedback' && session) return renderFeedback() ?? renderChat();
  if (stage === 'report' && session) return renderReport();
  return renderSetup();
}

const styles = createAdaptiveStyles(() => ({
  flex: { flex: 1 },
  center: { textAlign: 'center' as const },
  topRow: { justifyContent: 'space-between' as const, alignItems: 'center' as const },
  strongLink: { fontWeight: '700' as const },
  hero: { backgroundColor: colors.contrastPanel, borderRadius: 22, padding: 18, gap: 14 },
  heroTop: { alignItems: 'center' as const, gap: 14 },
  heroIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(90,216,194,0.16)', alignItems: 'center' as const, justifyContent: 'center' as const },
  heroGlyph: { color: colors.contrastAccent, fontSize: 22, fontWeight: '700' as const },
  heroTitle: { color: colors.contrastOnPanel, fontSize: 20, lineHeight: 28, fontWeight: '700' as const },
  heroText: { color: colors.contrastOnPanel, opacity: 0.75, fontSize: 13, lineHeight: 20 },
  lastRow: { alignItems: 'center' as const, gap: 8, backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: 14, paddingVertical: 10, paddingHorizontal: 12 },
  lastLabel: { color: colors.contrastOnPanel, opacity: 0.75, fontSize: 12 },
  lastValue: { flex: 1, color: colors.contrastOnPanel, fontSize: 13, fontWeight: '600' as const },
  lastGoal: { color: colors.contrastAccent, fontSize: 12, fontWeight: '700' as const },
  spaceRow: { justifyContent: 'space-between' as const, alignItems: 'center' as const, gap: 10 },
  sectionTitle: { color: colors.navy, fontSize: 15, lineHeight: 22, fontWeight: '700' as const },
  smallLink: { color: colors.primary, fontSize: 13, fontWeight: '700' as const, paddingVertical: 6 },
  pathBox: { alignItems: 'center' as const, gap: 10, backgroundColor: colors.mint, borderRadius: 14, padding: 12 },
  pathIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center' as const, justifyContent: 'center' as const },
  pathGlyph: { color: colors.onPrimary, fontSize: 16 },
  pathTitle: { color: colors.ink, fontSize: 14, fontWeight: '700' as const },
  pathHint: { color: colors.primary, fontSize: 12, lineHeight: 18 },
  pathList: { maxHeight: 260 },
  pathOption: { minHeight: 44, justifyContent: 'center' as const, paddingHorizontal: 12, borderRadius: 12 },
  pathOptionActive: { backgroundColor: colors.mint },
  pathOptionText: { color: colors.ink, fontSize: 14 },
  stack: { gap: 8 },
  option: { alignItems: 'center' as const, gap: 10, minHeight: 60, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, paddingVertical: 10, paddingHorizontal: 14 },
  optionActive: { borderWidth: 2, borderColor: colors.primary, backgroundColor: colors.mint },
  disabled: { opacity: 0.45 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: colors.border },
  radioActive: { borderWidth: 6, borderColor: colors.primary, backgroundColor: colors.surface },
  optionTitle: { color: colors.ink, fontSize: 14, lineHeight: 21, fontWeight: '600' as const },
  optionText: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  countRow: { gap: 8 },
  countOption: { flex: 1, minHeight: 58, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center' as const, justifyContent: 'center' as const, gap: 2 },
  countActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  countTitle: { color: colors.ink, fontSize: 15, fontWeight: '700' as const },
  countTitleActive: { color: colors.onPrimary },
  countText: { color: colors.muted, fontSize: 11 },
  countTextActive: { color: colors.onPrimary, opacity: 0.85 },
  switchRow: { alignItems: 'center' as const, gap: 12, minHeight: 44 },
  switchTrack: { width: 46, height: 28, borderRadius: 14, backgroundColor: colors.track, padding: 3, justifyContent: 'center' as const },
  switchOn: { backgroundColor: colors.primary },
  switchThumb: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.surface },
  noteBox: { color: colors.muted, fontSize: 12, lineHeight: 19, backgroundColor: colors.soft, borderRadius: 10, padding: 10 },
  languageSwitch: { gap: 4, backgroundColor: colors.soft, borderRadius: 12, padding: 3 },
  languageButton: { minHeight: 34, paddingHorizontal: 12, borderRadius: 10, justifyContent: 'center' as const },
  languageActive: { backgroundColor: colors.surface },
  languageText: { color: colors.muted, fontSize: 13, fontWeight: '600' as const },
  languageTextActive: { color: colors.navy, fontWeight: '700' as const },
  infoBox: { backgroundColor: colors.mint, borderRadius: 16, padding: 14, gap: 2 },
  warningBox: { backgroundColor: colors.warningSurface, borderWidth: 1, borderColor: colors.warningBorder, borderRadius: 16, padding: 14, gap: 2 },
  error: { color: colors.error, fontSize: 13, lineHeight: 20 },
  chatHeader: { backgroundColor: colors.surface, borderBottomWidth: 1, borderColor: colors.border, paddingHorizontal: 18, paddingTop: 12, paddingBottom: 12, gap: 10 },
  headerRow: { alignItems: 'center' as const, gap: 10 },
  closeButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.soft, alignItems: 'center' as const, justifyContent: 'center' as const },
  closeGlyph: { color: colors.ink, fontSize: 22, lineHeight: 24 },
  chatTitle: { color: colors.navy, fontSize: 15, fontWeight: '700' as const },
  chatMeta: { color: colors.muted, fontSize: 12 },
  timer: { color: colors.primary, fontSize: 13, fontWeight: '600' as const, backgroundColor: colors.mint, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4, overflow: 'hidden' as const },
  progressRow: { gap: 4 },
  progressPart: { flex: 1, height: 5, borderRadius: 3, backgroundColor: colors.border },
  progressDone: { backgroundColor: colors.primary },
  progressNow: { backgroundColor: colors.contrastAccent },
  transcript: { paddingHorizontal: 14, paddingVertical: 16, gap: 12, width: '100%', maxWidth: 560, alignSelf: 'center' as const },
  turn: { gap: 12 },
  bubbleRow: { alignItems: 'flex-end' as const, gap: 8, maxWidth: '92%' },
  avatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.contrastPanel, alignItems: 'center' as const, justifyContent: 'center' as const },
  avatarGlyph: { color: colors.contrastAccent, fontSize: 14, fontWeight: '700' as const },
  interviewerBubble: { flexShrink: 1, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 18, paddingVertical: 10, paddingHorizontal: 12, gap: 4 },
  bubbleTag: { color: colors.gold, fontSize: 11, fontWeight: '700' as const },
  bubbleText: { color: colors.ink, fontSize: 14, lineHeight: 23 },
  hintBubble: { maxWidth: '85%', backgroundColor: colors.warningSurface, borderWidth: 1, borderColor: colors.warningBorder, borderStyle: 'dashed' as const, borderRadius: 14, padding: 10, gap: 4, marginHorizontal: 40 },
  hintTitle: { color: colors.gold, fontSize: 12, fontWeight: '700' as const },
  hintText: { color: colors.ink, fontSize: 13, lineHeight: 21 },
  userBubble: { maxWidth: '85%', backgroundColor: colors.primary, borderRadius: 18, paddingVertical: 10, paddingHorizontal: 12 },
  userText: { color: colors.onPrimary, fontSize: 14, lineHeight: 23 },
  chip: { alignItems: 'center' as const, gap: 8, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 14, paddingVertical: 8, paddingHorizontal: 10, minHeight: 40, maxWidth: '92%' },
  chipScore: { color: colors.primary, fontSize: 14, fontWeight: '800' as const },
  chipText: { flexShrink: 1, color: colors.muted, fontSize: 12 },
  chipLink: { color: colors.primary, fontSize: 12, fontWeight: '700' as const },
  skippedText: { color: colors.muted, fontSize: 12, fontStyle: 'italic' as const },
  typing: { alignItems: 'center' as const, gap: 8 },
  footer: { backgroundColor: colors.surface, borderTopWidth: 1, borderColor: colors.border, paddingHorizontal: 14, paddingTop: 10, paddingBottom: 14, gap: 8 },
  footerRow: { gap: 8 },
  toolRow: { gap: 8 },
  tool: { minHeight: 36, paddingHorizontal: 12, borderRadius: 18, borderWidth: 1, borderColor: colors.border, justifyContent: 'center' as const },
  toolText: { color: colors.muted, fontSize: 12, fontWeight: '600' as const },
  hintToolText: { color: colors.gold, fontWeight: '700' as const },
  composer: { alignItems: 'flex-end' as const, gap: 8 },
  input: { minHeight: 72, maxHeight: 180, color: colors.ink, backgroundColor: colors.soft, borderWidth: 1, borderColor: colors.border, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, lineHeight: 22, textAlignVertical: 'top' as const },
  counter: { color: colors.muted, fontSize: 11, marginTop: 4 },
  counterError: { color: colors.error },
  sendButton: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.primary, alignItems: 'center' as const, justifyContent: 'center' as const, marginBottom: 20 },
  sendDisabled: { opacity: 0.4 },
  sendGlyph: { color: colors.onPrimary, fontSize: 20, fontWeight: '700' as const },
  secondaryButton: { minHeight: 50, borderRadius: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center' as const, justifyContent: 'center' as const, paddingHorizontal: 12 },
  secondaryText: { color: colors.ink, fontSize: 14, fontWeight: '600' as const, textAlign: 'center' as const },
  ring: { width: 76, height: 76, borderRadius: 38, borderWidth: 8, borderColor: colors.primary, alignItems: 'center' as const, justifyContent: 'center' as const },
  ringLow: { borderColor: colors.gold },
  ringScore: { color: colors.navy, fontSize: 22, fontWeight: '800' as const },
  verdict: { color: colors.navy, fontSize: 16, fontWeight: '700' as const },
  checkRow: { alignItems: 'center' as const, gap: 10, paddingVertical: 6 },
  checkDot: { width: 24, height: 24, borderRadius: 12, alignItems: 'center' as const, justifyContent: 'center' as const },
  checkOk: { backgroundColor: colors.primary },
  checkMissing: { borderWidth: 2, borderStyle: 'dashed' as const, borderColor: colors.gold },
  checkGlyph: { color: colors.onPrimary, fontSize: 12, fontWeight: '800' as const },
  pairRow: { gap: 8, alignItems: 'stretch' as const },
  pairCard: { flex: 1, borderRadius: 16, padding: 12, gap: 6 },
  goodCard: { backgroundColor: colors.mint },
  improveCard: { backgroundColor: colors.warningSurface },
  pairTitle: { fontSize: 12, fontWeight: '700' as const },
  goodTitle: { color: colors.primary },
  improveTitle: { color: colors.gold },
  pairText: { color: colors.ink, fontSize: 13, lineHeight: 21 },
  bigRing: { width: 96, height: 96, borderRadius: 48, borderWidth: 10, borderColor: colors.contrastAccent, alignItems: 'center' as const, justifyContent: 'center' as const },
  bigScore: { color: colors.contrastOnPanel, fontSize: 28, fontWeight: '800' as const, lineHeight: 32 },
  bigOutOf: { color: colors.contrastOnPanel, opacity: 0.75, fontSize: 11 },
  deltaPill: { marginTop: 6, color: colors.contrastPanel, backgroundColor: colors.contrastAccent, fontSize: 12, fontWeight: '700' as const, borderRadius: 10, paddingHorizontal: 9, paddingVertical: 3, overflow: 'hidden' as const },
  barRow: { alignItems: 'center' as const, gap: 10, minHeight: 36 },
  barLabel: { width: 92, color: colors.ink, fontSize: 13, fontWeight: '600' as const },
  barTrack: { flex: 1, height: 8, borderRadius: 4, backgroundColor: colors.track, overflow: 'hidden' as const },
  barFill: { height: 8, borderRadius: 4, backgroundColor: colors.primary },
  barLow: { backgroundColor: colors.gold },
  barScore: { width: 28, color: colors.ink, fontSize: 13, fontWeight: '700' as const, textAlign: 'center' as const },
  skillRow: { alignItems: 'center' as const, gap: 10, paddingVertical: 8, borderTopWidth: 1, borderColor: colors.border },
  planButton: { minHeight: 36, paddingHorizontal: 12, borderRadius: 18, borderWidth: 1, borderColor: colors.primary, justifyContent: 'center' as const },
  planButtonOn: { backgroundColor: colors.mint, borderColor: colors.mint },
  planButtonText: { color: colors.primary, fontSize: 12, fontWeight: '700' as const },
}));
