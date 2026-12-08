const test = require('node:test');
const assert = require('node:assert/strict');
const projectModule = require('./helpers/project-module.cjs');

// Career-path screens only. Readiness = skills 50 + projects/experience 25 + education 15 + certificates/courses 10.
const load = projectModule({ 'src/utils/scoped-storage.ts': { __esModule: true, default: {} } });
const { jobPathForTitle } = load('src/constants/job-paths.ts');
const { requirementsForCareerPath } = load('src/constants/job-path-requirements.ts');
const market = load('src/constants/path-market-skills.ts');
const { marketSkillReport, marketRowLabel } = load('src/utils/market-skills.ts');
const { jobPaths } = load('src/constants/job-paths.ts');
const readiness = load('src/utils/path-readiness.ts');
const { getCareerMatches, careerMatchWeights } = load('src/utils/path-matching.ts');
const { learningResources } = load('src/constants/learning-resources.ts');
const { learningOrder, skillHours, firstWeekTasks } = load('src/utils/learning-estimate.ts');
const plain = value => JSON.parse(JSON.stringify(value));
const empty = { skillProfile: null, personal: null, learningProgress: {}, professionalCertifications: [] };
const web = jobPathForTitle('Web Developer');
const cyber = jobPathForTitle('Cybersecurity Analyst');
const network = jobPathForTitle('Network Engineer');
const core = id => market.marketTemplateFor(id).core;
const cvWith = names => ({ skill_ids: [], cv: { skills: names.map(name => ({ name })), projects: [], experiences: [] } });
const personal = (major, gpa = null, gpaScale = null) => ({ name: '', major, institution: '', education: 'بكالوريوس', studyStatus: '', studyDates: '', gpa, gpaScale, interests: [], traits: [], careerGoal: null });

test('readiness stays empty without evidence and its weights total 100', () => {
  const result = readiness.calculateCareerReadiness(web.id, empty);
  assert.equal(result.score, null);
  assert.equal(Object.values(result.weights).reduce((sum, value) => sum + value, 0), 100);
});

test('a complete profile reaches every part, and the score is the sum of the shown parts', () => {
  const ids = core(web.id).map(skill => market.planSkillId(skill));
  const resources = learningResources.filter(item => item.skillIds.some(id => ids.includes(id)));
  const result = readiness.calculateCareerReadiness(web.id, {
    marketSkills: core(web.id).map(skill => skill.id),
    skillProfile: { skill_ids: [], cv: { projects: [{ name: 'Web application with API' }, { name: 'Online store web app' }], experiences: [{ role: 'Web developer intern' }] } },
    personal: personal('علوم الحاسب', 5, 5),
    learningProgress: Object.fromEntries(resources.map(item => [item.id, '2026-12-01T10:00:00.000Z'])),
    professionalCertifications: ['github-foundations'],
  });
  assert.deepEqual(plain(result.breakdown), { skills: 50, practical: 25, academic: 15, credentials: resources.length ? 10 : 5 });
  assert.equal(result.score, Object.values(result.breakdown).reduce((sum, value) => sum + value, 0));
});

test('skills use the same count as "2 of 6": two of six core skills give a third of 50', () => {
  const rows = core(web.id);
  const result = readiness.calculateCareerReadiness(web.id, { ...empty, marketSkills: [rows[0].id, rows[5].id] });
  assert.equal(result.breakdown.skills, Math.round(50 * 2 / 6));
});

test('education: qualification, a related major from any title in the family, and GPA', () => {
  // Web Developer lists computer science; software engineering is related through its family.
  const related = readiness.calculateCareerReadiness(web.id, { ...empty, personal: personal('هندسة البرمجيات', 4, 5) });
  assert.equal(related.breakdown.academic, 3 + 7 + 4);
  const unrelated = readiness.calculateCareerReadiness(web.id, { ...empty, personal: personal('الأمن السيبراني') });
  assert.equal(unrelated.breakdown.academic, 3);
});

test('a project counts for its own path only and is not scaled by skill coverage', () => {
  const skillProfile = { skill_ids: [], cv: { projects: [{ name: 'Web application with API' }], experiences: [] } };
  assert.equal(readiness.calculateCareerReadiness(web.id, { ...empty, skillProfile }).breakdown.practical, 8);
  assert.equal(readiness.calculateCareerReadiness(cyber.id, { ...empty, skillProfile }).breakdown.practical, 0);
});

test('one certification of the role earns the certificate points', () => {
  const result = readiness.calculateCareerReadiness(network.id, { ...empty, professionalCertifications: ['cisco-ccna'] });
  assert.equal(result.breakdown.credentials, 5);
});

test('durations: each concrete skill has its hours, weeks follow the chosen hours, first week uses its resource', () => {
  const rows = marketSkillReport(web.id, null, []).core;
  const old = requirementsForCareerPath(web.id).filter(row => row.priority === 'core');
  assert.deepEqual(plain(old.map(row => skillHours(row, old))), [12, 12, 10, 10, 8, 8]);
  assert.deepEqual(plain(rows.map(row => skillHours(row, rows))), plain(rows.map(row => row.skill.hours)));
  const missing = rows.slice(2).map(row => row.skill_id);
  const order = learningOrder(rows, missing, 5);
  const total = rows.slice(2).reduce((sum, row) => sum + row.hours, 0);
  assert.equal(order.totalHours, total);
  assert.equal(order.totalWeeks, Math.ceil(total / 5));
  assert.equal(learningOrder(rows, missing, 10).totalWeeks, Math.ceil(total / 10));
  const week = firstWeekTasks(order.rows[0].name, [0, 2, 4], 5, false);
  assert.ok(week[0].task.includes(rows[2].skill.resources[0].title));
  assert.equal(week.length, 3);
  assert.equal(week[0].minutes, 100);
  assert.ok(week[0].task.length > 0);
});

test('path match: weights, missing interests left out, ready-made choices, extra skills', () => {
  assert.deepEqual(plain(careerMatchWeights), { skills: 45, education: 20, practical: 15, interests: 15, personality: 5 });
  const base = { education: 'بكالوريوس', major: 'علوم الحاسب', interests: [], traits: [] };
  const webFit = getCareerMatches({ skillProfile: null, personal: base }).find(item => item.career_id === web.id);
  assert.deepEqual(plain(webFit.missingFactors), ['interests', 'personality']);
  // A major alone orders the list but does not produce a match percentage.
  assert.equal(webFit.score, null);
  assert.equal(webFit.rankScore, 25);
  const security = getCareerMatches({ skillProfile: null, personal: { ...base, major: '', education: '', interests: ['interest:security'], traits: ['trait:detail'] } });
  const soc = security.find(item => item.title === 'SOC Analyst');
  assert.equal(soc.score, null);
  assert.equal(soc.rankScore, security[0].rankScore);
  const extra = market.marketTemplateFor(web.id).additional[0];
  const withExtra = getCareerMatches({ skillProfile: null, marketSkills: [extra.id], personal: base }).find(item => item.career_id === web.id);
  assert.ok(withExtra.score > webFit.rankScore);
});

test('market skills: every job title has concrete skills, plan links exist and resources are https links', () => {
  assert.deepEqual(plain(market.marketCatalogProblems()), []);
  for (const path of jobPaths) {
    const template = market.marketTemplateFor(path.id);
    assert.ok(template, path.title);
    assert.equal(template.core.length, 6, path.title);
  }
  for (const skill of market.marketSkills.values()) {
    assert.ok(skill.resources.length > 0, skill.id);
    for (const resource of skill.resources) assert.match(resource.url, /^https:\/\//);
  }
});

test('market skills: CV names match concrete skills without false matches', () => {
  const engineer = jobPathForTitle('Software Engineer');
  const report = marketSkillReport(engineer.id, cvWith(['Python', 'MySQL', 'GitHub']), []);
  assert.deepEqual(plain(report.matchedCore.map(row => row.skill_id).sort()), ['m-git', 'm-lang', 'm-sql']);
  assert.equal(marketRowLabel(report.matchedCore.find(row => row.skill_id === 'm-lang'), false), 'Python');
  assert.equal(report.score, 50);
  // "C#" is not the C language, "Excel" is not SQL, and JavaScript is not Java for a Java-only list.
  const embedded = jobPathForTitle('Embedded Systems Engineer');
  assert.equal(marketSkillReport(embedded.id, cvWith(['C#']), []).matchedCore.some(row => row.skill_id === 'm-c'), false);
  assert.equal(marketSkillReport(engineer.id, cvWith(['Excel']), []).matchedCore.some(row => row.skill_id === 'm-sql'), false);
  // A tool inside a longer CV name still counts.
  const backend = jobPathForTitle('Back-End Developer');
  assert.ok(marketSkillReport(backend.id, cvWith(['Spring Boot 3']), []).matchedCore.some(row => row.skill_id === 'm-backend-fw'));
});

test('market skills: confirmed skills and general competencies count; tools need their name', () => {
  const analyst = jobPathForTitle('Business Analyst');
  const requirements = market.marketSkills.get('m-requirements');
  const sql = market.marketSkills.get('m-sql');
  const viaFramework = marketSkillReport(analyst.id, { skill_ids: [market.planSkillId(requirements), market.planSkillId(sql)], cv: null }, []);
  assert.ok(viaFramework.matchedCore.some(row => row.skill_id === 'm-requirements'));
  assert.equal(viaFramework.matchedCore.some(row => row.skill_id === 'm-sql'), false);
  const confirmed = marketSkillReport(analyst.id, null, ['m-sql']);
  assert.ok(confirmed.matchedCore.some(row => row.skill_id === 'm-sql'));
  assert.equal(marketSkillReport(analyst.id, null, []).score, null);
});

test('path certifications: every suggested id is in the catalog, tiers are ordered, links are official https pages', () => {
  const certs = load('src/constants/path-certifications.ts');
  const catalog = load('src/constants/professional-certifications.ts');
  assert.deepEqual(plain(certs.pathCertificationProblems()), []);
  const order = { start: 0, next: 1, advanced: 2 };
  for (const path of jobPaths) {
    const { items } = certs.pathCertificationsFor(path.id);
    const tiers = items.map(item => order[item.tier]);
    assert.deepEqual(plain(tiers), plain([...tiers].sort((a, b) => a - b)), path.title);
    for (const { certification } of items) assert.match(certification.url, /^https:\/\//, certification.id);
  }
  // Every suggested certification has its English copy.
  for (const id of certs.pathCertificationIds()) {
    const english = catalog.professionalCertificationCopy(catalog.certificationsByIds([id])[0], true);
    assert.doesNotMatch(`${english.title} ${english.level} ${english.cost} ${english.note}`, /[؀-ۿ]/, id);
  }
});

test('path certifications: retired or retiring exams are never suggested', () => {
  const certs = load('src/constants/path-certifications.ts');
  const catalog = load('src/constants/professional-certifications.ts');
  const titles = catalog.certificationsByIds(certs.pathCertificationIds()).map(item => item.title).join(' | ');
  for (const code of ['AZ-500', 'AZ-204', 'AI-102', 'AI-900', 'DP-100', 'MB-920', 'AZ-800', 'AZ-801', 'AZ-400', 'MS-900']) assert.ok(!titles.includes(code), code);
});

test('path certifications follow the title: SOC differs from penetration testing, and research has none', () => {
  const certs = load('src/constants/path-certifications.ts');
  const ids = title => certs.pathCertificationsFor(jobPathForTitle(title).id).items.map(item => item.certification.id);
  assert.ok(ids('SOC Analyst').includes('splunk-core-user'));
  assert.ok(!ids('SOC Analyst').includes('offsec-oscp'));
  assert.equal(ids('Penetration Tester')[0], 'ine-ejpt');
  assert.ok(ids('Penetration Tester').includes('offsec-oscp'));
  assert.equal(ids('AI Research Assistant').length, 0);
  assert.ok(certs.pathCertificationsFor(jobPathForTitle('AI Research Assistant').id).note);
});

test('a title without suggested certificates gives all credential points to its courses', () => {
  const research = jobPathForTitle('AI Research Assistant');
  const ids = core(research.id).map(skill => market.planSkillId(skill));
  const resources = learningResources.filter(item => item.skillIds.some(id => ids.includes(id)));
  const result = readiness.calculateCareerReadiness(research.id, { ...empty, learningProgress: Object.fromEntries(resources.map(item => [item.id, '2026-12-01T10:00:00.000Z'])) });
  assert.equal(result.evidence.totalCertifications, 0);
  assert.equal(result.breakdown.credentials, resources.length ? 10 : 0);
});
