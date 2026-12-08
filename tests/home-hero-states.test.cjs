const test = require('node:test');
const assert = require('node:assert/strict');
const screen = require('./helpers/auth-screen-harness.cjs');
const text = node => Array.isArray(node) ? node.map(text).join('') : node && typeof node === 'object' ? text(node.props?.children) : typeof node === 'string' || typeof node === 'number' ? String(node) : '';

// Home screen states: one green card at the top, options side by side, no numbered steps.
const person = goal => ({ version: 1, name: '', major: '', institution: '', education: '', studyStatus: '', studyDates: '', city: '', graduationYear: '', gpa: null, gpaScale: null, interests: [], traits: [], careerGoal: goal });
const skill = name => ({ name, mapped_skill_id: null, evidence: name });

function home({ personal = null, profile = null, plan = [], progress = {}, savedCv = null, skillProgress = {} } = {}) {
  const calls = { goal: [], progress: [], steps: [], sessions: [] };
  const personalState = { personal, ready: true, error: '', setPersonal: value => { personalState.personal = value; } };
  const progressState = { progress, ready: true, busy: false, error: '', change: async (id, done) => { calls.progress.push([id, done]); } };
  const h = screen('src/app/home.tsx', { renderComponents: true, moduleOverrides: {
    '../contexts/cloud-context': { useCloud: () => ({ error: '' }) },
    '../hooks/use-personal-profile': { usePersonalProfile: () => personalState },
    '../hooks/use-skill-profile': { useSkillProfile: () => ({ profile, ready: true, error: '' }) },
    '../hooks/use-learning-plan': { useLearningPlan: () => ({ plan, ready: true, busy: false, error: '' }) },
    '../hooks/use-learning-progress': { useLearningProgress: () => progressState },
    '../hooks/use-skill-learning-progress': { useSkillLearningProgress: () => ({ progress: skillProgress, ready: true, busy: false, error: '', changeStep: async (id, index, checked) => { calls.steps.push([id, index, checked]); return true; }, recordSession: async id => { calls.sessions.push(id); return true; } }) },
    '../hooks/use-learning-resources': { useLearningResources: () => ({}) },
    '../hooks/use-professional-certifications': { useProfessionalCertifications: () => ({ achieved: [], ready: true }) },
    '../hooks/use-market-skills': { useMarketSkills: () => ({ confirmed: [], ready: true, setConfirmed() {} }) },
    '../utils/learning-pace': { readSkillLearningPaces: async () => ({}), isCompleteLearningPace: () => false },
    '../utils/learning-schedule': { LEARNING_HOURS_OPTIONS: [3, 5, 7, 10], readLearningSchedule: async () => null, saveLearningSchedule: async value => value },
    '../utils/saved-cv': { loadSavedCv: async () => savedCv },
    '../utils/personal-profile': { saveCareerGoal: async careerGoal => { calls.goal.push(careerGoal); return { ...(personal ?? {}), careerGoal }; } },
    '../components/coverage-ring': { CoverageRing: 'CoverageRing' },
    '../components/masarak-brand': { MasarakWordmark: 'MasarakWordmark' },
  } });
  const tap = label => h.act(nodes => { const node = nodes.find(n => n.type === 'Pressable' && String(n.props.accessibilityLabel ?? '').startsWith(label)); if (!node) throw new Error(`Missing ${label}`); node.props.onPress(); });
  return { h, calls, tap, personalState };
}

test('new user: CV-or-skills and choose-a-path side by side, no numbered steps or plan step', async () => {
  const { h, tap } = home(); await h.flush();
  assert.match(h.text(), /رفع السيرة أو تحديد المهارات/);
  assert.match(h.text(), /اختيار المسار/);
  assert.match(h.text(), /المسار مو واضح؟/);
  assert.doesNotMatch(h.text(), /خطتك|مكتمل ٠ من ٣/);
  assert.match(h.text(), /جاهزيتك للوظيفة/);
  assert.match(h.text(), /أدوات إضافية/);
  assert.match(h.text(), /من سوق العمل/);
  await tap('اختيار المسار');
  assert.equal(h.routes.at(-1), '/careers');
  await tap('رفع السيرة أو تحديد المهارات');
  assert.equal(h.routes.at(-1), '/upload-cv');
  h.dispose();
});

test('CV without a path: closest paths in the card, and choosing one saves the goal on the spot', async () => {
  const profile = { version: 3, skill_ids: [], manual_skill_ids: [], excluded_cv_skill_ids: [], cv: { skills: ['SQL', 'Python', 'Power BI', 'Excel'].map(skill), certificates: [], experiences: [], projects: [], warnings: [], reviewed_at: '2026-12-01T00:00:00Z' } };
  const { h, calls } = home({ profile, personal: person(null) }); await h.flush();
  assert.match(h.text(), /أقرب المسارات لسيرتك/);
  assert.match(h.text(), /الأقرب/);
  const adopt = h.nodes().find(n => n.type === 'Pressable' && text(n).startsWith('اعتماد '));
  assert.ok(adopt);
  await h.act(() => adopt.props.onPress());
  assert.equal(calls.goal.length, 1);
  assert.equal(h.routes.at(-1), '/careers', 'after choosing a path, Paths opens to pick its skills');
  h.dispose();
});

test('path without skills: the manual tile opens the skill picker inside the page', async () => {
  const { h, tap } = home({ personal: person('job-data-analyst') }); await h.flush();
  assert.match(h.text(), /نحسب جاهزيتك من مهاراتك/);
  assert.match(h.text(), /مسارك: .+\./);
  assert.match(h.text(), /المهارات المطلوبة للمسار/);
  assert.doesNotMatch(h.text(), /حفظ المهارات/);
  await tap('تحديد المهارات يدويًا');
  assert.match(h.text(), /أي مهارات منها عندك؟/);
  h.dispose();
});

test('today step: the same next step as My Plan, with open and step-done side by side; done saves without leaving home', async () => {
  const profile = { version: 3, skill_ids: ['T0038', 'T0077'], manual_skill_ids: ['T0038', 'T0077'], excluded_cv_skill_ids: [], cv: null };
  const { h, calls, tap } = home({ personal: person('job-business-analyst'), profile, plan: ['T0038', 'T0120'], skillProgress: { T0038: { completedSteps: [0], sessions: [] } } }); await h.flush();
  assert.match(h.text(), /خطوة اليوم/);
  assert.match(h.text(), /الخطوة 2 من/, 'the first unticked step of the first planned skill, as in My Plan');
  assert.match(h.text(), /فتح المصدر/);
  assert.match(h.text(), /تقدّم المسار/);
  assert.match(h.text(), /هذا الأسبوع/);
  assert.match(h.text(), /أهلًا بك في مسارك\./);
  const routes = h.routes.length;
  await tap('تمّت الخطوة');
  assert.deepEqual(calls.steps, [['T0038', 1, true]]);
  assert.equal(h.routes.length, routes);
  h.dispose();
});

test('finishing a whole skill today celebrates it with CV and interview options; a finished plan points to jobs', async () => {
  const profile = { version: 3, skill_ids: ['T0038', 'T0077'], manual_skill_ids: ['T0038', 'T0077'], excluded_cv_skill_ids: [], cv: null };
  const today = new Date().toISOString();
  const skillDone = home({ personal: person('job-business-analyst'), profile, plan: ['T0038', 'T0120'], progress: { 'portswigger-web-security-academy': today } });
  await skillDone.h.flush();
  assert.match(skillDone.h.text(), /مهارة كاملة خلصت/);
  assert.match(skillDone.h.text(), /✓ مكتملة/);
  assert.match(skillDone.h.text(), /تحديث السيرة/);
  assert.match(skillDone.h.text(), /تدريب مقابلة/);
  skillDone.h.dispose();
  const planDone = home({ personal: person('job-business-analyst'), profile, plan: ['T0038'], progress: { 'portswigger-web-security-academy': today } });
  await planDone.h.flush();
  assert.match(planDone.h.text(), /الخطة مكتملة/);
  await planDone.tap('الوظائف المناسبة');
  assert.equal(planDone.h.routes.at(-1), '/jobs');
  planDone.h.dispose();
});

const projectModule = require('./helpers/project-module.cjs');
const { createCvReview } = projectModule({})('src/utils/cv-review.ts');
const analysis = { skills: ['HTML', 'CSS', 'JavaScript', 'React'].map(skill), certificates: [], experiences: [{ role: 'Front-end intern', organization: 'Synthetic', dates: '2025', description: '', evidence: 'intern' }], projects: [{ name: 'Store', organization: '', dates: '', description: '', evidence: 'store' }], warnings: [] };
const file = { uri: 'file:///cv.pdf', name: 'cv.pdf', size: 1000, mimeType: 'application/pdf' };

test('an analysed CV that is not approved yet shows the review state, with the chosen job title, not the upload state', async () => {
  const { h, tap } = home({ personal: person('job-front-end-developer'), savedCv: { file_id: file.uri, asset: file, review: createCvReview(analysis) } });
  await h.flush();
  assert.match(h.text(), /باقي تراجع اللي لقيناه/);
  assert.match(h.text(), /مسارك: مطوّر واجهات\./);
  assert.doesNotMatch(h.text(), /مهندس برمجيات/);
  assert.match(h.text(), /4مهارات/);
  assert.match(h.text(), /الجاهزية تنحسب بعد اعتماد السيرة/);
  assert.doesNotMatch(h.text(), /نحسب جاهزيتك من مهاراتك/);
  await tap('إكمال المراجعة');
  assert.equal(h.routes.at(-1), '/upload-cv');
  h.dispose();
});

test('a saved CV file without analysis shows start-analysis; manual skills without a path show the closest paths, not the new-user state', async () => {
  const uploaded = home({ savedCv: { file_id: file.uri, asset: file, review: null } }); await uploaded.h.flush();
  assert.match(uploaded.h.text(), /بدء التحليل/);
  assert.doesNotMatch(uploaded.h.text(), /المسار مو واضح؟/);
  uploaded.h.dispose();
  const manual = home({ personal: person(null), profile: { version: 3, skill_ids: ['T0077'], manual_skill_ids: ['T0077'], excluded_cv_skill_ids: [], cv: null } }); await manual.h.flush();
  assert.match(manual.h.text(), /أقرب المسارات لمهاراتك|مهاراتك جاهزة/);
  assert.doesNotMatch(manual.h.text(), /رفع السيرة أو تحديد المهارات/);
  manual.h.dispose();
});

test('with a plan, a CV waiting for review is a small note and the daily step stays first', async () => {
  const profile = { version: 3, skill_ids: ['T0038', 'T0077'], manual_skill_ids: ['T0038', 'T0077'], excluded_cv_skill_ids: [], cv: null };
  const { h } = home({ personal: person('job-business-analyst'), profile, plan: ['T0038', 'T0120'], savedCv: { file_id: file.uri, asset: file, review: createCvReview(analysis) } });
  await h.flush();
  assert.match(h.text(), /خطوة اليوم/);
  assert.match(h.text(), /سيرتك تنتظر المراجعة/);
  h.dispose();
});

test('path progress uses the same steps as My Plan, and a started session marks today in the week', async () => {
  const profile = { version: 3, skill_ids: ['T0038', 'T0077'], manual_skill_ids: ['T0038', 'T0077'], excluded_cv_skill_ids: [], cv: null };
  const steps = require('./helpers/project-module.cjs')({})('src/constants/learning-steps.ts');
  const dataset = require('../src/masarak_dataset.json');
  const name = dataset.skills.find(skill => skill.skill_id === 'T0120').name;
  const total = steps.getLearningSteps(name).length;
  const skillProgress = { T0120: { completedSteps: [0, 1], sessions: [new Date().toISOString()] } };
  const { h } = home({ personal: person('job-business-analyst'), profile, plan: ['T0120'], skillProgress }); await h.flush();
  assert.match(h.text(), new RegExp(`تقدّم المسار · ${Math.round(200 / total)}٪`));
  // In the week card a studied day shows a check instead of its letter.
  const todayLabel = ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'][new Date().getDay()];
  const todayCell = h.nodes().find(n => n.type === 'View' && n.props.accessibilityLabel === todayLabel);
  assert.ok(todayCell, 'the week card shows today');
  assert.equal(text(todayCell), '', 'today shows the check, not its letter, after a started session');
  h.dispose();
});

test('a path with skills but no plan sends to Paths to pick skills, with no hours question', async () => {
  const profile = { version: 3, skill_ids: ['T0038', 'T0077'], manual_skill_ids: ['T0038', 'T0077'], excluded_cv_skill_ids: [], cv: null };
  const { h } = home({ personal: person('job-business-analyst'), profile, plan: [] }); await h.flush();
  assert.match(h.text(), /باقي اختيار المهارات/);
  assert.doesNotMatch(h.text(), /كم ساعة في الأسبوع/);
  await h.press('اختيار المهارات من المسارات');
  assert.equal(h.routes.at(-1), '/careers');
  h.dispose();
});
