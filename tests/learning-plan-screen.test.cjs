const test = require('node:test');
const assert = require('node:assert/strict');
const harness = require('./helpers/auth-screen-harness.cjs');
const projectModule = require('./helpers/project-module.cjs');

const modules = projectModule({});
const soc = modules('src/constants/job-paths.ts').jobPathForTitle('SOC Analyst');
const marketReport = modules('src/utils/market-skills.ts').marketSkillReport(soc.id, null, []);

// The plan screen with its data hooks replaced by one shared store; every h.act re-renders.
function setup({ plan = [], params = {}, goal = soc.id } = {}) {
  const store = { plan: [...plan], achieved: [], prep: {}, sessions: {}, routes: [], back: 0 };
  const h = harness('src/app/learning-plan.tsx', { renderComponents: true, moduleOverrides: {
    'react-native': { Platform: { OS: 'web' }, StyleSheet: { create: value => value }, Alert: { alert() {} }, Linking: { openURL: async () => {} },
      Pressable: 'Pressable', ScrollView: 'ScrollView', Text: 'Text', TextInput: 'TextInput', View: 'View' },
    'react-native-svg': { __esModule: true, default: 'Svg', Circle: 'Circle' },
    'expo-router': {
      useRouter: () => ({ push: route => store.routes.push(route), replace: route => store.routes.push(route), canGoBack: () => true, back: () => { store.back += 1; } }),
      useLocalSearchParams: () => params, useFocusEffect: () => {},
    },
    '../hooks/use-learning-plan': { useLearningPlan: () => ({ plan: store.plan, ready: true, busy: false, error: '', reload: async () => {},
      change: async (id, add) => { store.plan = add ? [...new Set([...store.plan, id])] : store.plan.filter(item => item !== id); },
      addItems: async ids => { store.plan = [...new Set([...store.plan, ...ids])]; return true; } }) },
    '../hooks/use-learning-progress': { useLearningProgress: () => ({ progress: {}, ready: true, busy: false, error: '', reload: async () => {}, change: async () => {} }) },
    '../hooks/use-skill-learning-progress': { useSkillLearningProgress: () => ({ progress: store.sessions, ready: true, busy: false, error: '', reload: async () => {},
      changeStep: async () => true, recordSession: async () => true }) },
    '../hooks/use-personal-profile': { usePersonalProfile: () => ({ personal: { careerGoal: goal }, ready: true, error: '' }) },
    '../hooks/use-skill-profile': { useSkillProfile: () => ({ profile: null, ready: true, error: '' }) },
    '../hooks/use-market-skills': { useMarketSkills: () => ({ confirmed: [], ready: true }) },
    '../hooks/use-professional-certifications': { useProfessionalCertifications: () => ({ achieved: store.achieved, ready: true, busy: false, error: '',
      change: async (id, value) => { store.achieved = value ? [...store.achieved, id] : store.achieved.filter(item => item !== id); } }) },
    '../hooks/use-learning-resources': { useLearningResources: () => 0 },
    '../utils/learning-schedule': { readLearningSchedule: async () => ({ hoursPerWeek: 3, weekdays: [0, 2, 4] }) },
    '../utils/certification-prep': { readCertificationPrep: async () => store.prep,
      changeCertificationPrep: async (id, change) => { store.prep = { ...store.prep, [id]: change(store.prep[id] ?? { stage: 0, checks: [] }) }; return store.prep; } },
  } });
  const press = label => h.act(nodes => {
    const node = nodes.find(n => n.type === 'Pressable' && n.props.accessibilityLabel === label) ?? h.button(label);
    assert.ok(node && !node.props.disabled, label);
    node.props.onPress();
  });
  const byLabel = prefix => h.nodes().find(n => n.type === 'Pressable' && n.props.accessibilityLabel?.startsWith(prefix));
  return { h, store, press, byLabel };
}

test('empty plan: nothing is preselected, one chosen skill is added alone, and undo removes it', async t => {
  const { h, store, press, byLabel } = setup();
  t.after(h.dispose);
  await h.flush();
  assert.ok(h.text().includes('خطتك فاضية'));
  assert.ok(h.text().includes('كذا بتكون خطتك'), 'an example of the plan shows before picking');
  assert.ok(!h.text().includes('ناقصة لمسار'), 'skills open from the hero tile');
  await h.act(() => byLabel('اختيار المهارات').props.onPress());
  assert.ok(h.text().includes('ناقصة لمسار'));
  assert.ok(!h.text().includes('كذا بتكون خطتك'));
  assert.ok(h.text().includes('اختيار مهارة لإضافتها'), 'the add button waits for a choice');
  const first = marketReport.missingCore[0];
  const label = h.module('../utils/market-skills').marketRowLabel(first, false);
  await press(label);
  await press('إضافة المهارة لخطتي');
  assert.deepEqual([...store.plan], [first.plan_skill_id], 'only the chosen skill is added');
  assert.ok(h.text().includes(`انضافت «${label}» لخطتك`));
  assert.ok(h.text().includes('جديدة'));
  await h.act(() => byLabel('تراجع').props.onPress());
  assert.equal(store.plan.length, 0);
});

test('arriving from a path: the added skill is new, with undo that returns to the path', async t => {
  const first = marketReport.missingCore[1];
  const { h, store, byLabel } = setup({ plan: [first.plan_skill_id], params: { added: first.plan_skill_id, label: 'SIEM' } });
  t.after(h.dispose);
  await h.flush();
  assert.ok(h.text().includes('انضافت «SIEM» لخطتك'));
  assert.ok(h.text().includes('رجوع للمسار وإضافة غيرها'));
  assert.ok(h.button('بدء أول خطوة'));
  await h.act(() => byLabel('تراجع').props.onPress());
  assert.equal(store.plan.length, 0);
  assert.equal(store.back, 1, 'undo goes back to the path');
});

test('certificates show in My Plan with stages, preparation and passing', async t => {
  const cert = modules('src/constants/path-certifications.ts').pathCertificationsFor(soc.id).items[0].certification;
  const { h, store, byLabel } = setup({ plan: [`cert:${cert.id}`] });
  t.after(h.dispose);
  await h.flush();
  assert.ok(h.text().includes('الشهادات'));
  await h.act(() => byLabel(cert.title).props.onPress());
  assert.ok(h.text().includes('قبل الحجز'));
  await h.act(() => byLabel('حجز الاختبار').props.onPress());
  assert.equal(store.prep[cert.id].stage, 1);
  await h.act(() => byLabel('قراءة أهداف الاختبار الرسمية').props.onPress());
  assert.deepEqual([...store.prep[cert.id].checks], [0]);
  const passed = h.button('اجتزت الاختبار · +٥ للجاهزية');
  await h.act(() => passed.props.onPress());
  assert.deepEqual([...store.achieved], [cert.id]);
  assert.ok(h.text().includes('مبروك'));
});

test('certificate preparation keeps only known certificates, stages and checks', () => {
  const prep = projectModule({ 'src/utils/scoped-storage.ts': { __esModule: true, default: {}, captureDataScope: () => ({ assertCurrent() {} }) } })('src/utils/certification-prep.ts');
  const parsed = JSON.parse(JSON.stringify(prep.parseCertificationPrep({
    'comptia-security-plus': { stage: 1, checks: [2, 0, 0, 7, -1, 'x'] },
    'not-a-certificate': { stage: 1, checks: [0] },
    'cisco-ccna': { stage: 5 },
  })));
  assert.deepEqual(parsed, { 'comptia-security-plus': { stage: 1, checks: [0, 2] }, 'cisco-ccna': { stage: 0, checks: [] } });
  assert.deepEqual(JSON.parse(JSON.stringify(prep.parseCertificationPrep(['bad']))), {});
});

test('empty plan without a path: choosing a path comes first and picking skills stays locked', async t => {
  const { h, store, byLabel } = setup({ goal: null });
  t.after(h.dispose);
  await h.flush();
  assert.ok(h.text().includes('خطتك فاضية'));
  assert.ok(h.text().includes('الخطة تتكوّن من المهارات اللي تنقيها من مسارك'));
  assert.ok(h.text().includes('خطة تعلّم على وقتك'));
  assert.equal(byLabel('اختيار المهارات').props.disabled, true);
  assert.ok(h.text().includes('كذا بتكون خطتك'));
  await h.act(() => byLabel('اختيار المسار').props.onPress());
  assert.equal(store.routes.at(-1), '/careers');
  await h.act(() => byLabel('المسار مو واضح؟').props.onPress());
  assert.equal(store.routes.at(-1), '/upload-cv');
});

test('empty plan with a path: the path tile shows its name and changing it opens the paths', async t => {
  const { h, store, byLabel } = setup();
  t.after(h.dispose);
  await h.flush();
  const pathTile = byLabel(h.module('../utils/path-labels').pathCareerTitle(soc.id));
  assert.ok(pathTile, 'the chosen path is named on its tile');
  assert.equal(byLabel('اختيار المهارات').props.disabled, false);
  assert.ok(!byLabel('المسار مو واضح؟'), 'no CV prompt once a path is chosen');
  await h.act(() => pathTile.props.onPress());
  assert.equal(store.routes.at(-1), '/careers');
});
