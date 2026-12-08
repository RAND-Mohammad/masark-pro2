import { fetch } from 'expo/fetch';
import { supabase } from './supabase';
import { serverUrl } from './cv-api';
import { captureDataScope } from './scoped-storage';

export type CareerChatMessage = { role: 'user' | 'assistant'; content: string };
// Sent only when the person agrees to share their path: the target job title and skill names, nothing else.
export type CareerChatContext = { path: string; have: string[]; missing: string[] };

export async function sendCareerChat(messages: CareerChatMessage[], language: 'ar' | 'en', consent: boolean, context?: CareerChatContext | null): Promise<string> {
  const scope = captureDataScope();
  if (!consent) throw new Error(language === 'en' ? 'Consent is required before sending chat messages.' : 'تلزم الموافقة قبل إرسال رسائل المحادثة.');
  if (!supabase) throw new Error(language === 'en' ? 'Sign-in is not configured.' : 'تسجيل الدخول غير مهيأ.');
  const { data, error } = await supabase.auth.getSession();
  scope.assertCurrent();
  if (error || !data.session) throw new Error(language === 'en' ? 'Sign in to use career chat.' : 'يلزم تسجيل الدخول لاستخدام المساعد.');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);
  try {
    const response = await fetch(`${serverUrl()}/career-chat`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${data.session.access_token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(context ? { messages, language, consent, context: {
        path: context.path.slice(0, 80),
        have: context.have.slice(0, 12).map(item => item.slice(0, 60)),
        missing: context.missing.slice(0, 12).map(item => item.slice(0, 60)),
      } } : { messages, language, consent }),
      signal: controller.signal,
    });
    const result = await response.json();
    scope.assertCurrent();
    if (!response.ok) throw new Error(typeof result?.error === 'string' ? result.error : language === 'en' ? 'Career chat is unavailable.' : 'المساعد غير متاح الآن.');
    if (typeof result?.reply !== 'string' || !result.reply.trim() || result.reply.length > 2400) {
      throw new Error(language === 'en' ? 'The chat reply was invalid.' : 'وصل رد غير صالح من المساعد.');
    }
    return result.reply.trim();
  } catch (failure) {
    scope.assertCurrent();
    if (failure instanceof TypeError || (failure instanceof Error && failure.name === 'AbortError')) {
      throw new Error(language === 'en' ? 'Could not reach the server. Check the connection and retry.' : 'تعذر الاتصال بالخادم. يلزم التحقق من الاتصال ثم إعادة المحاولة.');
    }
    throw failure;
  } finally { clearTimeout(timeout); }
}
