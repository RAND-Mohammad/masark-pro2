import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import type { AppLanguage } from '../contexts/app-preferences-context';
import { readLearningSchedule } from './learning-schedule';

const STORAGE_KEY = 'masarak-learning-reminder-enabled-v1';
const TIME_KEY = 'masarak-learning-reminder-time-v1';
const FEATURE_KEY = 'masarakFeature';
const FEATURE_VALUE = 'learning-reminder';
const CHANNEL_ID = 'learning-reminders';
export const DEFAULT_REMINDER_TIME = '19:00';
export const REMINDER_TIME_OPTIONS = ['07:00', '12:00', '17:00', '19:00', '20:00', '21:00', '22:00'] as const;
const validTime = (value: string | null): value is string => Boolean(value && /^([01]\d|2[0-3]):[0-5]\d$/.test(value));

export class LearningReminderError extends Error {
  constructor(readonly code: 'unsupported' | 'permission-denied' | 'schedule-failed') {
    super(code);
    this.name = 'LearningReminderError';
  }
}

export async function readLearningReminderTime() {
  const value = await AsyncStorage.getItem(TIME_KEY);
  return validTime(value) ? value : DEFAULT_REMINDER_TIME;
}

export function formatReminderTime(value: string, en: boolean) {
  const [hour, minute] = value.split(':').map(Number);
  const display = hour % 12 === 0 ? 12 : hour % 12;
  return `${display}:${String(minute).padStart(2, '0')} ${en ? hour < 12 ? 'AM' : 'PM' : hour < 12 ? 'ص' : 'م'}`;
}

export async function readLearningReminderEnabled() {
  if (Platform.OS === 'web') return false;
  const enabled = await AsyncStorage.getItem(STORAGE_KEY);
  if (enabled !== 'true') return false;
  const Notifications = await import('expo-notifications');
  if (!(await Notifications.getPermissionsAsync()).granted) return false;
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  return scheduled.some(item => item.content.data?.[FEATURE_KEY] === FEATURE_VALUE);
}

// Used from the "how much time" path step. Settings keeps its own reminder code;
// both use the same saved switch and notification tag, so they stay in sync.
// The reminder follows the plan: it fires on the saved study days at the chosen
// time. Without saved study days it fires every day.
export async function setLearningReminderEnabled(enabled: boolean, language: AppLanguage, time?: string) {
  if (Platform.OS === 'web') throw new LearningReminderError('unsupported');
  const Notifications = await import('expo-notifications');
  const { AndroidImportance, SchedulableTriggerInputTypes } = Notifications;
  const reminderTime = validTime(time ?? null) ? time! : await readLearningReminderTime();

  if (enabled) {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
        name: language === 'ar' ? 'تذكيرات التعلم' : 'Learning reminders',
        importance: AndroidImportance.DEFAULT,
        vibrationPattern: [0, 180, 120, 180],
        lightColor: '#14776F',
      });
    }

    let permission = await Notifications.getPermissionsAsync();
    if (!permission.granted) permission = await Notifications.requestPermissionsAsync();
    if (!permission.granted) throw new LearningReminderError('permission-denied');
  }

  const existing = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(existing
    .filter(item => item.content.data?.[FEATURE_KEY] === FEATURE_VALUE)
    .map(item => Notifications.cancelScheduledNotificationAsync(item.identifier)));

  if (enabled) {
    const [hour, minute] = reminderTime.split(':').map(Number);
    const content = {
      title: language === 'ar' ? 'حان وقت خطوة تعلم جديدة' : 'Time for your next learning step',
      body: language === 'ar' ? 'جلسة اليوم جاهزة في مسارك. خطوة واحدة تكفي.' : 'Open Masarak and keep going. One small step is enough.',
      data: { [FEATURE_KEY]: FEATURE_VALUE },
    };
    const channel = Platform.OS === 'android' ? { channelId: CHANNEL_ID } : {};
    const schedule = await readLearningSchedule().catch(() => null);
    try {
      if (schedule?.weekdays.length) {
        // Expo numbers weekdays 1–7 starting Sunday; the schedule stores 0–6 starting Sunday.
        for (const day of schedule.weekdays) {
          await Notifications.scheduleNotificationAsync({ content, trigger: { type: SchedulableTriggerInputTypes.WEEKLY, weekday: day + 1, hour, minute, ...channel } });
        }
      } else {
        await Notifications.scheduleNotificationAsync({ content, trigger: { type: SchedulableTriggerInputTypes.DAILY, hour, minute, ...channel } });
      }
    } catch { throw new LearningReminderError('schedule-failed'); }
  }

  await AsyncStorage.setItem(STORAGE_KEY, enabled ? 'true' : 'false');
  await AsyncStorage.setItem(TIME_KEY, reminderTime);
  return enabled;
}
