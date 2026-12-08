const test = require('node:test');
const assert = require('node:assert/strict');
const screen = require('./helpers/auth-screen-harness.cjs');

// The profile shows only a path the person chose; it never fills one in by itself.
const person = goal => ({ version: 1, name: 'ريوف', major: '', institution: '', education: '', studyStatus: '', studyDates: '', city: '', graduationYear: '', gpa: null, gpaScale: null, interests: [], traits: [], careerGoal: goal });
function profile(goal) {
  return screen('src/app/profile.tsx', { session: { user: { id: 'u', email: 'user@example.com', user_metadata: {} } }, moduleOverrides: {
    '../hooks/use-personal-profile': { usePersonalProfile: () => ({ personal: person(goal), ready: true, error: '' }) },
    '../hooks/use-skill-profile': { useSkillProfile: () => ({ profile: null, ready: true, error: '' }) },
  } });
}
const press = (h, label) => h.act(nodes => { const node = nodes.find(n => n.type === 'Pressable' && JSON.stringify(n.props.children ?? '').includes(label)); if (!node) throw new Error(`Missing ${label}`); node.props.onPress(); });

test('no CV and no path: no path is shown and the card leads to choosing one', async () => {
  const h = profile(null); await h.flush();
  assert.match(h.text(), /ما فيه مسار محدد/);
  assert.doesNotMatch(h.text(), /مهندس برمجيات/);
  await press(h, 'اختيار مسار');
  assert.equal(h.routes.at(-1), '/careers');
  h.dispose();
});

test('a chosen path shows its own job title and opens its readiness', async () => {
  const h = profile('job-data-analyst'); await h.flush();
  assert.doesNotMatch(h.text(), /ما فيه مسار محدد/);
  assert.match(h.text(), /عرض الجاهزية/);
  await press(h, 'عرض الجاهزية');
  assert.equal(JSON.stringify(h.routes.at(-1)), JSON.stringify({ pathname: '/readiness', params: { id: 'job-data-analyst' } }));
  h.dispose();
});
