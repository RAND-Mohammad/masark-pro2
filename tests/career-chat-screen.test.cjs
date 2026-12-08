const test = require('node:test');
const assert = require('node:assert/strict');
const screen = require('./helpers/auth-screen-harness.cjs');
const text = node => Array.isArray(node) ? node.map(text).join('') : node && typeof node === 'object' ? text(node.props?.children) : typeof node === 'string' || typeof node === 'number' ? String(node) : '';

// Assistant screen: no guessed path, consent asked once before the first message, plan chips, message limit.
const person = goal => ({ version: 1, name: '', major: '', institution: '', education: '', studyStatus: '', studyDates: '', city: '', graduationYear: '', gpa: null, gpaScale: null, interests: [], traits: [], careerGoal: goal });
const session = { access_token: 'test-token', user: { id: 'user-1', email: 'user@example.com' } };

function chat({ goal = null, signedIn = true, reply = 'ابدأ بتعلم SQL ثم Power BI.', plan = [] } = {}) {
  const calls = { sent: [], plan: [] };
  const learning = { plan, ready: true, busy: false, error: '', change: async (id, add) => { calls.plan.push([id, add]); learning.plan = [...learning.plan, id]; } };
  const h = screen('src/app/career-chat.tsx', { session: signedIn ? session : null, renderComponents: true, moduleOverrides: {
    'react-native': { Platform: { OS: 'web' }, StyleSheet: { create: value => value }, Linking: { openURL: async () => undefined },
      ActivityIndicator: 'ActivityIndicator', KeyboardAvoidingView: 'KeyboardAvoidingView', Pressable: 'Pressable', ScrollView: 'ScrollView', Text: 'Text', TextInput: 'TextInput', View: 'View' },
    '../hooks/use-personal-profile': { usePersonalProfile: () => ({ personal: goal ? person(goal) : null, ready: true, error: '' }) },
    '../hooks/use-skill-profile': { useSkillProfile: () => ({ profile: null, ready: true, error: '' }) },
    '../hooks/use-learning-plan': { useLearningPlan: () => learning },
    '../hooks/use-learning-progress': { useLearningProgress: () => ({ progress: {}, ready: true }) },
    '../hooks/use-professional-certifications': { useProfessionalCertifications: () => ({ achieved: [], ready: true }) },
    '../hooks/use-market-skills': { useMarketSkills: () => ({ confirmed: [], ready: true }) },
    '../utils/career-chat-api': { sendCareerChat: async (messages, language, consent, context) => { calls.sent.push({ messages, consent, context }); return reply; } },
  } });
  const press = label => h.act(nodes => {
    const node = nodes.find(n => n.type === 'Pressable' && (n.props.accessibilityLabel === label || text(n) === label));
    if (!node) throw new Error(`Missing ${label}`);
    node.props.onPress();
  });
  const type = value => h.act(() => h.input('كتابة سؤال مهني').props.onChangeText(value));
  return { h, calls, press, type, learning };
}

test('new user: general answers, no guessed path, CV and path tiles', async () => {
  const { h, press } = chat(); await h.flush();
  assert.match(h.text(), /المساعد/);
  assert.match(h.text(), /ما فيه مسار محدد بعد، فالإجابات عامة\./);
  assert.match(h.text(), /من وين أبدأ بدون خبرة؟/);
  assert.doesNotMatch(h.text(), /يعرف مسارك|تدريب مقابلة/);
  await press('رفع السيرة');
  assert.equal(h.routes.at(-1), '/upload-cv');
  await press('اختيار مسار');
  assert.equal(h.routes.at(-1), '/careers');
  h.dispose();
});

test('guest: sign-in card and typing stays off', async () => {
  const { h, calls } = chat({ signedIn: false }); await h.flush();
  assert.match(h.text(), /تسجيل الدخول لبدء المحادثة/);
  assert.match(h.text(), /الكتابة تتفعّل بعد تسجيل الدخول/);
  assert.equal(h.input('كتابة سؤال مهني').props.editable, false);
  const starter = h.nodes().find(n => n.type === 'Pressable' && text(n) === 'وش المسار المناسب لي؟');
  assert.equal(starter.props.disabled, true);
  assert.equal(calls.sent.length, 0);
  h.dispose();
});

test('with a path: consent sheet before the first message, then context is sent once agreed', async () => {
  const { h, calls, press } = chat({ goal: 'job-data-analyst' }); await h.flush();
  assert.match(h.text(), /يعرف مسارك: /);
  assert.match(h.text(), /تدريب مقابلة/);
  await press('أي شهادة أبدأ فيها؟');
  assert.equal(calls.sent.length, 0);
  assert.match(h.text(), /قبل أول رسالة/);
  assert.match(h.text(), /إرسال مسارك ومهاراتك مع الرسائل/);
  await press('موافقة وإرسال'); await h.flush();
  assert.equal(calls.sent.length, 1);
  assert.equal(calls.sent[0].consent, true);
  assert.ok(calls.sent[0].context.path);
  assert.ok(calls.sent[0].context.missing.length > 0);
  assert.doesNotMatch(h.text(), /قبل أول رسالة/);
  assert.match(h.text(), /رد آلي إرشادي/);
  h.dispose();
});

test('sharing can be turned off, and later messages do not ask again', async () => {
  const { h, calls, press, type } = chat({ goal: 'job-data-analyst' }); await h.flush();
  await type('وش أتعلم؟'); await press('إرسال');
  await h.act(nodes => nodes.find(n => n.props?.accessibilityRole === 'checkbox').props.onPress());
  await press('موافقة وإرسال'); await h.flush();
  assert.equal(calls.sent[0].context, null);
  await type('وبعدها؟'); await press('إرسال'); await h.flush();
  assert.equal(calls.sent.length, 2);
  assert.equal(calls.sent[1].context, null);
  assert.doesNotMatch(h.text(), /قبل أول رسالة/);
  h.dispose();
});

test('a skill named in the reply can be added to the plan from the chat', async () => {
  const { h, calls, press } = chat({ goal: 'job-data-analyst' }); await h.flush();
  await press('أي شهادة أبدأ فيها؟'); await press('موافقة وإرسال'); await h.flush();
  const add = h.nodes().find(n => n.type === 'Pressable' && String(n.props.accessibilityLabel ?? '').startsWith('إضافة ') && /SQL/.test(n.props.accessibilityLabel));
  assert.ok(add, 'SQL chip');
  await h.act(() => add.props.onPress());
  assert.equal(calls.plan.length, 1);
  assert.equal(calls.plan[0][1], true);
  h.dispose();
});

test('after eight messages the chat stops and offers a new one', async () => {
  const { h, calls, press, type } = chat(); await h.flush();
  await type('سؤال 1'); await press('إرسال'); await press('موافقة وإرسال'); await h.flush();
  for (let index = 2; index <= 8; index++) { await type(`سؤال ${index}`); await press('إرسال'); await h.flush(); }
  assert.equal(calls.sent.length, 8);
  assert.match(h.text(), /خلصت رسائل هذي المحادثة/);
  assert.match(h.text(), /الكتابة متوقفة لين تبدأ محادثة جديدة/);
  assert.equal(h.input('كتابة سؤال مهني').props.editable, false);
  await press('محادثة جديدة');
  assert.doesNotMatch(h.text(), /خلصت رسائل/);
  assert.match(h.text(), /8 رسائل/);
  h.dispose();
});
