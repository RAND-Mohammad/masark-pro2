const test = require('node:test');
const assert = require('node:assert/strict');
const projectModule = require('./helpers/project-module.cjs');

// Every job title must get interview questions for its own role, in its own family, practising skills of that title.
const load = projectModule({ 'src/utils/scoped-storage.ts': { __esModule: true, default: {} } });
const { jobPaths } = load('src/constants/job-paths.ts');
const { marketTemplateFor } = load('src/constants/path-market-skills.ts');

test('each job title has a role question set in its family that practises skills from the title template', async () => {
  const bank = await import('../src/data/interview-bank.mjs');
  for (const path of jobPaths) {
    const template = marketTemplateFor(path.id);
    assert.ok(template, path.title);
    assert.equal(bank.interviewRoleCareer(template.name), path.baseCareerId, path.title);
    const skills = new Set([...template.core, ...template.additional].map(skill => skill.id));
    const technical = bank.interviewQuestions(path.baseCareerId, 'ar', template.name).filter(question => question.type === 'technical');
    assert.equal(technical.length, 5, path.title);
    for (const question of technical) assert.ok(skills.has(question.skill), `${question.id} practises ${question.skill}, not a skill of ${path.title}`);
    assert.ok(bank.interviewRoleLabel(template.name, 'ar') && bank.interviewRoleFocus(template.name).length >= 3, path.title);
  }
});
