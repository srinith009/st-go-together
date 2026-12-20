import Constants from 'expo-constants';

// Backend runs on the same laptop as the Expo dev server, port 4000.
function backendHost(): string | null {
  const hostUri: string | undefined =
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (Constants.expoConfig as any)?.hostUri || (Constants as any).expoGoConfig?.debuggerHost || (Constants as any).manifest?.debuggerHost;
  if (!hostUri) return null;
  const host = hostUri.split(':')[0];
  if (!host || host.includes('exp.direct') || host.includes('ngrok')) return null;
  return host;
}

const HOST = backendHost();
export const API_BASE = HOST ? `http://${HOST}:4000` : null;
const WS_URL = HOST ? `ws://${HOST}:4000/ws` : null;

export async function post(path: string, body: object) {
  if (!API_BASE) return null;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 4000);
    const r = await fetch(API_BASE + path, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' }, signal: ctrl.signal });
    clearTimeout(t);
    return await r.json();
  } catch {
    return null;
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Handler = (msg: any) => void;

export function connectLive(onMessage: Handler, onStatus: (online: boolean) => void) {
  if (!WS_URL) {
    onStatus(false);
    return () => {};
  }
  let ws: WebSocket | null = null;
  let closed = false;
  let retry: ReturnType<typeof setTimeout> | null = null;
  const open = () => {
    if (closed) return;
    try {
      ws = new WebSocket(WS_URL);
    } catch {
      onStatus(false);
      retry = setTimeout(open, 3000);
      return;
    }
    ws.onopen = () => onStatus(true);
    ws.onmessage = (e) => {
      try {
        onMessage(JSON.parse(String(e.data)));
      } catch {}
    };
    ws.onclose = () => {
      onStatus(false);
      if (!closed) retry = setTimeout(open, 2500);
    };
    ws.onerror = () => {};
  };
  open();
  return () => {
    closed = true;
    if (retry) clearTimeout(retry);
    ws?.close();
  };
}
