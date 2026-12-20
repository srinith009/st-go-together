import { AppState, Dimensions } from 'react-native';

import { post } from '@/lib/api';

/**
 * Live session replay: while someone is watching the backend console, the app streams
 * low-res screen frames (~1 fps) so the session can be watched live and replayed.
 * Taps and custom events are sent separately by analytics.ts and drawn on top.
 */
let live = false;
let timer: ReturnType<typeof setInterval> | null = null;
let busy = false;
let screenName = 'Home';

export function setReplayScreen(name: string) {
  screenName = name;
}

async function grab() {
  if (busy || AppState.currentState !== 'active') return;
  busy = true;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { captureScreen } = require('react-native-view-shot');
    const { width, height } = Dimensions.get('window');
    const w = 300;
    const img: string = await captureScreen({ format: 'jpg', quality: 0.4, result: 'base64', width: w, height: Math.round((height / width) * w) });
    await post('/api/frame', { img, screen: screenName, at: Date.now(), ratio: height / width });
  } catch {
    // capture not available (e.g. web) – ignore
  } finally {
    busy = false;
  }
}

export function setLive(on: boolean) {
  if (on === live) return;
  live = on;
  if (timer) clearInterval(timer);
  timer = null;
  if (on) {
    grab();
    timer = setInterval(grab, 900);
  }
}
