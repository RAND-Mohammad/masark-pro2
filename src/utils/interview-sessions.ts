import { interviewBehavioralKeys } from '../data/interview-bank.mjs';
import type { InterviewResult } from './interview-types';

// Saved history holds one result per evaluated answer. Answers in the same family given close together
// are shown as one practice interview (no extra data is stored for this).
export type InterviewKind = 'technical' | 'behavioral' | 'mixed';
export type InterviewSession = {
  id: string; careerId: string; kind: InterviewKind; score: number;
  // The latest answer to each question, in the order they were answered; `results` keeps every attempt.
  answers: InterviewResult[]; results: InterviewResult[];
  startedAt: string; endedAt: string;
};

const SESSION_GAP_MS = 45 * 60 * 1000;

export function isBehavioralQuestion(careerId: string, questionId: string) {
  return interviewBehavioralKeys.some(key => questionId === `${careerId}-${key}`);
}

export function interviewKind(items: { careerId: string; questionId: string }[]): InterviewKind {
  const behavioral = items.filter(item => isBehavioralQuestion(item.careerId, item.questionId)).length;
  return behavioral === 0 ? 'technical' : behavioral === items.length ? 'behavioral' : 'mixed';
}

export const averageScore = (results: { score: number }[]) => results.length ? Math.round(results.reduce((sum, item) => sum + item.score, 0) / results.length) : 0;

// Newest interview first.
export function groupInterviewSessions(history: InterviewResult[]): InterviewSession[] {
  const time = (item: InterviewResult) => Date.parse(item.createdAt) || 0;
  const groups: InterviewResult[][] = [];
  for (const item of [...history].sort((a, b) => time(a) - time(b))) {
    const group = groups.at(-1);
    const last = group?.at(-1);
    if (group && last && last.careerId === item.careerId && time(item) - time(last) <= SESSION_GAP_MS) group.push(item);
    else groups.push([item]);
  }
  return groups.map(results => {
    const latest = new Map<string, InterviewResult>();
    for (const item of results) { latest.delete(item.questionId); latest.set(item.questionId, item); }
    const answers = [...latest.values()];
    return { id: results[0].id, careerId: results[0].careerId, kind: interviewKind(answers), score: averageScore(answers),
      answers, results, startedAt: results[0].createdAt, endedAt: results.at(-1)!.createdAt };
  }).reverse();
}
