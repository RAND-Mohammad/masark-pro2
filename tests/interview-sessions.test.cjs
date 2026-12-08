const test = require('node:test');
const assert = require('node:assert/strict');
const projectModule = require('./helpers/project-module.cjs');

const { groupInterviewSessions, interviewKind } = projectModule({})('src/utils/interview-sessions.ts');
const plain = value => JSON.parse(JSON.stringify(value));
const result = (id, questionId, score, createdAt, careerId = 'C05') => ({ id, careerId, questionId, question: 'Q', answer: 'synthetic answer', language: 'ar', mode: 'local', score, feedback: '', strengths: [], improvements: [], createdAt });

test('answers close together in one family form one interview; retries count once and kinds follow the questions', () => {
  const history = [
    result('a', 'C05-soc-q1', 60, '2026-12-01T10:00:00Z'),
    result('b', 'C05-star', 80, '2026-12-01T10:10:00Z'),
    result('c', 'C05-soc-q1', 90, '2026-12-01T10:20:00Z'),
    result('d', 'C05-conflict', 50, '2026-12-03T09:00:00Z'),
    result('e', 'C01-software-q1', 70, '2026-12-03T09:05:00Z', 'C01'),
  ];
  const sessions = plain(groupInterviewSessions(history));
  assert.deepEqual(sessions.map(item => item.id), ['e', 'd', 'a']);
  assert.equal(sessions[2].kind, 'mixed'); assert.equal(sessions[2].score, 85);
  assert.deepEqual(sessions[2].answers.map(item => item.id), ['b', 'c']); assert.equal(sessions[2].results.length, 3);
  assert.equal(sessions[1].kind, 'behavioral'); assert.equal(sessions[0].kind, 'technical');
  assert.equal(interviewKind([{ careerId: 'C05', questionId: 'C05-ai-x' }]), 'technical');
});
