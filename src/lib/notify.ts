import { Linking, Platform, Share } from 'react-native';

let configured = false;

export async function setupNotifications(): Promise<boolean> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const N = require('expo-notifications');
    if (!configured) {
      N.setNotificationHandler({
        handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
      });
      if (Platform.OS === 'android') {
        await N.setNotificationChannelAsync('reminders', { name: 'Event reminders', importance: N.AndroidImportance.MAX });
        await N.setNotificationChannelAsync('social', { name: 'Messages & connection requests', importance: N.AndroidImportance.HIGH });
      }
      configured = true;
    }
    const cur = await N.getPermissionsAsync();
    if (cur.granted) return true;
    const perm = await N.requestPermissionsAsync();
    return !!perm.granted;
  } catch {
    return false;
  }
}

export async function notifyNow(title: string, body: string) {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const N = require('expo-notifications');
    await setupNotifications();
    await N.scheduleNotificationAsync({ content: { title, body, sound: true }, trigger: { type: N.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 1, channelId: 'social' } });
  } catch {}
}

export async function scheduleReminder(title: string, body: string, seconds = 5): Promise<boolean> {
  try {
    // Lazy require so a missing native module never crashes the app
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const N = require('expo-notifications');
    if (!configured) {
      N.setNotificationHandler({
        handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
      });
      if (Platform.OS === 'android') {
        await N.setNotificationChannelAsync('reminders', { name: 'Event reminders', importance: N.AndroidImportance.MAX });
      }
      configured = true;
    }
    const perm = await N.requestPermissionsAsync();
    if (!perm.granted) return false;
    await N.scheduleNotificationAsync({
      content: { title, body, sound: true },
      trigger: { type: N.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds, channelId: 'reminders' },
    });
    return true;
  } catch {
    return false;
  }
}

export async function shareText(message: string) {
  try {
    await Share.share({ message });
    return true;
  } catch {
    return false;
  }
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function toDate(dateLabel: string, time: string): Date {
  const d = new Date();
  if (dateLabel !== 'Today') {
    const m = dateLabel.match(/(\d+)\s+([A-Za-z]{3})/);
    if (m) {
      const mon = MONTHS.indexOf(m[2]);
      d.setMonth(mon, parseInt(m[1], 10));
      if (mon < new Date().getMonth()) d.setFullYear(d.getFullYear() + 1);
    }
  }
  const t = time.match(/(\d+):(\d+)\s*(AM|PM)/i);
  if (t) {
    let h = parseInt(t[1], 10) % 12;
    if (t[3].toUpperCase() === 'PM') h += 12;
    d.setHours(h, parseInt(t[2], 10), 0, 0);
  }
  return d;
}

export async function addToCalendar(e: { title: string; date: string; time: string; endsAt: string; venue: string; area: string }, notes: string) {
  const start = toDate(e.date, e.time);
  const end = toDate(e.date, e.endsAt);
  if (end <= start) end.setTime(start.getTime() + 3 * 3600 * 1000);
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Cal = require('expo-calendar/legacy');
    await Cal.createEventInCalendarAsync({ title: e.title, startDate: start, endDate: end, location: `${e.venue}, ${e.area}`, notes });
    return true;
  } catch {
    try {
      const fmt = (x: Date) => x.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
      const url =
        'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' +
        encodeURIComponent(e.title) +
        '&dates=' +
        fmt(start) +
        '/' +
        fmt(end) +
        '&location=' +
        encodeURIComponent(`${e.venue}, ${e.area}`) +
        '&details=' +
        encodeURIComponent(notes);
      await Linking.openURL(url);
      return true;
    } catch {
      return false;
    }
  }
}
