import { useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MasarakIcon } from '../components/masarak-icon';
import { colors, ui, createAdaptiveStyles } from '../constants/design';
import { jobPathById } from '../constants/job-paths';
import { marketTemplateFor, planSkillId, type MarketSkill } from '../constants/path-market-skills';
import { useAuth } from '../contexts/auth-context';
import { useAppPreferences } from '../contexts/app-preferences-context';
import { useLearningPlan } from '../hooks/use-learning-plan';
import { useLearningProgress } from '../hooks/use-learning-progress';
import { useMarketSkills } from '../hooks/use-market-skills';
import { usePersonalProfile } from '../hooks/use-personal-profile';
import { useProfessionalCertifications } from '../hooks/use-professional-certifications';
import { useSkillProfile } from '../hooks/use-skill-profile';
import { sendCareerChat, type CareerChatContext, type CareerChatMessage } from '../utils/career-chat-api';
import { pathCareerTitle } from '../utils/path-labels';
import { calculateCareerReadiness } from '../utils/path-readiness';

type ChatItem = CareerChatMessage & { id: number };
const MAX_TURNS = 8;
const GROQ_POLICY = 'https://console.groq.com/docs/your-data';

// General questions for someone without a chosen path; with a path the first one is built from a missing skill.
const GENERAL_STARTERS = {
  ar: ['وش المسار المناسب لي؟', 'من وين أبدأ بدون خبرة؟', 'وش الفرق بين محلل بيانات وعالم بيانات؟', 'كيف أكتب سيرة لأول وظيفة؟'],
  en: ['Which path could suit me?', 'Where do I start with no experience?', 'What is the difference between a data analyst and a data scientist?', 'How do I write a CV for a first job?'],
};
const PATH_STARTERS = {
  ar: ['كيف أبني مشروع يثبت مهاراتي؟', 'أي شهادة أبدأ فيها؟', 'وش ينقصني عشان أقدّم؟'],
  en: ['How can I build a project that shows my skills?', 'Which certificate should I start with?', 'What am I missing before applying?'],
};

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Skills of the chosen path that the reply mentions by name, so they can be added to the plan in one tap.
function mentionedSkills(reply: string, skills: MarketSkill[]) {
  const lower = reply.toLocaleLowerCase();
  return skills.filter(skill => [skill.ar, skill.en, ...skill.aliases].some(name => {
    const value = name.trim().toLocaleLowerCase();
    if (value.length < 2) return false;
    if (/[a-z0-9]/.test(value)) return new RegExp(`(^|[^a-z0-9+#])${escapeRegExp(value)}($|[^a-z0-9+#])`).test(lower);
    return lower.includes(value);
  }));
}

export default function CareerChatScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const en = useAppPreferences().language === 'en';
  const language: 'ar' | 'en' = en ? 'en' : 'ar';
  const personal = usePersonalProfile().personal;
  const profile = useSkillProfile().profile;
  const progress = useLearningProgress();
  const certifications = useProfessionalCertifications();
  const marketSkills = useMarketSkills();
  const learning = useLearningPlan();
  const [messages, setMessages] = useState<ChatItem[]>([]);
  const [input, setInput] = useState('');
  const [consent, setConsent] = useState(false);
  const [shareContext, setShareContext] = useState(true);
  const [pending, setPending] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [nextId, setNextId] = useState(1);
  const scroll = useRef<ScrollViewInstance | null>(null);
  const turns = messages.filter(message => message.role === 'user').length;
  const left = Math.max(MAX_TURNS - turns, 0);
  const limitReached = turns >= MAX_TURNS;
  const text = (ar: string, english: string) => en ? english : ar;

  // Only a path the person chose counts here; the assistant never guesses one.
  const goalId = personal?.careerGoal ?? null;
  const pathName = goalId ? en ? jobPathById(goalId)?.title ?? goalId : pathCareerTitle(goalId) : '';
  const readiness = goalId ? calculateCareerReadiness(goalId, { skillProfile: profile, personal, learningProgress: progress.progress, professionalCertifications: certifications.achieved, marketSkills: marketSkills.confirmed }) : null;
  const skillName = (row: { name: string; nameAr: string }) => en ? row.name : row.nameAr;
  const missing = readiness?.skillReport.missingCore ?? [];
  const template = marketTemplateFor(goalId);
  const context: CareerChatContext | null = goalId && pathName ? {
    path: pathName,
    have: [...(readiness?.skillReport.matchedCore ?? []), ...(readiness?.skillReport.matchedAdditional ?? [])].map(skillName).filter(Boolean),
    missing: missing.map(skillName).filter(Boolean),
  } : null;
  const starters = goalId
    ? [...(missing[0] ? [text(`كيف أتعلم ${missing[0].nameAr}؟`, `How do I learn ${missing[0].name}?`)] : []), ...PATH_STARTERS[language]]
    : GENERAL_STARTERS[language];

  async function deliver(content: string, agreed: boolean, share: boolean) {
    if (!session || !agreed || !content || content.length > 1600 || busy || limitReached) return;
    const userMessage: ChatItem = { id: nextId, role: 'user', content };
    const next = [...messages, userMessage];
    setNextId(id => id + 1); setMessages(next); setInput(''); setError(''); setBusy(true);
    try {
      const reply = await sendCareerChat(next.map(({ role, content: message }) => ({ role, content: message })), language, agreed, share ? context : null);
      setMessages(current => [...current, { id: nextId + 1, role: 'assistant', content: reply }]);
      setNextId(id => id + 2);
    } catch (failure) { setError(failure instanceof Error ? failure.message : text('تعذر الحصول على رد. يلزم إعادة المحاولة.', 'Could not get a reply. Try again.')); }
    finally { setBusy(false); }
  }

  // Consent is asked once per open chat, right before the first message leaves the device.
  function send(value = input) {
    const content = value.trim();
    if (!session || !content || busy || limitReached) return;
    if (!consent) { setPending(content); return; }
    void deliver(content, true, shareContext);
  }

  function approve() {
    const content = pending; const share = Boolean(context) && shareContext;
    setConsent(true); setShareContext(share); setPending(null);
    if (content) void deliver(content, true, share);
  }

  function clearChat() { if (!busy) { setMessages([]); setInput(''); setError(''); setNextId(1); } }

  const last = messages[messages.length - 1];
  const lastReply = !busy && last?.role === 'assistant' ? last : null;
  const replySkills = lastReply && template ? mentionedSkills(lastReply.content, [...template.core, ...template.additional]).filter(skill => planSkillId(skill)).slice(0, 3) : [];
  const avatar = <View style={styles.avatar}><MasarakIcon name="chat" color={colors.contrastAccent} size={16} /></View>;

  return <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.content}>
        <View style={[styles.header, en && styles.row]}>
          <View style={styles.headerCopy}>
            <Text style={[ui.title, en && styles.ltr]}>{text('المساعد', 'Assistant')}</Text>
            <Text style={[styles.subtitle, en && styles.ltr]}>{text('إرشاد للتعلم والمسارات، مو توقع للتوظيف', 'Guidance for learning and paths, not a hiring prediction')}</Text>
          </View>
          {session ? <View style={styles.pill}><Text style={styles.pillText}>{text(`${left} رسائل`, `${left} left`)}</Text></View> : null}
          {session && messages.length > 0 ? <Pressable accessibilityRole="button" accessibilityLabel={text('محادثة جديدة', 'New chat')} disabled={busy} onPress={clearChat} style={({ pressed }) => [styles.newChat, busy && styles.disabled, pressed && ui.pressed]}><Text style={styles.newChatText}>+</Text></Pressable> : null}
        </View>

        {session ? goalId
          ? <View style={[styles.contextChip, en && styles.row]}>
            <View style={styles.contextDot} />
            <Text style={[styles.contextText, en && styles.ltr]} numberOfLines={1}>{text(`يعرف مسارك: ${pathName}`, `Knows your path: ${pathName}`)}{readiness?.score !== null && readiness?.score !== undefined ? text(` · الجاهزية ${readiness.score}٪`, ` · Readiness ${readiness.score}%`) : ''}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={text('تغيير المسار', 'Change path')} onPress={() => router.push('/careers')}><Text style={styles.contextLink}>{text('تغيير', 'Change')}</Text></Pressable>
          </View>
          : <View style={[styles.contextChip, styles.contextChipEmpty, en && styles.row]}>
            <Text style={[styles.contextText, en && styles.ltr]}>{text('ما فيه مسار محدد بعد، فالإجابات عامة.', 'No path chosen yet, so answers are general.')}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={text('اختيار مسار', 'Choose a path')} onPress={() => router.push('/careers')}><Text style={styles.contextLink}>{text('اختيار مسار', 'Choose a path')}</Text></Pressable>
          </View> : null}

        <ScrollView ref={scroll} style={styles.messages} contentContainerStyle={styles.messageList} keyboardShouldPersistTaps="handled" onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}>
          <View style={[styles.assistantRow, en && styles.row]}>
            {avatar}
            <View style={[styles.bubble, styles.assistantBubble]}>
              <Text style={[styles.bubbleText, en && styles.ltr]}>{goalId && session
                ? text(`أهلًا! أقدر أساعد في خطة التعلم والمشاريع والشهادات لمسار ${pathName}.`, `Hi! I can help with the learning plan, projects and certificates for ${pathName}.`)
                : text('أهلًا! أقدر أساعد في اختيار مسار، أو معرفة من وين تكون البداية.', 'Hi! I can help with choosing a path or working out where to start.')}</Text>
            </View>
          </View>

          {!messages.length ? <View style={styles.starters}>
            <Text style={[styles.sectionLabel, en && styles.ltr]}>{text('أسئلة مقترحة', 'Suggested questions')}</Text>
            {starters.map(prompt => <Pressable key={prompt} accessibilityRole="button" disabled={!session || busy} onPress={() => send(prompt)} style={({ pressed }) => [styles.starter, (!session || busy) && styles.faded, pressed && ui.pressed]}><Text style={[styles.starterText, en && styles.ltr]}>{prompt}</Text></Pressable>)}
          </View> : null}

          {!session ? <View style={styles.card}>
            <Text style={[ui.heading, en && styles.ltr]}>{text('تسجيل الدخول لبدء المحادثة', 'Sign in to start chatting')}</Text>
            <Text style={[ui.note, en && styles.ltr]}>{text('المساعد يحتاج حساب عشان تُحمى الخدمة من الاستخدام الزائد. الرسائل ما تنحفظ في الحساب.', 'The assistant needs an account to protect the service from overuse. Messages are not saved to the account.')}</Text>
            <Pressable accessibilityRole="button" style={ui.button} onPress={() => router.push({ pathname: '/account', params: { mode: 'login', redirect: '/career-chat' } })}><Text style={ui.buttonText}>{text('تسجيل الدخول', 'Sign in')}</Text></Pressable>
          </View> : null}

          {session && !messages.length ? goalId
            ? <Pressable accessibilityRole="button" accessibilityLabel={text('تدريب مقابلة', 'Interview practice')} onPress={() => router.push('/interview' as never)} style={({ pressed }) => [styles.practice, en && styles.row, pressed && ui.pressed]}>
              <View style={styles.practiceIcon}><MasarakIcon name="chat" color={colors.contrastAccent} size={20} /></View>
              <View style={styles.headerCopy}>
                <Text style={[styles.practiceTitle, en && styles.ltr]}>{text('تدريب مقابلة', 'Interview practice')}</Text>
                <Text style={[styles.practiceText, en && styles.ltr]}>{text(`أسئلة ${pathName} وملاحظات بعد كل إجابة`, `${pathName} questions with feedback after each answer`)}</Text>
              </View>
              <Text style={styles.practiceArrow}>{en ? '→' : '←'}</Text>
            </Pressable>
            : <View style={[styles.tiles, en && styles.row]}>
              <Pressable accessibilityRole="button" accessibilityLabel={text('رفع السيرة', 'Upload CV')} onPress={() => router.push('/upload-cv' as never)} style={({ pressed }) => [styles.tile, en && styles.tileLtr, pressed && ui.pressed]}>
                <MasarakIcon name="upload" color={colors.primary} size={20} />
                <Text style={[styles.tileTitle, en && styles.ltr]}>{text('رفع السيرة', 'Upload CV')}</Text>
                <Text style={[styles.tileText, en && styles.ltr]}>{text('ونقترح المسار الأقرب', 'and get the closest path')}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={text('اختيار مسار', 'Choose a path')} onPress={() => router.push('/careers')} style={({ pressed }) => [styles.tile, en && styles.tileLtr, pressed && ui.pressed]}>
                <MasarakIcon name="careers" color={colors.primary} size={20} />
                <Text style={[styles.tileTitle, en && styles.ltr]}>{text('اختيار مسار', 'Choose a path')}</Text>
                <Text style={[styles.tileText, en && styles.ltr]}>{text('عشان تصير الإجابات أدق', 'for more specific answers')}</Text>
              </Pressable>
            </View> : null}

          {messages.map(message => message.role === 'user'
            ? <View key={message.id} style={[styles.bubble, styles.userBubble, en && styles.userBubbleEn]}><Text style={[styles.bubbleText, styles.userText, en && styles.ltr]}>{message.content}</Text></View>
            : <View key={message.id} style={[styles.assistantRow, en && styles.row]}>{avatar}<View style={[styles.bubble, styles.assistantBubble]}><Text style={[styles.bubbleText, en && styles.ltr]}>{message.content}</Text></View></View>)}

          {busy ? <View style={[styles.thinking, en && styles.row]}><ActivityIndicator color={colors.primary} /><Text style={[ui.note, en && styles.ltr]}>{text('يكتب الرد…', 'Writing a reply…')}</Text></View> : null}
          {error ? <View style={styles.errorBox}><Text accessibilityRole="alert" style={[styles.errorText, en && styles.ltr]}>{error}</Text><Pressable accessibilityRole="button" disabled={busy} onPress={() => { const last = [...messages].reverse().find(item => item.role === 'user'); if (last) { setMessages(current => current.filter(item => item.id !== last.id)); setInput(last.content); } setError(''); }}><Text style={[ui.link, en && styles.ltr]}>{text('تعديل السؤال وإعادة المحاولة', 'Edit the question and retry')}</Text></Pressable></View> : null}

          {lastReply ? <View style={styles.replyActions}>
            <View style={[styles.chips, en && styles.row]}>
              {replySkills.map(skill => {
                const id = planSkillId(skill); const planned = learning.plan.includes(id); const name = en ? skill.en : skill.ar;
                return <Pressable key={skill.id} accessibilityRole="button" accessibilityLabel={planned ? text(`${name} في خطتي`, `${name} is in my plan`) : text(`إضافة ${name} لخطتي`, `Add ${name} to my plan`)} disabled={planned || learning.busy || !learning.ready} onPress={() => void learning.change(id, true)} style={({ pressed }) => [styles.chip, planned && styles.chipDone, pressed && ui.pressed]}>
                  <Text style={[styles.chipText, planned && styles.chipDoneText]}>{planned ? text(`✓ ${name} في خطتي`, `✓ ${name} in my plan`) : text(`+ ${name} لخطتي`, `+ ${name} to my plan`)}</Text>
                </Pressable>;
              })}
              {!goalId ? <Pressable accessibilityRole="button" onPress={() => router.push('/careers')} style={({ pressed }) => [styles.chip, pressed && ui.pressed]}><Text style={styles.chipText}>{text('استكشاف المسارات', 'Explore paths')}</Text></Pressable> : null}
              {!limitReached ? <Pressable accessibilityRole="button" onPress={() => send(text('اقتراح فكرة مشروع تطبّق الكلام السابق', 'Suggest a project idea that applies this'))} style={({ pressed }) => [styles.chip, styles.chipFollow, pressed && ui.pressed]}><Text style={styles.chipText}>{text('فكرة مشروع', 'Project idea')}</Text></Pressable> : null}
            </View>
            <Text style={[styles.aiNote, en && styles.ltr]}>{text('رد آلي إرشادي', 'Automated guidance')}</Text>
          </View> : null}

          {session && limitReached ? <View style={styles.card}>
            <Text style={[ui.heading, en && styles.ltr]}>{text('خلصت رسائل هذي المحادثة', 'This chat is out of messages')}</Text>
            <Text style={[ui.note, en && styles.ltr]}>{text(`كل محادثة فيها ${MAX_TURNS} رسائل عشان تبقى الردود مركّزة.`, `Each chat has ${MAX_TURNS} messages to keep replies focused.`)}</Text>
            <View style={[styles.limitActions, en && styles.row]}>
              <Pressable accessibilityRole="button" disabled={busy} onPress={clearChat} style={({ pressed }) => [ui.button, styles.flex, pressed && ui.pressed]}><Text style={ui.buttonText}>{text('محادثة جديدة', 'New chat')}</Text></Pressable>
              <Pressable accessibilityRole="button" onPress={() => router.push('/interview' as never)} style={({ pressed }) => [styles.secondary, styles.flex, pressed && ui.pressed]}><Text style={styles.secondaryText}>{text('تدريب مقابلة', 'Interview practice')}</Text></Pressable>
            </View>
          </View> : null}
        </ScrollView>

        <View style={styles.composer}>
          <View style={[styles.inputRow, en && styles.row]}>
            <TextInput accessibilityLabel={text('كتابة سؤال مهني', 'Write a career question')} value={input} onChangeText={setInput} editable={Boolean(session) && !busy && !limitReached} multiline maxLength={1600} placeholder={text('السؤال المهني هنا…', 'Write your question…')} placeholderTextColor={colors.muted} style={[styles.input, (!session || limitReached) && styles.faded, en && styles.ltr]} onSubmitEditing={() => send()} />
            <Pressable accessibilityRole="button" accessibilityLabel={text('إرسال', 'Send')} disabled={!session || busy || !input.trim() || limitReached} onPress={() => send()} style={[styles.send, (!session || busy || !input.trim() || limitReached) && styles.disabled]}>
              {busy ? <ActivityIndicator color={colors.onPrimary} /> : <MasarakIcon name="arrow" color={colors.onPrimary} size={20} />}
            </Pressable>
          </View>
          <Text style={[ui.note, styles.composerNote]}>{!session
            ? text('الكتابة تتفعّل بعد تسجيل الدخول', 'Typing turns on after signing in')
            : limitReached ? text('الكتابة متوقفة لين تبدأ محادثة جديدة', 'Typing is paused until a new chat starts')
              : text('يُفضّل عدم إرسال بيانات شخصية أو بيانات تواصل.', 'Do not send personal identifiers or contact details.')}</Text>
        </View>
      </View>

      {pending !== null ? <View style={styles.overlay}>
        <Pressable accessibilityRole="button" accessibilityLabel={text('إلغاء', 'Cancel')} style={styles.backdrop} onPress={() => setPending(null)} />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <Text style={[ui.heading, en && styles.ltr]}>{text('قبل أول رسالة', 'Before the first message')}</Text>
          <View style={styles.bullets}>
            <Text style={[styles.bullet, en && styles.ltr]}>{text('• الرسائل تنرسل إلى Groq لتوليد الردود.', '• Messages are sent to Groq to generate replies.')}</Text>
            <Text style={[styles.bullet, en && styles.ltr]}>{text('• مسارك ما يحفظ نص المحادثة، وتنمسح عند الخروج.', '• Masarak does not save the chat text; it clears on leaving.')}</Text>
            <Text style={[styles.bullet, en && styles.ltr]}>{text('• الردود إرشادية وممكن تخطئ.', '• Replies are guidance and can be wrong.')}</Text>
          </View>
          {context ? <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: shareContext }} onPress={() => setShareContext(value => !value)} style={[styles.consent, en && styles.row]}>
            <View style={[styles.checkbox, shareContext && styles.checkboxOn]}><Text style={styles.checkMark}>{shareContext ? '✓' : ''}</Text></View>
            <Text style={[styles.consentText, en && styles.ltr]}>{text('إرسال مسارك ومهاراتك مع الرسائل', 'Send your path and skills with the messages')}</Text>
          </Pressable> : null}
          <Pressable accessibilityRole="button" onPress={approve} style={({ pressed }) => [ui.button, pressed && ui.pressed]}><Text style={ui.buttonText}>{text('موافقة وإرسال', 'Agree and send')}</Text></Pressable>
          <Pressable accessibilityRole="button" onPress={() => setPending(null)} style={styles.cancel}><Text style={[ui.link, styles.center]}>{text('إلغاء', 'Cancel')}</Text></Pressable>
          <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(GROQ_POLICY)}><Text style={[ui.note, ui.link, styles.center]}>{text('سياسة استخدام بيانات Groq', 'Groq data use policy')}</Text></Pressable>
        </View>
      </View> : null}
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

const styles = createAdaptiveStyles(() => ({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 10, gap: 10 },
  header: { flexDirection: 'row-reverse', alignItems: 'center', gap: 10, minHeight: 54 }, row: { flexDirection: 'row' },
  headerCopy: { flex: 1, gap: 2 }, subtitle: { color: colors.muted, fontSize: 12, textAlign: 'right' },
  ltr: { textAlign: 'left', writingDirection: 'ltr' }, center: { textAlign: 'center' }, flex: { flex: 1 },
  pill: { backgroundColor: colors.mint, borderRadius: 999, paddingVertical: 5, paddingHorizontal: 10 }, pillText: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  newChat: { width: 38, height: 38, borderRadius: 12, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }, newChatText: { color: colors.primary, fontSize: 22, fontWeight: '600', lineHeight: 26 },
  contextChip: { flexDirection: 'row-reverse', alignItems: 'center', gap: 8, backgroundColor: colors.mint, borderRadius: 12, paddingVertical: 9, paddingHorizontal: 12 },
  contextChipEmpty: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  contextDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },
  contextText: { flex: 1, color: colors.ink, fontSize: 13, fontWeight: '600', textAlign: 'right' }, contextLink: { color: colors.primary, fontSize: 13, fontWeight: '800' },
  messages: { flex: 1 }, messageList: { flexGrow: 1, gap: 11, paddingVertical: 7 },
  assistantRow: { flexDirection: 'row-reverse', alignItems: 'flex-end', gap: 8 },
  avatar: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.contrastPanel, alignItems: 'center', justifyContent: 'center' },
  bubble: { maxWidth: '86%', padding: 13, borderRadius: 16 },
  userBubble: { alignSelf: 'flex-start', backgroundColor: colors.primary, borderBottomLeftRadius: 5 }, userBubbleEn: { alignSelf: 'flex-end', borderBottomLeftRadius: 16, borderBottomRightRadius: 5 },
  assistantBubble: { flexShrink: 1, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderBottomRightRadius: 5 },
  bubbleText: { color: colors.ink, fontSize: 15, lineHeight: 24, textAlign: 'right' }, userText: { color: colors.onPrimary },
  sectionLabel: { color: colors.muted, fontSize: 12, fontWeight: '700', textAlign: 'right' },
  starters: { gap: 8 }, starter: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, borderRadius: 13, padding: 11 }, starterText: { color: colors.primary, fontSize: 14, lineHeight: 21, textAlign: 'right', fontWeight: '600' },
  faded: { opacity: 0.5 },
  card: { backgroundColor: colors.surface, padding: 17, borderRadius: 18, borderWidth: 1, borderColor: colors.border, gap: 11 },
  practice: { flexDirection: 'row-reverse', alignItems: 'center', gap: 12, backgroundColor: colors.contrastPanel, borderRadius: 16, paddingVertical: 11, paddingHorizontal: 14 },
  practiceIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(90,216,194,0.16)', alignItems: 'center', justifyContent: 'center' },
  practiceTitle: { color: colors.contrastOnPanel, fontSize: 15, fontWeight: '700', textAlign: 'right' },
  practiceText: { color: colors.contrastOnPanel, opacity: 0.75, fontSize: 12, lineHeight: 18, textAlign: 'right' },
  practiceArrow: { color: colors.contrastAccent, fontSize: 18, fontWeight: '700' },
  tiles: { flexDirection: 'row-reverse', gap: 10 },
  tile: { flex: 1, gap: 5, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.primary, borderRadius: 16, padding: 13, alignItems: 'flex-end' },
  tileLtr: { alignItems: 'flex-start' },
  tileTitle: { color: colors.ink, fontSize: 14, fontWeight: '800', textAlign: 'right' }, tileText: { color: colors.muted, fontSize: 12, textAlign: 'right' },
  thinking: { flexDirection: 'row-reverse', alignItems: 'center', gap: 9, padding: 10 },
  errorBox: { backgroundColor: colors.errorSurface, borderRadius: 12, borderWidth: 1, borderColor: colors.errorBorder, padding: 12, gap: 4 }, errorText: { color: colors.error, fontSize: 14, lineHeight: 21, textAlign: 'right' },
  replyActions: { gap: 6, paddingHorizontal: 38 },
  chips: { flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 7 },
  chip: { borderRadius: 999, borderWidth: 1, borderColor: colors.primary, paddingVertical: 7, paddingHorizontal: 12 }, chipText: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  chipDone: { backgroundColor: colors.mint, borderColor: colors.mint }, chipDoneText: { color: colors.primary },
  chipFollow: { borderColor: colors.border },
  aiNote: { color: colors.muted, fontSize: 10, textAlign: 'right' },
  limitActions: { flexDirection: 'row-reverse', gap: 8 },
  secondary: { borderWidth: 1, borderColor: colors.primary, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingVertical: 12 }, secondaryText: { color: colors.primary, fontSize: 15, fontWeight: '700' },
  composer: { backgroundColor: colors.surface, borderTopWidth: 1, borderColor: colors.border, paddingTop: 10, paddingBottom: 7, gap: 6 },
  inputRow: { flexDirection: 'row-reverse', alignItems: 'flex-end', gap: 8 }, input: { flex: 1, minHeight: 44, maxHeight: 105, backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, color: colors.ink, textAlign: 'right', writingDirection: 'rtl', fontSize: 15 },
  send: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }, disabled: { opacity: 0.48 },
  composerNote: { textAlign: 'center', fontSize: 10 },
  overlay: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, justifyContent: 'flex-end' },
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(8,20,30,0.45)' },
  sheet: { width: '100%', maxWidth: 520, alignSelf: 'center', backgroundColor: colors.surface, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 20, paddingBottom: 26, gap: 12 },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border },
  bullets: { gap: 6 }, bullet: { color: colors.ink, fontSize: 13, lineHeight: 21, textAlign: 'right' },
  cancel: { paddingVertical: 4 },
  consent: { flexDirection: 'row-reverse', alignItems: 'center', gap: 9 }, checkbox: { width: 21, height: 21, borderWidth: 1.5, borderRadius: 6, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }, checkboxOn: { backgroundColor: colors.primary, borderColor: colors.primary }, checkMark: { color: colors.onPrimary, fontSize: 13, fontWeight: '800' }, consentText: { flex: 1, color: colors.ink, fontSize: 13, fontWeight: '600', textAlign: 'right' },
}));
