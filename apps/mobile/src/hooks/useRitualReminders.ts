import { useEffect, useRef } from 'react';
import { useAuth } from '@clerk/clerk-expo';
import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { localDay, parseSavedReminders, reminderOpened } from '@tnsi/core';
import {
  openedReminder,
  setRitualReminders,
  syncAllRitualReminders,
} from '@/lib/ritual-notifications';
import { keepRitualReminders, readRitual } from '@/lib/ritual-store';

/** Notes that this day's reminder was opened, so it does not count as missed. */
export function markReminderOpened(userId: string, slug: string, day: Date): void {
  const stored = readRitual(userId, slug);
  const ritual = stored?.data.exercise.ritual;
  const saved = ritual && parseSavedReminders(stored.reminders, ritual.reminders);
  if (!ritual || !saved?.daily) return;
  const next = reminderOpened(ritual.reminders, saved, localDay(day), new Date());
  if (next === saved) return;
  keepRitualReminders(userId, slug, next);
  setRitualReminders(slug, ritual.reminders, next).catch(() => undefined);
}

/**
 * Once, at the root of the app: keeps the waiting reminders those of the member who is signed in, and
 * opens the right screen when one is tapped, including when the tap is what started the app.
 */
export function useRitualReminders(): void {
  const { isLoaded, isSignedIn, userId } = useAuth();
  const router = useRouter();
  const response = Notifications.useLastNotificationResponse();
  const handled = useRef<Notifications.NotificationResponse | null>(null);

  useEffect(() => {
    if (!isLoaded) return;
    syncAllRitualReminders(isSignedIn ? userId : null).catch(() => undefined);
  }, [isLoaded, isSignedIn, userId]);

  useEffect(() => {
    if (!response || !isLoaded || !isSignedIn || handled.current === response) return;
    handled.current = response;
    const opened = openedReminder(response);
    Notifications.clearLastNotificationResponse();
    if (!opened) return;
    if (opened.daily) markReminderOpened(userId, opened.slug, opened.sentAt);
    router.push({
      pathname: '/practices/exercise/[slug]',
      // `at` makes each tap a fresh visit, even when that ritual is already on screen.
      params: { slug: opened.slug, open: opened.open, at: String(opened.sentAt.getTime()) },
    });
  }, [response, isLoaded, isSignedIn, userId, router]);
}
