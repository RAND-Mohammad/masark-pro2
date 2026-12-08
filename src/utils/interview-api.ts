import { fetch } from 'expo/fetch';
import { supabase } from './supabase';
import { serverUrl } from './cv-api';
import { isInterviewResult, type InterviewResult } from './interview-types';
import type { InterviewQuestion } from '../data/interview-bank.mjs';
import { captureDataScope } from './scoped-storage';
export type InterviewPracticeType = 'technical' | 'behavioral';
async function request(path: string, body?: unknown): Promise<unknown> {
  const scope = captureDataScope();
  if (!supabase) throw new Error('تسجيل الدخول غير مهيأ. / Authentication is not configured.');
  const { data, error } = await supabase.auth.getSession();
  scope.assertCurrent();
  if (error || !data.session) throw new Error('سجّل الدخول للتقييم. / Sign in to evaluate.');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 35000);
  try {
  const response = await fetch(`${serverUrl()}/interview/${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { Authorization: `Bearer ${data.session.access_token}`, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body), signal: controller.signal,
  });
  const result = await response.json();
  if (!response.ok) throw new Error(typeof result?.error === 'string' ? result.error : 'تعذر الاتصال. / Connection failed.');
  return result;
  } finally { clearTimeout(timeout); }
}
// role: the job title's question set (from marketTemplateFor), so titles in one family get their own questions.
export async function getInterviewQuestions(careerId: string, language: 'ar' | 'en', role: string | null = null): Promise<{ questions: InterviewQuestion[]; aiConfigured: boolean }> {
  const roleQuery = role ? `&role=${encodeURIComponent(role)}` : '';
  const result = await request(`questions?careerId=${encodeURIComponent(careerId)}&language=${language}${roleQuery}`) as { questions?: InterviewQuestion[]; aiConfigured?: boolean; source?: string };
  if (!Array.isArray(result.questions) || result.questions.length > 20 || result.source !== 'curated-practice'
    || typeof result.aiConfigured !== 'boolean' || result.questions.some(item => typeof item.id !== 'string'
      || item.careerId !== careerId || typeof item.prompt !== 'string' || !Array.isArray(item.concepts)
      || item.concepts.some(concept => typeof concept !== 'string'))) throw new Error('نتيجة غير صالحة. / Invalid response.');
  return { questions: result.questions, aiConfigured: result.aiConfigured };
}
export async function generateInterviewQuestions(careerId: string, language: 'ar' | 'en', type: InterviewPracticeType, consent: boolean, role: string | null = null): Promise<InterviewQuestion[]> {
  const result = await request('generate', { careerId, language, type, consent, ...(role ? { role } : {}) }) as { questions?: InterviewQuestion[]; source?: string };
  if (result.source !== 'groq-adaptive' || !Array.isArray(result.questions) || result.questions.length !== 3
    || result.questions.some(item => typeof item.id !== 'string' || !item.id.startsWith(`${careerId}-ai-`)
      || item.careerId !== careerId || typeof item.prompt !== 'string' || !Array.isArray(item.concepts)
      || item.concepts.length < 3 || item.concepts.length > 5 || item.concepts.some(concept => typeof concept !== 'string')
      || item.source !== 'groq-adaptive' || item.type !== type)) throw new Error('تعذر التحقق من الأسئلة المولّدة. / Invalid generated questions.');
  return result.questions;
}
export async function evaluateInterviewAnswer(input: { careerId: string; questionId: string; language: 'ar' | 'en'; answer: string; useAi: boolean; consent: boolean }): Promise<InterviewResult> {
  const result = await request('evaluate', input);
  if (!isInterviewResult(result) || result.careerId !== input.careerId || result.questionId !== input.questionId || result.language !== input.language
    || result.answer !== input.answer.trim()) throw new Error('نتيجة غير صالحة. / Invalid response.');
  return result;
}
