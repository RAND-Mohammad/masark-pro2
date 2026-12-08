const test = require('node:test');
const assert = require('node:assert/strict');
const screen = require('./helpers/auth-screen-harness.cjs');
const text = node => Array.isArray(node) ? node.map(text).join('') : node && typeof node === 'object' ? text(node.props?.children) : typeof node === 'string' || typeof node === 'number' ? String(node) : '';

const result = (id, questionId, score, createdAt) => ({ id, careerId: 'C05', questionId, question: `سؤال ${id}`, answer: 'إجابة تجريبية', language: 'ar', mode: 'local', score, feedback: 'تقييم محلي محدود.', strengths: ['عزل'], improvements: ['تصعيد'], createdAt });

test('history shows the trend, filters by interview type, and deletes an answer only after confirmation', async () => {
  let saved = [
    result('a', 'C05-soc-q1', 48, '2026-11-20T10:00:00Z'),
    result('b', 'C05-star', 62, '2026-11-28T10:00:00Z'),
    result('c', 'C05-soc-q2', 71, '2026-12-05T10:00:00Z'), result('d', 'C05-conflict', 71, '2026-12-05T10:05:00Z'),
  ];
  const removed = [];
  const h = screen('src/app/interview-history.tsx', { moduleOverrides: {
    '../utils/interview-history': { readInterviewHistory: async () => saved, removeInterviewResult: async id => { removed.push(id); saved = saved.filter(item => item.id !== id); return saved; } },
  } });
  await h.flush();
  assert.match(h.text(), /\+23 من أول مقابلة/);
  assert.match(h.text(), /مقابلة مختلطة · الأمن السيبراني/);
  await h.act(nodes => nodes.find(n => n.props?.accessibilityRole === 'tab' && text(n) === 'سلوكية').props.onPress());
  assert.doesNotMatch(h.text(), /مقابلة مختلطة/);
  assert.match(h.text(), /مقابلة سلوكية/);
  await h.act(nodes => nodes.find(n => n.props?.accessibilityRole === 'tab' && text(n) === 'الكل').props.onPress());
  await h.act(nodes => nodes.find(n => n.type === 'Pressable' && text(n).includes('مقابلة مختلطة')).props.onPress());
  await h.act(nodes => nodes.find(n => n.type === 'Pressable' && text(n).includes('سؤال c')).props.onPress());
  await h.press('حذف هذه النتيجة');
  assert.equal(removed.length, 0);
  await h.press('تأكيد الحذف');
  assert.deepEqual(removed, ['c']);
  h.dispose();
});
