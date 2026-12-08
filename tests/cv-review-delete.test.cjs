const test = require('node:test');
const assert = require('node:assert/strict');
const projectModule = require('./helpers/project-module.cjs');
const plain = value => JSON.parse(JSON.stringify(value));

const reviews = projectModule({})('src/utils/cv-review.ts');
const skill = name => ({ name, mapped_skill_id: null, evidence: `Skills: ${name}` });
const analysis = () => ({
  skills: ['HTML5', 'JavaScript', 'HTML', 'CSS3', 'CSS', 'S3', 'ES6', 'Python 3', 'Python'].map(skill),
  education: [], courses: [], certificates: [], experiences: [], activities: [], unclassified: [], warnings: [],
  projects: [{ name: 'Store', organization: '', dates: '', description: '', evidence: 'Store' }, { name: 'Tasks', organization: '', dates: '', description: '', evidence: 'Tasks' }],
});
const names = review => review.analysis.skills.map(item => item.name);

test('deleting an item removes it from the review and keeps the other approvals on the right items', () => {
  let review = reviews.createCvReview(analysis());
  review = { ...review, skills: review.skills.filter(index => index !== 3) }; // CSS3 excluded
  const next = reviews.removeCvReviewItem(review, 'skills', 1); // JavaScript
  assert.equal(names(next).includes('JavaScript'), false);
  assert.equal(next.analysis.skills.length, 8);
  const approvedNames = plain(reviews.approvedCvAnalysis(next).skills).map(item => item.name);
  assert.equal(approvedNames.includes('CSS3'), false, 'the excluded skill stays excluded after reindexing');
  assert.ok(approvedNames.includes('CSS'));
  const project = reviews.removeCvReviewItem(next, 'projects', 0);
  assert.deepEqual(project.analysis.projects.map(item => item.name), ['Tasks']);
  assert.deepEqual(plain(project.projects), [0]);
  assert.equal(reviews.removeCvReviewItem(next, 'skills', 40), next, 'an index outside the list changes nothing');
});

test('duplicates: versions of one skill are grouped, short names keep their number', () => {
  const review = reviews.createCvReview(analysis());
  const groups = reviews.duplicateSkillGroups(review).map(group => group.map(index => review.analysis.skills[index].name));
  assert.deepEqual(plain(groups), [['HTML5', 'HTML'], ['CSS3', 'CSS'], ['Python 3', 'Python']]);
  assert.equal(reviews.skillBaseName('S3'), 's3');
  assert.equal(reviews.skillBaseName('ES6'), 'es6');
});

test('merging keeps one skill of each group, preferring an approved one', () => {
  let review = reviews.createCvReview(analysis());
  review = { ...review, skills: review.skills.filter(index => index !== 0) }; // HTML5 excluded, HTML approved
  const merged = reviews.mergeDuplicateSkills(review);
  assert.deepEqual(plain(names(merged)), ['JavaScript', 'HTML', 'CSS3', 'S3', 'ES6', 'Python 3']);
  assert.equal(reviews.duplicateSkillGroups(merged).length, 0);
  assert.deepEqual(plain(reviews.approvedCvAnalysis(merged).skills).map(item => item.name), ['JavaScript', 'HTML', 'CSS3', 'S3', 'ES6', 'Python 3']);
});
