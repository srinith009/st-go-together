/* st. Go Together – backend
 * Node.js HTTP REST API + WebSocket realtime + SQLite persistence. Zero npm dependencies.
 * Run: node server/index.js   → http://localhost:4000 (live dashboard)
 */
const http = require('http');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const os = require('os');

const PORT = process.env.PORT || 4000;
const seed = JSON.parse(fs.readFileSync(path.join(__dirname, 'seed.json'), 'utf8'));
const STUDENTS = Object.fromEntries(seed.students.map((s) => [s.id, s]));
STUDENTS.me = seed.me;
const EVENTS = Object.fromEntries(seed.events.map((e) => [e.id, e]));

// ---------- SQLite ----------
let db = null;
try {
  process.removeAllListeners('warning');
  const { DatabaseSync } = require('node:sqlite');
  db = new DatabaseSync(path.join(__dirname, 'gotogether.db'));
  db.exec(`
    CREATE TABLE IF NOT EXISTS bookings (id INTEGER PRIMARY KEY AUTOINCREMENT, event_id TEXT, user_id TEXT, qty INTEGER, mode TEXT, ticket TEXT, at INTEGER);
    CREATE TABLE IF NOT EXISTS memberships (group_id TEXT, user_id TEXT, at INTEGER, PRIMARY KEY (group_id, user_id));
    CREATE TABLE IF NOT EXISTS custom_groups (id TEXT PRIMARY KEY, data TEXT, at INTEGER);
    CREATE TABLE IF NOT EXISTS messages (id TEXT PRIMARY KEY, group_id TEXT, sender TEXT, text TEXT, at INTEGER);
    CREATE TABLE IF NOT EXISTS connections (user_id TEXT, other_id TEXT, status TEXT, note TEXT, at INTEGER, PRIMARY KEY (user_id, other_id));
    CREATE TABLE IF NOT EXISTS tribes (group_id TEXT PRIMARY KEY, name TEXT, at INTEGER);
    CREATE TABLE IF NOT EXISTS checkins (event_id TEXT, user_id TEXT, at INTEGER);
    CREATE TABLE IF NOT EXISTS activity (id INTEGER PRIMARY KEY AUTOINCREMENT, text TEXT, at INTEGER);
    CREATE TABLE IF NOT EXISTS analytics (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT, event TEXT, screen TEXT, x REAL, y REAL, props TEXT, at INTEGER);
  `);
  console.log('✓ SQLite database ready: server/gotogether.db');
} catch (e) {
  console.log('! SQLite not available, using in-memory store:', e.message);
}
const run = (sql, ...p) => {
  try {
    db && db.prepare(sql).run(...p);
  } catch (e) {
    console.log('db error', e.message);
  }
};
const all = (sql, ...p) => {
  try {
    return db ? db.prepare(sql).all(...p) : [];
  } catch {
    return [];
  }
};

// ---------- Live session replay ----------
let frames = [];
let lastFrame = null;

// ---------- Analytics (own pipeline; Microsoft Clarity runs inside the APK) ----------
let A;
function freshAnalytics() {
  return { taps: {}, counts: {}, affinity: {}, views: {}, recent: [] };
}
A = freshAnalytics();
all('SELECT * FROM analytics ORDER BY at DESC LIMIT 3000')
  .reverse()
  .forEach((r) => ingest({ type: r.kind, event: r.event, screen: r.screen, x: r.x, y: r.y, props: JSON.parse(r.props || '{}'), at: r.at }, false));
function ingest(e, persist = true) {
  if (e.type === 'tap') {
    const list = (A.taps[e.screen] = A.taps[e.screen] || []);
    list.push([e.x, e.y]);
    if (list.length > 600) list.shift();
    if (persist) broadcastDash({ type: 'tap', x: e.x, y: e.y, screen: e.screen, at: e.at });
  } else {
    if (persist) broadcastDash({ type: 'aevent', event: e.event, screen: e.screen, props: e.props, at: e.at });
    A.counts[e.event] = (A.counts[e.event] || 0) + 1;
    A.recent.push({ event: e.event, screen: e.screen, props: e.props, at: e.at });
    if (A.recent.length > 60) A.recent.shift();
    if (e.event === 'event_view' && e.props?.eventId) A.views[e.props.eventId] = (A.views[e.props.eventId] || 0) + 1;
  }
  if (persist) run('INSERT INTO analytics (kind, event, screen, x, y, props, at) VALUES (?, ?, ?, ?, ?, ?, ?)', e.type, e.event || '', e.screen || '', e.x ?? null, e.y ?? null, JSON.stringify(e.props || {}), e.at || Date.now());
}

// ---------- In-memory live state ----------
let state;
function freshState() {
  const groups = {};
  seed.groups.forEach((g) => (groups[g.id] = JSON.parse(JSON.stringify(g))));
  const stats = {};
  seed.events.forEach((e) => (stats[e.id] = { going: e.going, solo: e.solo }));
  return { groups, stats, messages: {}, activity: [] };
}
state = freshState();
// restore from DB
all('SELECT data FROM custom_groups').forEach((r) => {
  const g = JSON.parse(r.data);
  state.groups[g.id] = g;
});
all('SELECT group_id, user_id FROM memberships').forEach((r) => {
  const g = state.groups[r.group_id];
  if (g && !g.memberIds.includes(r.user_id)) g.memberIds.push(r.user_id);
});
all('SELECT * FROM messages ORDER BY at').forEach((r) => {
  (state.messages[r.group_id] = state.messages[r.group_id] || []).push({ id: r.id, from: r.sender, text: r.text, at: r.at });
});
all('SELECT event_id, mode FROM bookings').forEach((r) => {
  if (state.stats[r.event_id]) {
    state.stats[r.event_id].going++;
    if (r.mode === 'solo') state.stats[r.event_id].solo++;
  }
});

// ---------- WebSocket (RFC 6455, minimal) ----------
const clients = new Set();
const dashboards = new Set();
function broadcastDash(obj) {
  dashboards.forEach((c) => wsSend(c, obj));
}
function liveChanged() {
  broadcast({ type: 'live', on: dashboards.size > 0 });
}
function wsSend(sock, obj) {
  const data = Buffer.from(JSON.stringify(obj));
  let header;
  if (data.length < 126) header = Buffer.from([0x81, data.length]);
  else if (data.length < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x81;
    header[1] = 126;
    header.writeUInt16BE(data.length, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x81;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(data.length), 2);
  }
  try {
    sock.write(Buffer.concat([header, data]));
  } catch {}
}
function broadcast(obj) {
  clients.forEach((c) => wsSend(c, obj));
}
function handleUpgrade(req, sock) {
  const key = req.headers['sec-websocket-key'];
  if (!key) return sock.destroy();
  const accept = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n');
  sock.setNoDelay(true);
  clients.add(sock);
  let buf = Buffer.alloc(0);
  sock.on('data', (chunk) => {
    buf = Buffer.concat([buf, chunk]);
    while (buf.length >= 2) {
      const opcode = buf[0] & 0x0f;
      const masked = (buf[1] & 0x80) !== 0;
      let len = buf[1] & 0x7f;
      let off = 2;
      if (len === 126) {
        if (buf.length < 4) return;
        len = buf.readUInt16BE(2);
        off = 4;
      } else if (len === 127) {
        if (buf.length < 10) return;
        len = Number(buf.readBigUInt64BE(2));
        off = 10;
      }
      const maskLen = masked ? 4 : 0;
      if (buf.length < off + maskLen + len) return;
      const mask = masked ? buf.slice(off, off + 4) : null;
      const payload = Buffer.from(buf.slice(off + maskLen, off + maskLen + len));
      if (mask) for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i % 4];
      buf = buf.slice(off + maskLen + len);
      if (opcode === 0x8) {
        clients.delete(sock);
        if (dashboards.delete(sock)) liveChanged();
        try {
          sock.end(Buffer.from([0x88, 0]));
        } catch {}
        return;
      }
      if (opcode === 0x9) {
        try {
          sock.write(Buffer.concat([Buffer.from([0x8a, payload.length]), payload]));
        } catch {}
      }
      if (opcode === 0x1) {
        try {
          const msg = JSON.parse(payload.toString());
          if (msg.type === 'ping') wsSend(sock, { type: 'pong', at: Date.now() });
          if (msg.type === 'role' && msg.role === 'dashboard') {
            dashboards.add(sock);
            liveChanged();
            if (lastFrame) wsSend(sock, { type: 'frame', ...lastFrame });
          }
        } catch {}
      }
    }
  });
  const drop = () => {
    clients.delete(sock);
    if (dashboards.delete(sock)) liveChanged();
    broadcast({ type: 'clients', count: clients.size });
  };
  sock.on('close', drop);
  sock.on('error', drop);
  wsSend(sock, { type: 'hello', ...snapshot() });
  broadcast({ type: 'clients', count: clients.size });
}
setInterval(() => clients.forEach((c) => wsSend(c, { type: 'tick', at: Date.now() })), 20000);

// ---------- helpers ----------
const first = (id) => (STUDENTS[id]?.name || 'Someone').split(' ')[0];
const rand = (a) => a[Math.floor(Math.random() * a.length)];
function snapshot() {
  return {
    stats: state.stats,
    groups: Object.values(state.groups).map((g) => ({ id: g.id, memberIds: g.memberIds, custom: !seed.groups.find((x) => x.id === g.id) ? g : undefined })),
    messages: state.messages,
    activity: state.activity.slice(-15),
    clients: clients.size,
    live: dashboards.size > 0,
  };
}
function activity(text) {
  const a = { id: Date.now() + Math.random(), text, at: Date.now() };
  state.activity.push(a);
  if (state.activity.length > 100) state.activity.shift();
  run('INSERT INTO activity (text, at) VALUES (?, ?)', text, a.at);
  broadcast({ type: 'activity', item: a });
  console.log('•', text);
}
function addMessage(groupId, from, text, id) {
  const msg = { id: id || 'srv' + Date.now() + Math.floor(Math.random() * 1000), from, text, at: Date.now() };
  (state.messages[groupId] = state.messages[groupId] || []).push(msg);
  run('INSERT OR IGNORE INTO messages (id, group_id, sender, text, at) VALUES (?, ?, ?, ?, ?)', msg.id, groupId, from, text, msg.at);
  broadcast({ type: 'message', groupId, msg });
  return msg;
}
function botReply(groupId, userText) {
  const g = state.groups[groupId];
  if (!g) return;
  const others = g.memberIds.filter((m) => m !== 'me');
  if (!others.length) return;
  const who = rand(others);
  const t = userText.toLowerCase();
  let reply;
  if (/(where|which gate|location|spot)/.test(t)) reply = `${g.meetPoint}, near the ticket counter. I'll share live location 📍`;
  else if (/(time|when|late|reach)/.test(t)) reply = `Let's be there by ${g.meetTime} sharp ⏰`;
  else if (/(back|return|home|night)/.test(t)) reply = `We all leave together at ${EVENTS[g.eventId]?.endsAt || '10:30 PM'} towards ${g.returnTo}. No one goes alone 💪`;
  else if (/(hi|hey|hello|hii)/.test(t)) reply = rand([`Hey ${first('me')}! Welcome 👋`, 'Heyy 😄 glad you joined!', 'Hi! See you at the meet point 🙌']);
  else if (/(first|nervous|alone|scared)/.test(t)) reply = "Don't worry, half of us are first-timers too. We stick together 🤝";
  else reply = rand(['Haha same 😄', 'Super 🙌', 'Count me in!', "Let's click a group pic at the entry 📸", 'Can’t wait for tonight 🎸', 'True that 💯']);
  setTimeout(() => broadcast({ type: 'typing', groupId, from: who }), 700);
  setTimeout(() => addMessage(groupId, who, reply), 2300);
}

const requested = new Set();
function sendRequest(from, note) {
  if (!from || requested.has(from)) return false;
  requested.add(from);
  run('INSERT OR REPLACE INTO connections (user_id, other_id, status, note, at) VALUES (?, ?, ?, ?, ?)', from, 'me', 'pending', note, Date.now());
  broadcast({ type: 'request', from, note });
  activity(`${STUDENTS[from]?.name} sent ${first('me')} a connection request`);
  return true;
}

// ---------- API ----------
function body(req) {
  return new Promise((res) => {
    let d = '';
    req.on('data', (c) => (d += c));
    req.on('end', () => {
      try {
        res(JSON.parse(d || '{}'));
      } catch {
        res({});
      }
    });
  });
}
function json(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' });
  res.end(JSON.stringify(obj));
}

const routes = {
  'GET /api/health': () => ({ ok: true, db: !!db, clients: clients.size, uptime: process.uptime() }),
  'GET /api/state': () => snapshot(),
  'GET /api/db': () => ({
    bookings: all('SELECT * FROM bookings ORDER BY at DESC LIMIT 10'),
    memberships: all('SELECT * FROM memberships ORDER BY at DESC LIMIT 10'),
    messages: all('SELECT * FROM messages ORDER BY at DESC LIMIT 12'),
    connections: all('SELECT * FROM connections ORDER BY at DESC LIMIT 10'),
    tribes: all('SELECT * FROM tribes ORDER BY at DESC LIMIT 10'),
    counts: {
      bookings: all('SELECT COUNT(*) c FROM bookings')[0]?.c ?? 0,
      memberships: all('SELECT COUNT(*) c FROM memberships')[0]?.c ?? 0,
      messages: all('SELECT COUNT(*) c FROM messages')[0]?.c ?? 0,
      connections: all('SELECT COUNT(*) c FROM connections')[0]?.c ?? 0,
      tribes: all('SELECT COUNT(*) c FROM tribes')[0]?.c ?? 0,
    },
    groups: Object.values(state.groups).map((g) => ({ id: g.id, name: g.name, eventId: g.eventId, members: g.memberIds })),
    students: Object.values(STUDENTS).map((s) => ({ id: s.id, name: s.name })),
  }),
  'POST /api/book': (b) => {
    const st = state.stats[b.eventId];
    if (!st) return { ok: false };
    st.going += b.qty || 1;
    if (b.mode === 'solo') st.solo++;
    run('INSERT INTO bookings (event_id, user_id, qty, mode, ticket, at) VALUES (?, ?, ?, ?, ?, ?)', b.eventId, 'me', b.qty || 1, b.mode, b.ticketId || '', Date.now());
    broadcast({ type: 'stats', eventId: b.eventId, ...st });
    activity(`${first('me')} booked ${EVENTS[b.eventId]?.title} (${b.mode === 'solo' ? 'going solo' : 'with friends'})`);
    return { ok: true, stats: st };
  },
  'POST /api/join': (b) => {
    const g = state.groups[b.groupId];
    if (!g) return { ok: false, error: 'not found' };
    if (!g.memberIds.includes('me')) g.memberIds.push('me');
    run('INSERT OR IGNORE INTO memberships (group_id, user_id, at) VALUES (?, ?, ?)', g.id, 'me', Date.now());
    broadcast({ type: 'group', id: g.id, memberIds: g.memberIds });
    activity(`${first('me')} joined "${g.name}"`);
    const host = g.memberIds.find((m) => m !== 'me');
    if (host) {
      setTimeout(() => broadcast({ type: 'typing', groupId: g.id, from: host }), 1200);
      setTimeout(() => addMessage(g.id, host, `Welcome ${first('me')}! 👋 We meet at ${g.meetPoint}, ${g.meetTime}.`), 2800);
    }
    return { ok: true };
  },
  'POST /api/leave': (b) => {
    const g = state.groups[b.groupId];
    if (g) {
      g.memberIds = g.memberIds.filter((m) => m !== 'me');
      run('DELETE FROM memberships WHERE group_id = ? AND user_id = ?', g.id, 'me');
      broadcast({ type: 'group', id: g.id, memberIds: g.memberIds });
      activity(`${first('me')} left "${g.name}"`);
    }
    return { ok: true };
  },
  'POST /api/groups': (b) => {
    const g = b.group;
    if (!g || !g.id) return { ok: false };
    state.groups[g.id] = g;
    run('INSERT OR REPLACE INTO custom_groups (id, data, at) VALUES (?, ?, ?)', g.id, JSON.stringify(g), Date.now());
    run('INSERT OR IGNORE INTO memberships (group_id, user_id, at) VALUES (?, ?, ?)', g.id, 'me', Date.now());
    activity(`${first('me')} started a group "${g.name}" at ${g.meetPoint}`);
    broadcast({ type: 'group', id: g.id, memberIds: g.memberIds, custom: g });
    // a solo student discovers it and joins
    const candidate = seed.students.find((s) => !g.memberIds.includes(s.id) && (!g.filters.includes('girls') || s.gender === 'F') && (!g.collegeOnly || s.college === g.collegeOnly));
    if (candidate) {
      setTimeout(() => {
        g.memberIds.push(candidate.id);
        run('INSERT OR REPLACE INTO custom_groups (id, data, at) VALUES (?, ?, ?)', g.id, JSON.stringify(g), Date.now());
        broadcast({ type: 'group', id: g.id, memberIds: g.memberIds, custom: g });
        activity(`${candidate.name} (${candidate.college}) joined "${g.name}"`);
        addMessage(g.id, candidate.id, 'Joined! Can I come along? 🙋');
      }, 6000);
    }
    return { ok: true };
  },
  'POST /api/message': (b) => {
    if (!b.groupId || !b.text) return { ok: false };
    addMessage(b.groupId, b.from || 'me', b.text, b.id);
    if ((b.from || 'me') === 'me') botReply(b.groupId, b.text);
    return { ok: true };
  },
  'POST /api/checkin': (b) => {
    run('INSERT INTO checkins (event_id, user_id, at) VALUES (?, ?, ?)', b.eventId, 'me', Date.now());
    activity(`${first('me')} checked in at ${EVENTS[b.eventId]?.venue}`);
    return { ok: true };
  },
  'POST /api/connect': (b) => {
    run('INSERT OR REPLACE INTO connections (user_id, other_id, status, note, at) VALUES (?, ?, ?, ?, ?)', 'me', b.to, 'pending', b.note || '', Date.now());
    activity(`${first('me')} sent a connection request to ${STUDENTS[b.to]?.name}`);
    setTimeout(() => {
      run('UPDATE connections SET status = ? WHERE user_id = ? AND other_id = ?', 'connected', 'me', b.to);
      broadcast({ type: 'connection', to: b.to, status: 'connected' });
      activity(`${STUDENTS[b.to]?.name} accepted ${first('me')}'s request 🤝`);
    }, 3000);
    return { ok: true };
  },
  'POST /api/frame': (b) => {
    if (!b.img) return { ok: false };
    lastFrame = { img: b.img, screen: b.screen, at: b.at || Date.now(), ratio: b.ratio || 2 };
    frames.push(lastFrame);
    if (frames.length > 360) frames.shift();
    broadcastDash({ type: 'frame', ...lastFrame });
    return { ok: true };
  },
  'GET /api/frames': () => ({ frames }),
  'POST /api/admin/reset-analytics': () => {
    run('DELETE FROM analytics');
    A = freshAnalytics();
    frames = [];
    lastFrame = null;
    broadcastDash({ type: 'analytics_reset' });
    return { ok: true };
  },
  'POST /api/track': (b) => {
    (b.events || []).forEach((e) => ingest(e));
    return { ok: true, n: (b.events || []).length };
  },
  'POST /api/learn': (b) => {
    (b.interests || []).forEach((i) => (A.affinity[i] = (A.affinity[i] || 0) + (b.weight || 1)));
    return { ok: true };
  },
  'GET /api/analytics': () => ({
    taps: A.taps,
    counts: A.counts,
    affinity: A.affinity,
    views: Object.entries(A.views).map(([id, n]) => ({ id, title: EVENTS[id]?.title || id, n })).sort((a, b) => b.n - a.n),
    recent: A.recent.slice(-15).reverse(),
    funnel: [
      ['Viewed an event', A.counts.event_view || 0],
      ['Booked a ticket', A.counts.event_book || 0],
      ['Joined / started a group', (A.counts.group_join || 0) + (A.counts.group_create || 0)],
      ['Checked in at venue', A.counts.checkin || 0],
      ['Reached home safely', A.counts.reached_home || 0],
    ],
  }),
  'POST /api/respond': (b) => {
    run('UPDATE connections SET status = ? WHERE user_id = ? AND other_id = ?', b.accept ? 'connected' : 'declined', b.from, 'me');
    activity(`${first('me')} ${b.accept ? 'accepted' : 'declined'} ${STUDENTS[b.from]?.name}'s request`);
    return { ok: true };
  },
  'POST /api/admin/request': (b) => {
    requested.delete(b.from);
    const s = STUDENTS[b.from];
    const shared = (s?.interests || []).filter((i) => (STUDENTS.me.interests || []).includes(i));
    return { ok: sendRequest(b.from, b.note || `Hi ${first('me')}! Saw you on st.${shared.length ? ` We're both into ${shared.join(' & ')}` : ''}. Let's connect 🙌`) };
  },
  'POST /api/tribe': (b) => {
    run('INSERT OR REPLACE INTO tribes (group_id, name, at) VALUES (?, ?, ?)', b.groupId, b.name || '', Date.now());
    activity(`New Tribe created: "${b.name}" 🏕️`);
    return { ok: true };
  },
  'POST /api/reached-home': (b) => {
    activity(`${first('me')} reached home safely after ${EVENTS[b.eventId]?.title} 🏠`);
    return { ok: true };
  },
  'POST /api/reset': () => {
    if (db) db.exec('DELETE FROM bookings; DELETE FROM memberships; DELETE FROM custom_groups; DELETE FROM messages; DELETE FROM connections; DELETE FROM tribes; DELETE FROM checkins; DELETE FROM activity; DELETE FROM analytics;');
    A = freshAnalytics();
    frames = [];
    lastFrame = null;
    state = freshState();
    requested.clear();
    broadcast({ type: 'hello', ...snapshot() });
    activity('Demo reset');
    return { ok: true };
  },
  // dashboard / operator controls
  'POST /api/admin/say': (b) => {
    if (!b.groupId || !b.from || !b.text) return { ok: false };
    broadcast({ type: 'typing', groupId: b.groupId, from: b.from });
    setTimeout(() => addMessage(b.groupId, b.from, b.text), 900);
    return { ok: true };
  },
  'POST /api/admin/booking': (b) => simulateBooking(b.eventId),
  'POST /api/admin/sim': (b) => {
    simOn = !!b.on;
    activity(`Demo simulator ${simOn ? 'ON' : 'OFF'}`);
    return { ok: true, on: simOn };
  },
  'GET /api/admin/sim': () => ({ on: simOn }),
};

function simulateBooking(eventId) {
  const ev = eventId ? EVENTS[eventId] : rand(seed.events);
  const s = rand(seed.students);
  const st = state.stats[ev.id];
  const solo = Math.random() < 0.45;
  st.going++;
  if (solo) st.solo++;
  broadcast({ type: 'stats', eventId: ev.id, ...st });
  activity(`${s.name} from ${s.college} booked ${ev.title}${solo ? ' · going solo' : ''}`);
  return { ok: true };
}
// demo simulator: simulated students booking (can be switched off from the dashboard)
let simOn = true;
setInterval(() => simOn && simulateBooking(Math.random() < 0.6 ? 'e1' : undefined), 14000);

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return json(res, 204, {});
  const url = req.url.split('?')[0];
  if (req.method === 'GET' && url === '/logo.png') {
    res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'max-age=3600' });
    return res.end(fs.readFileSync(path.join(__dirname, 'logo.png')));
  }
  if (req.method === 'GET' && (url === '/' || url === '/dashboard')) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(fs.readFileSync(path.join(__dirname, 'dashboard.html'), 'utf8'));
  }
  const fn = routes[req.method + ' ' + url];
  if (!fn) return json(res, 404, { error: 'not found' });
  const b = req.method === 'POST' ? await body(req) : {};
  try {
    json(res, 200, fn(b));
  } catch (e) {
    json(res, 500, { error: e.message });
  }
});
server.on('upgrade', (req, sock) => (req.url.startsWith('/ws') ? handleUpgrade(req, sock) : sock.destroy()));
server.listen(PORT, '0.0.0.0', () => {
  const ips = Object.values(os.networkInterfaces())
    .flat()
    .filter((i) => i && i.family === 'IPv4' && !i.internal)
    .map((i) => i.address);
  console.log('\n  st. Go Together backend is running');
  console.log('  REST API   : http://localhost:' + PORT + '/api/state');
  console.log('  WebSocket  : ws://localhost:' + PORT + '/ws');
  console.log('  Dashboard  : http://localhost:' + PORT);
  ips.forEach((ip) => console.log('  On network : http://' + ip + ':' + PORT));
  console.log('');
});
