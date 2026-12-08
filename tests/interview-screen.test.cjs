const test = require('node:test');
const assert = require('node:assert/strict');
const screen = require('./helpers/auth-screen-harness.cjs');
const { interviewQuestions } = require('../src/data/interview-bank.mjs');
const text = node => Array.isArray(node) ? node.map(text).join('') : node && typeof node === 'object' ? text(node.props?.children) : typeof node === 'string' || typeof node === 'number' ? String(node) : '';

// The interview screen as a conversation: setup → one question at a time → feedback → report.
function fixture(signedIn, goal = 'job-software-developer') {
  const submissions = [], planChanges = [], hookCalls = [];
  const plan = { plan: [], ready: true, busy: false, error: '', change: async (id, add) => { planChanges.push([id, add]); plan.plan = add ? [...plan.plan, id] : plan.plan.filter(item => item !== id); } };
  const scores = [80, 40, 30];
  const state = { history: [], result: null, aiConfigured: false, loading: false, busy: false, error: '', signedIn,
    generate: async () => null, remove: async () => {} };
  state.submit = async (questionId, answer, useAi, consent) => {
    submissions.push([questionId, answer, useAi, consent]);
    const question = interviewQuestions('C01', 'ar', 'software').find(item => item.id === questionId);
    const score = scores[submissions.length - 1] ?? 50;
    const matched = Math.round(question.concepts.length * score / 100);
    return { id: `result-${submissions.length}`, careerId: 'C01', questionId, question: question.prompt, answer, language: 'ar', mode: 'local', score,
      feedback: 'تقييم محلي محدود.', strengths: question.concepts.slice(0, matched), improvements: question.concepts.slice(matched), createdAt: '2026-12-05T12:00:00Z' };
  };
  const h = screen('src/app/interview.tsx', { moduleOverrides: {
    '../hooks/use-interview': { useInterview: (careerId, language, role) => { hookCalls.push([careerId, language, role]); return { ...state, questions: interviewQuestions(careerId, language, role) }; } },
    '../hooks/use-personal-profile': { usePersonalProfile: () => ({ ready: true, personal: goal ? { careerGoal: goal } : null, error: '' }) },
    '../hooks/use-learning-plan': { useLearningPlan: () => plan },
    '../components/cloud-card': { CloudCard: () => null },
  } });
  const find = (predicate, nodes) => nodes.find(n => n.type === 'Pressable' && predicate(n));
  const tap = predicate => h.act(nodes => { const node = find(predicate, nodes); if (!node || node.props.disabled) throw new Error('Missing control'); node.props.onPress(); });
  return { h, state, submissions, planChanges, hookCalls, tap, find };
}

test('guest can open the interview and read the first question, but answering asks for sign-in; English switches the copy', async () => {
  const { h, hookCalls } = fixture(false); await h.flush();
  assert.match(h.text(), /ليست من بنك شركة/);
  assert.deepEqual(hookCalls.at(-1), ['C01', 'ar', 'software']);
  await h.press('بدء المقابلة');
  assert.match(h.text(), /أهلًا بك/);
  assert.match(h.text(), /سؤال 1 من 5/);
  assert.equal(h.input('الإجابة'), undefined);
  await h.press('تسجيل الدخول أو إنشاء حساب');
  assert.equal(h.routes.at(-1).pathname, '/account');
  h.dispose();
  const english = fixture(false); await english.h.flush();
  await english.h.press('English');
  assert.match(english.h.text(), /not company interview questions/);
  english.h.dispose();
});

test('a technical interview asks role questions one by one, shows feedback, skips, and ends with a report that adds a weak skill without leaving', async () => {
  const { h, submissions, planChanges, tap, find } = fixture(true); await h.flush();
  await tap(n => n.props.accessibilityRole === 'radio' && text(n).startsWith('تقنية'));
  await tap(n => n.props.accessibilityLabel === '3 أسئلة');
  assert.match(h.text(), /مقابلة تقنية · 3 أسئلة/);
  await h.press('بدء المقابلة');
  const questions = interviewQuestions('C01', 'ar', 'software');
  assert.match(h.text(), /سؤال 1 من 3/);
  const first = questions.find(item => h.text().includes(item.prompt));
  assert.ok(first && first.id.startsWith('C01-software-') && first.type === 'technical');
  await h.advance(65000);
  assert.match(h.text(), /01:05/);

  await h.press('تلميح');
  assert.match(h.text(), /أفكار قد تساعد/);
  await h.fill('الإجابة', 'قصيرة');
  assert.equal(find(n => n.props.accessibilityLabel === 'إرسال الإجابة', h.nodes()).props.disabled, true);
  await h.fill('الإجابة', 'أبدأ بفهم المتطلبات ثم أكتب اختبارات للحالات الحدية.');
  await tap(n => n.props.accessibilityLabel === 'إرسال الإجابة');
  assert.deepEqual(submissions[0], [first.id, 'أبدأ بفهم المتطلبات ثم أكتب اختبارات للحالات الحدية.', false, false]);
  assert.match(h.text(), /أبدأ بفهم المتطلبات/);

  await tap(n => String(n.props.accessibilityLabel).startsWith('الملاحظات'));
  assert.match(h.text(), /إجابة قوية/);
  assert.match(h.text(), /ظهر في الإجابة/);
  await h.press('متابعة المقابلة');
  await h.press('السؤال التالي');
  assert.match(h.text(), /سؤال 2 من 3/);
  await h.press('تخطي السؤال');
  assert.match(h.text(), /سؤال 3 من 3/);
  await h.fill('الإجابة', 'إجابة ضعيفة لكنها أطول من عشرة أحرف.');
  await tap(n => n.props.accessibilityLabel === 'إرسال الإجابة');
  const routes = h.routes.length;
  await h.press('عرض التقرير');

  assert.match(h.text(), /انتهت المقابلة · تقنية · 3 أسئلة/);
  assert.match(h.text(), /تم تخطيه/);
  assert.match(h.text(), /تدريب على الأسئلة الأضعف \(2\)/);
  const add = find(n => String(n.props.accessibilityLabel).startsWith('إضافة '), h.nodes());
  assert.ok(add, 'weak skill can be added to the plan');
  await h.act(() => add.props.onPress());
  assert.equal(planChanges.length, 1); assert.equal(planChanges[0][1], true);
  assert.equal(h.routes.length, routes, 'adding a skill keeps the report open');
  assert.match(h.text(), /✓ في خطتي/);
  await h.press('مقابلة جديدة');
  assert.match(h.text(), /نوع المقابلة/);
  h.dispose();
});

test('without a chosen path nothing is preselected: the job list is open and the interview cannot start yet', async () => {
  const { h, hookCalls } = fixture(true, null); await h.flush();
  assert.deepEqual(hookCalls.at(-1), ['', 'ar', null]);
  assert.match(h.text(), /ما فيه مسار محدد/);
  assert.match(h.text(), /اختيار المسار أولًا/);
  assert.equal(h.button('بدء المقابلة').props.disabled, true);
  assert.ok(h.input('ابحث عن مسمى وظيفي'));
  await h.act(nodes => nodes.find(n => n.type === 'Pressable' && text(n) === 'محلل أمن سيبراني').props.onPress());
  assert.equal(hookCalls.at(-1)[0], 'C05');
  assert.equal(h.button('بدء المقابلة').props.disabled, false);
  h.dispose();
});
