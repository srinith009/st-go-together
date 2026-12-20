import Constants from 'expo-constants';
import { Dimensions, NativeModules } from 'react-native';

import { post } from '@/lib/api';
import { setReplayScreen } from '@/lib/replay';

/**
 * Analytics = Microsoft Clarity (session recordings, heatmaps, custom events – active in the APK build)
 *           + our own event pipeline to the backend (live tap heatmap, funnel, personalisation – works everywhere).
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const extra: any = Constants.expoConfig?.extra || {};
export const CLARITY_PROJECT_ID: string = extra.clarityProjectId || '';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let Clarity: any = null;
let clarityOn = false;
let currentScreen = 'Home';
let currentTab = 'Home';
let queue: object[] = [];
let flushTimer: ReturnType<typeof setTimeout> | null = null;

export function clarityActive() {
  return clarityOn;
}

export function initAnalytics(userId: string) {
  try {
    // Clarity's native module only exists in a real build (APK), never in Expo Go
    if (CLARITY_PROJECT_ID && NativeModules.Clarity) {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      Clarity = require('@microsoft/react-native-clarity');
      Clarity.initialize(CLARITY_PROJECT_ID, {});
      Clarity.setCustomUserId?.(userId);
      Clarity.setCustomTag?.('app', 'st-go-together');
      clarityOn = true;
    }
  } catch {
    clarityOn = false;
  }
  track('app_open', { clarity: clarityOn });
}

function flush() {
  flushTimer = null;
  if (!queue.length) return;
  const batch = queue;
  queue = [];
  post('/api/track', { events: batch });
}

function enqueue(e: object) {
  queue.push(e);
  if (!flushTimer) flushTimer = setTimeout(flush, 250);
}

export function track(event: string, props: Record<string, string | number | boolean | undefined> = {}) {
  try {
    if (clarityOn && Clarity) {
      Clarity.sendCustomEvent(event);
      Object.entries(props).forEach(([k, v]) => v !== undefined && Clarity.setCustomTag?.(`${event}.${k}`, String(v)));
    }
  } catch {}
  enqueue({ type: 'event', event, props, screen: currentScreen, at: Date.now() });
}

export function screen(name: string) {
  if (name === currentScreen) return;
  currentScreen = name;
  setReplayScreen(name);
  try {
    if (clarityOn && Clarity) Clarity.setCurrentScreenName(name);
  } catch {}
  enqueue({ type: 'event', event: 'screen_view', props: { screen: name }, screen: name, at: Date.now() });
}

export function tap(pageX: number, pageY: number) {
  const { width, height } = Dimensions.get('window');
  enqueue({ type: 'tap', x: +(pageX / width).toFixed(3), y: +(pageY / height).toFixed(3), screen: currentScreen, at: Date.now() });
}

export function setTab(name: string) {
  currentTab = name;
  screen(name);
}

export function screenNameFromPath(path: string): string {
  if (path === '/' || path === '') return currentTab;
  const seg = path.split('/').filter(Boolean)[0] || 'Home';
  const map: Record<string, string> = {
    event: 'Event detail',
    book: 'Booking',
    groups: 'Groups list',
    group: 'Group chat',
    'create-group': 'Create group',
    eventday: 'Event day',
    crew: 'Crew (after event)',
    person: 'Person profile',
    tribe: 'Tribe',
    notifications: 'Notifications',
    'edit-profile': 'Edit profile',
    resume: 'Resume',
    'cover-letter': 'Cover letter',
    'edit-section': 'Edit section',
  };
  return map[seg] || seg;
}
