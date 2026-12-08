import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useAuth } from '../contexts/auth-context';
import { interviewQuestions, type InterviewQuestion } from '../data/interview-bank.mjs';
import type { InterviewResult } from '../utils/interview-types';
import { generateInterviewQuestions as generateInterviewQuestionSet, getInterviewQuestions, evaluateInterviewAnswer, type InterviewPracticeType } from '../utils/interview-api';
import { readInterviewHistory, saveInterviewResult, removeInterviewResult } from '../utils/interview-history';
import { captureDataScope } from '../utils/scoped-storage';

// role: the job title's question set; null shows the family's questions.
export function useInterview(careerId: string, language: 'ar' | 'en', role: string | null = null) {
  const { session } = useAuth();
  const [questions, setQuestions] = useState(() => interviewQuestions(careerId, language, role));
  const [history, setHistory] = useState<InterviewResult[]>([]);
  const [result, setResult] = useState<InterviewResult | null>(null);
  const [aiConfigured, setAiConfigured] = useState(false);
  const [questionSource, setQuestionSource] = useState<'curated-practice' | 'groq-adaptive'>('curated-practice');
  const [generatedType, setGeneratedType] = useState<InterviewPracticeType | null>(null);
  const [loading, setLoading] = useState(true); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const active = useRef(false); const locked = useRef(false);
  useFocusEffect(useCallback(() => {
    active.current = true; const scope = captureDataScope();
    let current = true;
    setLoading(true); setError(''); setResult(null); setAiConfigured(false); setQuestions(interviewQuestions(careerId, language, role)); setQuestionSource('curated-practice'); setGeneratedType(null);
    void (async () => {
      try {
        const saved = await readInterviewHistory(); scope.assertCurrent();
        if (current) setHistory(saved);
        // Without a chosen path there is nothing to ask the server for.
        if (session && careerId) {
          const available = await getInterviewQuestions(careerId, language, role); scope.assertCurrent();
          if (current) { setQuestions(available.questions); setAiConfigured(available.aiConfigured); setQuestionSource('curated-practice'); }
        }
      } catch { if (current) setError('تعذر تحميل السجل أو الاتصال بالخادم. الأسئلة المعروضة محلية؛ أعد فتح الصفحة للمحاولة. / History or server unavailable. Questions are a local preview; reopen to retry.'); }
      finally { if (current) setLoading(false); }
    })();
    return () => { current = false; active.current = false; };
  }, [careerId, language, role, session]));
  // Returns the generated questions, or null when generation failed (the error is in `error`).
  async function generate(type: InterviewPracticeType, consent: boolean): Promise<InterviewQuestion[] | null> {
    if (locked.current) return null;
    if (!session) { if (active.current) setError('تسجيل الدخول مطلوب لتوليد الأسئلة. / Sign in to generate questions.'); return null; }
    if (!aiConfigured) { if (active.current) setError('خدمة توليد الأسئلة غير مهيأة؛ الأسئلة المنتقاة متاحة. / AI generation is unavailable; use the curated questions.'); return null; }
    const scope = captureDataScope();
    locked.current = true; setBusy(true); setError('');
    try {
      const generated = await generateInterviewQuestionSet(careerId, language, type, consent, role); scope.assertCurrent();
      if (active.current) { setQuestions(generated); setQuestionSource('groq-adaptive'); setGeneratedType(type); setResult(null); }
      return generated;
    } catch (failure) {
      if (active.current) setError(failure instanceof Error ? failure.message : 'تعذر توليد الأسئلة. / Could not generate questions.');
      return null;
    } finally { locked.current = false; if (active.current) setBusy(false); }
  }
  // Returns the saved result, or null when evaluation or saving failed (the error is in `error`).
  async function submit(questionId: string, answer: string, useAi: boolean, consent: boolean): Promise<InterviewResult | null> {
    if (locked.current) return null;
    const scope = captureDataScope();
    locked.current = true; setBusy(true); setError('');
    try {
      const evaluated = await evaluateInterviewAnswer({ careerId, questionId, language, answer, useAi, consent }); scope.assertCurrent();
      const saved = await saveInterviewResult(evaluated); scope.assertCurrent();
      if (active.current) { setResult(evaluated); setHistory(saved); }
      return evaluated;
    } catch (failure) { if (active.current) setError(failure instanceof Error ? failure.message : 'تعذر التقييم أو الحفظ. / Evaluation or save failed.'); return null; }
    finally { locked.current = false; if (active.current) setBusy(false); }
  }
  async function remove(id: string) {
    if (locked.current) return;
    const scope = captureDataScope(); locked.current = true; setBusy(true);
    try {
      const saved = await removeInterviewResult(id); scope.assertCurrent();
      if (active.current) { setHistory(saved); if (result?.id === id) setResult(null); setError(''); }
    } catch { if (active.current) setError('تعذر حذف النتيجة. / Could not remove result.'); }
    finally { locked.current = false; if (active.current) setBusy(false); }
  }
  return { questions, history, result, aiConfigured, questionSource, generatedType, loading, busy, error, signedIn: !!session, generate, submit, remove };
}
