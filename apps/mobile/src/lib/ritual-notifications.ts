import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import {
  isExerciseSlug,
  parseSavedReminders,
  plannedReminders,
  type PlannedReminder,
  type RitualReminders,
  type SavedReminders,
} from '@tnsi/core';
import { storedRituals } from './ritual-store';

/**
 * A ritual's reminders as notifications the phone sends itself: nothing goes through a server, and no
 * push service is used. What to send and when is decided by `plannedReminders` in core.
 *
 * iPhones keep at most 64 waiting notifications per app. The four rituals use 60 at the very most;
 * check that total before adding another ritual with a seven-day reminder.
 */
const PREFIX = 'ritual:';
const CHANNEL = 'reminders';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

/** Android needs the channel before it will even ask for permission. */
async function prepareChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Reminders',
    importance: Notifications.AndroidImportance.DEFAULT,
    // The words never name a ritual, so they are fine on a locked screen.
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
  });
}

/** Asks the phone's own permission question if it has not been answered yet. */
export async function allowReminders(): Promise<boolean> {
  await prepareChannel();
  const now = await Notifications.getPermissionsAsync();
  if (now.granted) return true;
  if (!now.canAskAgain) return false;
  const asked = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowSound: false, allowBadge: false },
  });
  return asked.granted;
}

function triggerFor(t: PlannedReminder['trigger']): Notifications.NotificationTriggerInput {
  const types = Notifications.SchedulableTriggerInputTypes;
  if (t.type === 'date') return { type: types.DATE, date: t.at, channelId: CHANNEL };
  const time = { hour: t.hour, minute: t.minute, channelId: CHANNEL };
  return t.type === 'daily'
    ? { type: types.DAILY, ...time }
    : { type: types.WEEKLY, weekday: t.weekday, ...time };
}

async function cancelStartingWith(prefix: string): Promise<void> {
  const waiting = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    waiting
      .filter((n) => n.identifier.startsWith(prefix))
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
}

// One at a time: two changes at once could otherwise cancel or repeat each other's reminders.
let queue: Promise<void> = Promise.resolve();
const inTurn = (run: () => Promise<void>): Promise<void> => {
  const next = queue.then(run);
  queue = next.catch(() => undefined);
  return next;
};

async function schedule(
  slug: string,
  reminders: RitualReminders,
  saved: SavedReminders | null,
): Promise<void> {
  await cancelStartingWith(`${PREFIX}${slug}:`);
  if (!saved) return;
  for (const p of plannedReminders(reminders, saved, new Date())) {
    await Notifications.scheduleNotificationAsync({
      identifier: `${PREFIX}${slug}:${p.id}`,
      content: { title: p.title, body: p.body, data: { ritual: slug, open: p.opens } },
      trigger: triggerFor(p.trigger),
    });
  }
}

/** Makes what is waiting on the phone match these choices; `null` stops them all. */
export const setRitualReminders = (
  slug: string,
  reminders: RitualReminders,
  saved: SavedReminders | null,
): Promise<void> => inTurn(() => schedule(slug, reminders, saved));

/**
 * On every start and sign-in: this member's reminders, and nobody else's. Never asks for permission.
 * Signed out (`null`), the phone sends nothing.
 */
export const syncAllRitualReminders = (userId: string | null): Promise<void> =>
  inTurn(async () => {
    await cancelStartingWith(PREFIX);
    if (!userId || !(await Notifications.getPermissionsAsync()).granted) return;
    await prepareChannel();
    for (const { data, reminders } of storedRituals(userId)) {
      const ritual = data.exercise.ritual;
      const saved = ritual && parseSavedReminders(reminders, ritual.reminders);
      if (ritual && saved) await schedule(data.exercise.slug, ritual.reminders, saved);
    }
  });

/** What a tapped notification should open, or `null` when it is not one of ours. */
export function openedReminder(
  response: Notifications.NotificationResponse,
): { slug: string; open: string; sentAt: Date; daily: boolean } | null {
  const { request, date } = response.notification;
  const slug = request.content.data?.ritual;
  const open = request.content.data?.open;
  if (!request.identifier.startsWith(PREFIX) || !isExerciseSlug(slug)) return null;
  return {
    slug,
    open: typeof open === 'string' ? open : 'start',
    // Seconds on some platforms, milliseconds on others.
    sentAt: new Date(date < 1e12 ? date * 1000 : date),
    daily: request.identifier.startsWith(`${PREFIX}${slug}:daily-`),
  };
}
