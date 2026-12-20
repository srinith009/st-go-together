import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { AUTO_REPLIES, GROUPS, Group, ME, Msg, eventById, student } from '@/data/mock';
import { connectLive, post } from '@/lib/api';
import { track } from '@/lib/analytics';
import { notifyNow } from '@/lib/notify';
import { setLive } from '@/lib/replay';

export type Booking = {
  qty: number;
  mode: 'solo' | 'friends';
  ticketId: string;
  status: 'booked' | 'checked_in' | 'done';
  reachedHome?: boolean;
  startsAt: number;
};

export type Experience = { id: string; role: string; company: string; type: string; start: string; end: string; location: string };
export type Education = { id: string; school: string; degree: string; branch: string; start: string; end: string };
export type Profile = {
  name: string;
  handle: string;
  title: string;
  bio: string;
  tags: string[];
  dob: string;
  photoUri?: string;
  experience: Experience[];
  education: Education[];
  skills: string[];
  resume?: { name: string; size: number; at: number } | null;
  coverLetter?: string;
};
export type Notif = { id: string; type: 'request' | 'message' | 'accepted' | 'system'; title: string; body: string; at: number; read: boolean; route?: string; personId?: string };
export type Banner = { id: number; title: string; body: string; route?: string; personId?: string } | null;

type State = {
  profile: Profile;
  interests: string[];
  coins: number;
  bookings: Record<string, Booking>;
  joined: Record<string, boolean>;
  customGroups: Group[];
  extraMsgs: Record<string, Msg[]>;
  connections: string[];
  pending: string[];
  incoming: { id: string; note: string; at: number }[];
  notifs: Notif[];
  prefs: { requests: boolean; messages: boolean };
  affinity: Record<string, number>;
  viewed: Record<string, number>;
  memories: Record<string, string[]>;
  tribes: string[];
  onTheWay: Record<string, boolean>;
};

const initial: State = {
  profile: {
    name: ME.name,
    handle: ME.handle,
    title: 'Student',
    bio: ME.bio,
    tags: ['Tech', 'Music', 'Startups'],
    dob: '14-11-2006',
    experience: [{ id: 'x1', role: 'Video editing', company: 'E commerce', type: 'freelance', start: 'Jun 2026', end: 'Jun 2026', location: 'Hyderabad' }],
    education: [{ id: 'ed1', school: 'CMR COLLEGE OF ENGINEERING AND TECHNOLOGY', degree: 'Graduation', branch: 'CSM', start: '2024', end: 'Present' }],
    skills: ['Python', 'Communication', 'Java', 'AI / ML', 'Video Editing', 'Machine Learning'],
    resume: null,
    coverLetter: '',
  },
  interests: ME.interests,
  coins: 111,
  bookings: {},
  joined: {},
  customGroups: [],
  extraMsgs: {},
  connections: [],
  pending: [],
  incoming: [],
  notifs: [],
  prefs: { requests: true, messages: true },
  affinity: {},
  viewed: {},
  memories: {},
  tribes: [],
  onTheWay: {},
};

type Toast = { text: string; kind: 'success' | 'error' | 'info'; id: number } | null;
type Activity = { id: number; text: string; at: number };

type Ctx = State & {
  ready: boolean;
  online: boolean;
  toast: Toast;
  lastActivity: Activity | null;
  typing: Record<string, string | undefined>;
  stats: (eventId: string, fallback: { going: number; solo: number }) => { going: number; solo: number };
  showToast: (text: string, kind?: 'success' | 'error' | 'info') => void;
  saveProfile: (p: Partial<Profile>) => void;
  toggleInterest: (i: string) => void;
  book: (eventId: string, qty: number, mode: 'solo' | 'friends') => void;
  groupsFor: (eventId: string) => Group[];
  groupById: (id: string) => Group | undefined;
  myGroupFor: (eventId: string) => Group | undefined;
  joinGroup: (gid: string) => { ok: boolean; error?: string };
  leaveGroup: (gid: string) => void;
  createGroup: (g: Omit<Group, 'id' | 'hostId' | 'memberIds' | 'messages' | 'name'> & { name?: string }) => { ok: boolean; id?: string; error?: string };
  messagesFor: (gid: string) => Msg[];
  sendMsg: (gid: string, text: string) => void;
  setOnTheWay: (gid: string) => void;
  checkIn: (eventId: string) => void;
  finishEvent: (eventId: string) => void;
  markReachedHome: (eventId: string) => void;
  requestConnect: (id: string, note: string) => void;
  connectionStatus: (id: string) => 'none' | 'pending' | 'connected' | 'incoming';
  respondRequest: (id: string, accept: boolean) => void;
  banner: Banner;
  dismissBanner: () => void;
  unread: number;
  markAllRead: () => void;
  setPref: (k: 'requests' | 'messages', v: boolean) => void;
  setActiveGroup: (gid: string | null) => void;
  learn: (eventId: string, weight: number, reason: string) => void;
  addMemory: (gid: string, uris?: string[]) => void;
  makeTribe: (gid: string) => void;
  reset: () => void;
};

const StoreCtx = createContext<Ctx | null>(null);
const KEY = 'st-go-together-v3';
const MEMORY_EMOJIS = ['🎸', '📸', '🤳', '🎶', '✨', '🔥', '🥳', '🌃'];

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [s, setS] = useState<State>(initial);
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState<Toast>(null);
  const [online, setOnline] = useState(false);
  const [liveStats, setLiveStats] = useState<Record<string, { going: number; solo: number }>>({});
  const [liveMembers, setLiveMembers] = useState<Record<string, string[]>>({});
  const [serverMsgs, setServerMsgs] = useState<Record<string, Msg[]>>({});
  const [typing, setTyping] = useState<Record<string, string | undefined>>({});
  const [lastActivity, setLastActivity] = useState<Activity | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onlineRef = useRef(false);
  const [banner, setBanner] = useState<Banner>(null);
  const bannerTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stateRef = useRef<State>(initial);
  stateRef.current = s;
  const activeGroupRef = useRef<string | null>(null);

  const pushNotif = useCallback((n: Omit<Notif, 'id' | 'at' | 'read'>) => {
    const item: Notif = { ...n, id: 'n' + Date.now() + Math.random(), at: Date.now(), read: false };
    setS((p) => ({ ...p, notifs: [item, ...p.notifs].slice(0, 50) }));
    if (AppState.currentState !== 'active') {
      notifyNow(n.title, n.body);
    } else {
      if (bannerTimer.current) clearTimeout(bannerTimer.current);
      setBanner({ id: Date.now(), title: n.title, body: n.body, route: n.route, personId: n.personId });
      bannerTimer.current = setTimeout(() => setBanner(null), 4500);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
  }, []);

  const learn = useCallback((eventId: string, weight: number, reason: string) => {
    const e = eventById(eventId);
    setS((p) => {
      const affinity = { ...p.affinity };
      e.interests.forEach((i) => (affinity[i] = (affinity[i] || 0) + weight));
      const viewed = reason === 'view' ? { ...p.viewed, [eventId]: (p.viewed[eventId] || 0) + 1 } : p.viewed;
      return { ...p, affinity, viewed };
    });
    post('/api/learn', { eventId, weight, reason, interests: e.interests });
  }, []);

  const receiveRequest = useCallback(
    (from: string, note: string) => {
      const cur = stateRef.current;
      if (cur.connections.includes(from) || cur.incoming.some((x) => x.id === from)) return;
      if (cur.pending.includes(from)) {
        // they also requested us -> instant connect
        setS((p) => ({ ...p, pending: p.pending.filter((x) => x !== from), connections: [...p.connections, from] }));
        return;
      }
      setS((p) => ({ ...p, incoming: [{ id: from, note, at: Date.now() }, ...p.incoming] }));
      if (cur.prefs.requests) {
        const who = student(from).name;
        pushNotif({ type: 'request', title: `🤝 ${who} wants to connect`, body: note, route: `/person/${from}`, personId: from });
      }
    },
    [pushNotif]
  );

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => {
        if (v) {
          const saved = JSON.parse(v);
          setS({ ...initial, ...saved, affinity: saved.affinity || {}, viewed: saved.viewed || {}, prefs: { ...initial.prefs, ...(saved.prefs || {}) }, profile: { ...initial.profile, ...(saved.profile || {}) } });
        }
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (!ready) return;
    AsyncStorage.setItem(KEY, JSON.stringify(s)).catch(() => {});
  }, [s, ready]);

  const showToast = useCallback((text: string, kind: 'success' | 'error' | 'info' = 'success') => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ text, kind, id: Date.now() });
    if (kind === 'error') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    toastTimer.current = setTimeout(() => setToast(null), 2800);
  }, []);

  // ---------- realtime ----------
  useEffect(() => {
    const stop = connectLive(
      (m) => {
        if (m.type === 'live') {
          setLive(!!m.on);
        } else if (m.type === 'hello') {
          setLive(!!m.live);
          setLiveStats(m.stats || {});
          const mem: Record<string, string[]> = {};
          (m.groups || []).forEach((g: { id: string; memberIds: string[]; custom?: Group }) => (mem[g.id] = g.memberIds));
          setLiveMembers(mem);
          setServerMsgs(m.messages || {});
          if (m.activity?.length) setLastActivity(m.activity[m.activity.length - 1]);
        } else if (m.type === 'stats') {
          setLiveStats((p) => ({ ...p, [m.eventId]: { going: m.going, solo: m.solo } }));
        } else if (m.type === 'group') {
          setLiveMembers((p) => ({ ...p, [m.id]: m.memberIds }));
          if (m.custom) {
            setS((p) => ({ ...p, customGroups: p.customGroups.map((g) => (g.id === m.id ? { ...g, memberIds: m.memberIds } : g)) }));
          }
        } else if (m.type === 'message') {
          setServerMsgs((p) => {
            const list = p[m.groupId] || [];
            if (list.some((x) => x.id === m.msg.id)) return p;
            return { ...p, [m.groupId]: [...list, m.msg] };
          });
          setTyping((p) => ({ ...p, [m.groupId]: undefined }));
          if (m.msg.from !== 'me') {
            Haptics.selectionAsync().catch(() => {});
            const cur = stateRef.current;
            const inGroup = cur.joined[m.groupId];
            if (inGroup && activeGroupRef.current !== m.groupId && cur.prefs.messages) {
              const g = [...GROUPS, ...cur.customGroups].find((x) => x.id === m.groupId);
              pushNotif({ type: 'message', title: `💬 ${student(m.msg.from).name.split(' ')[0]} · ${g?.name || 'Group'}`, body: m.msg.text, route: `/group/${m.groupId}`, personId: m.msg.from });
            }
          }
        } else if (m.type === 'request') {
          receiveRequest(m.from, m.note || 'Hey! Let’s connect 🙌');
        } else if (m.type === 'typing') {
          setTyping((p) => ({ ...p, [m.groupId]: m.from }));
          setTimeout(() => setTyping((p) => (p[m.groupId] === m.from ? { ...p, [m.groupId]: undefined } : p)), 4000);
        } else if (m.type === 'activity') {
          setLastActivity(m.item);
        } else if (m.type === 'connection' && m.status === 'connected') {
          if (!stateRef.current.pending.includes(m.to)) return;
          setS((p) => ({ ...p, pending: p.pending.filter((x) => x !== m.to), connections: p.connections.includes(m.to) ? p.connections : [...p.connections, m.to] }));
          pushNotif({ type: 'accepted', title: `✅ ${student(m.to).name} accepted your request`, body: 'Profile photo and socials are now unlocked', route: `/person/${m.to}`, personId: m.to });
        }
      },
      (on) => {
        onlineRef.current = on;
        setOnline(on);
        if (!on) setLive(false);
      }
    );
    return stop;
  }, [showToast, pushNotif, receiveRequest]);

  // offline fallback: a group member reaches out after you join
  const simulateIncoming = useCallback(
    (gid: string) => {
      if (onlineRef.current) return;
      const g = [...GROUPS, ...stateRef.current.customGroups].find((x) => x.id === gid);
      const from = g?.memberIds.find((x) => x !== 'me' && !stateRef.current.connections.includes(x));
      if (from) setTimeout(() => receiveRequest(from, `Hey! We're in the same Go-Together group for tonight. Let's connect 🙌`), 15000);
    },
    [receiveRequest]
  );

  const allGroups = useCallback((): Group[] => {
    return [...GROUPS, ...s.customGroups].map((g) => {
      const base = (liveMembers[g.id] || g.memberIds).filter((x) => x !== 'me');
      return { ...g, memberIds: s.joined[g.id] ? [...base, 'me'] : base };
    });
  }, [s.customGroups, s.joined, liveMembers]);

  const groupsFor = useCallback((eventId: string) => allGroups().filter((g) => g.eventId === eventId), [allGroups]);
  const groupById = useCallback((id: string) => allGroups().find((g) => g.id === id), [allGroups]);
  const myGroupFor = useCallback(
    (eventId: string) => allGroups().find((g) => g.eventId === eventId && g.memberIds.includes('me')),
    [allGroups]
  );

  const value: Ctx = useMemo(
    () => ({
      ...s,
      ready,
      online,
      toast,
      typing,
      lastActivity,
      stats: (eventId, fallback) => liveStats[eventId] || fallback,
      showToast,
      saveProfile: (p) => setS((x) => ({ ...x, profile: { ...x.profile, ...p } })),
      toggleInterest: (i) => {
        track('interest_toggle', { interest: i, on: !s.interests.includes(i) });
        setS((p) => ({ ...p, interests: p.interests.includes(i) ? p.interests.filter((x) => x !== i) : [...p.interests, i] }));
      },
      learn,
      book: (eventId, qty, mode) => {
        const ticketId = 'ST' + Math.random().toString(36).slice(2, 8).toUpperCase();
        setS((p) => ({
          ...p,
          coins: p.coins + 10,
          bookings: { ...p.bookings, [eventId]: { qty, mode, ticketId, status: 'booked', startsAt: Date.now() + 1000 * 60 * 95 } },
        }));
        post('/api/book', { eventId, qty, mode, ticketId });
        track('event_book', { eventId, mode, qty });
        learn(eventId, 4, 'book');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      },
      groupsFor,
      groupById,
      myGroupFor,
      joinGroup: (gid) => {
        const g = groupById(gid);
        if (!g) return { ok: false, error: 'Group not found' };
        if (!s.bookings[g.eventId]) return { ok: false, error: 'Book your ticket first to join a group' };
        const mine = myGroupFor(g.eventId);
        if (mine && mine.id !== gid) return { ok: false, error: `You are already in "${mine.name}". Leave it first.` };
        if (g.memberIds.length >= g.maxSize) return { ok: false, error: 'This group is full. Try another or start one.' };
        if (g.filters.includes('girls') && ME.gender !== 'F') return { ok: false, error: 'This is a girls-only group' };
        if (g.collegeOnly && g.collegeOnly !== ME.college) return { ok: false, error: `Only ${g.collegeOnly} students can join this group` };
        setS((p) => ({ ...p, joined: { ...p.joined, [gid]: true }, coins: p.coins + 5 }));
        post('/api/join', { groupId: gid });
        track('group_join', { groupId: gid, eventId: g.eventId, area: g.area });
        learn(g.eventId, 2, 'join');
        if (!onlineRef.current) {
          const host = g.memberIds.find((x) => x !== 'me');
          if (host)
            setTimeout(() => {
              const msg: Msg = { id: 'w' + Date.now(), from: host, text: `Welcome ${ME.name.split(' ')[0]}! 👋 We meet at ${g.meetPoint}, ${g.meetTime}.`, at: Date.now() };
              setS((p) => ({ ...p, extraMsgs: { ...p.extraMsgs, [gid]: [...(p.extraMsgs[gid] || []), msg] } }));
            }, 2500);
        }
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        return { ok: true };
      },
      leaveGroup: (gid) => {
        setS((p) => {
          const joined = { ...p.joined };
          delete joined[gid];
          return { ...p, joined, customGroups: p.customGroups.filter((g) => g.id !== gid) };
        });
        post('/api/leave', { groupId: gid });
      },
      createGroup: (g) => {
        if (!s.bookings[g.eventId]) return { ok: false, error: 'Book your ticket first to start a group' };
        const mine = myGroupFor(g.eventId);
        if (mine) return { ok: false, error: `You are already in "${mine.name}"` };
        if (!g.meetPoint.trim()) return { ok: false, error: 'Pick a meeting point' };
        const id = 'c' + Date.now();
        const ng: Group = {
          ...g,
          id,
          name: g.name?.trim() || `${g.meetPoint.split('·')[0].trim()} crew`,
          hostId: 'me',
          memberIds: ['me'],
          messages: [{ id: id + 'm0', from: 'me', text: `Hi! Meeting at ${g.meetPoint}, ${g.meetTime}. Join in 👋`, at: Date.now() }],
        };
        setS((p) => ({ ...p, customGroups: [...p.customGroups, ng], joined: { ...p.joined, [id]: true }, coins: p.coins + 10 }));
        post('/api/groups', { group: ng });
        track('group_create', { eventId: g.eventId, area: g.area });
        learn(g.eventId, 3, 'create');
        if (!onlineRef.current) {
          setTimeout(() => {
            setS((p) => ({
              ...p,
              customGroups: p.customGroups.map((x) => (x.id === id && x.memberIds.length === 1 ? { ...x, memberIds: [...x.memberIds, 's14'] } : x)),
              extraMsgs: { ...p.extraMsgs, [id]: [...(p.extraMsgs[id] || []), { id: id + 'j', from: 's14', text: 'Joined! Can I come along? 🙋', at: Date.now() }] },
            }));
          }, 6000);
        }
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        return { ok: true, id };
      },
      messagesFor: (gid) => {
        const g = groupById(gid);
        const all = [...(g?.messages || []), ...(serverMsgs[gid] || []), ...(s.extraMsgs[gid] || [])];
        const seen = new Set<string>();
        return all.filter((m) => (seen.has(m.id) ? false : (seen.add(m.id), true))).sort((a, b) => a.at - b.at);
      },
      sendMsg: (gid, text) => {
        const msg: Msg = { id: 'u' + Date.now(), from: 'me', text, at: Date.now() };
        setS((p) => ({ ...p, extraMsgs: { ...p.extraMsgs, [gid]: [...(p.extraMsgs[gid] || []), msg] } }));
        post('/api/message', { groupId: gid, from: 'me', text, id: msg.id });
        track('chat_send', { groupId: gid });
        if (!onlineRef.current) {
          const g = groupById(gid);
          const others = (g?.memberIds || []).filter((x) => x !== 'me');
          if (others.length) {
            const from = others[Math.floor(Math.random() * others.length)];
            setTimeout(() => setTyping((p) => ({ ...p, [gid]: from })), 600);
            setTimeout(() => {
              const reply: Msg = { id: 'r' + Date.now(), from, text: AUTO_REPLIES[Math.floor(Math.random() * AUTO_REPLIES.length)], at: Date.now() };
              setTyping((p) => ({ ...p, [gid]: undefined }));
              setS((p) => ({ ...p, extraMsgs: { ...p.extraMsgs, [gid]: [...(p.extraMsgs[gid] || []), reply] } }));
            }, 2200);
          }
        }
      },
      setOnTheWay: (gid) => setS((p) => ({ ...p, onTheWay: { ...p.onTheWay, [gid]: true } })),
      checkIn: (eventId) => {
        setS((p) => ({ ...p, coins: p.coins + 20, bookings: { ...p.bookings, [eventId]: { ...p.bookings[eventId], status: 'checked_in' } } }));
        post('/api/checkin', { eventId });
        track('checkin', { eventId });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      },
      finishEvent: (eventId) =>
        setS((p) => ({ ...p, bookings: { ...p.bookings, [eventId]: { ...p.bookings[eventId], status: 'done' } } })),
      markReachedHome: (eventId) => {
        setS((p) => ({ ...p, coins: p.coins + 10, bookings: { ...p.bookings, [eventId]: { ...p.bookings[eventId], reachedHome: true } } }));
        post('/api/reached-home', { eventId });
        track('reached_home', { eventId });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      },
      requestConnect: (id, note) => {
        if (s.connections.includes(id) || s.pending.includes(id)) return;
        setS((p) => ({ ...p, pending: [...p.pending, id] }));
        post('/api/connect', { to: id, note });
        track('connect_request', { to: id });
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
        if (!onlineRef.current) {
          setTimeout(() => {
            setS((p) => ({ ...p, pending: p.pending.filter((x) => x !== id), connections: p.connections.includes(id) ? p.connections : [...p.connections, id] }));
            pushNotif({ type: 'accepted', title: `✅ ${student(id).name} accepted your request`, body: 'Profile photo and socials are now unlocked', route: `/person/${id}`, personId: id });
          }, 3000);
        }
      },
      connectionStatus: (id) =>
        s.connections.includes(id) ? 'connected' : s.pending.includes(id) ? 'pending' : s.incoming.some((x) => x.id === id) ? 'incoming' : 'none',
      respondRequest: (id, accept) => {
        setS((p) => ({
          ...p,
          incoming: p.incoming.filter((x) => x.id !== id),
          connections: accept && !p.connections.includes(id) ? [...p.connections, id] : p.connections,
        }));
        post('/api/respond', { from: id, accept });
        track(accept ? 'request_accept' : 'request_decline', { from: id });
        if (accept) {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          showToast(`You and ${student(id).name.split(' ')[0]} are connected 🤝`);
        }
      },
      banner,
      dismissBanner: () => setBanner(null),
      unread: s.notifs.filter((n) => !n.read).length + 0,
      markAllRead: () => setS((p) => ({ ...p, notifs: p.notifs.map((n) => ({ ...n, read: true })) })),
      setPref: (k, v) => setS((p) => ({ ...p, prefs: { ...p.prefs, [k]: v } })),
      setActiveGroup: (gid) => {
        activeGroupRef.current = gid;
      },
      addMemory: (gid, uris) =>
        setS((p) => ({
          ...p,
          memories: {
            ...p.memories,
            [gid]: [...(p.memories[gid] || []), ...(uris && uris.length ? uris : [MEMORY_EMOJIS[(p.memories[gid] || []).length % MEMORY_EMOJIS.length]])],
          },
        })),
      makeTribe: (gid) => {
        const g = groupById(gid);
        setS((p) => (p.tribes.includes(gid) ? p : { ...p, tribes: [...p.tribes, gid], coins: p.coins + 15 }));
        post('/api/tribe', { groupId: gid, name: g ? g.name + ' Tribe' : 'Tribe' });
        track('tribe_create', { groupId: gid });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      },
      reset: () => {
        setS((p) => ({ ...initial, profile: p.profile }));
        setServerMsgs({});
        post('/api/reset', {});
      },
    }),
    [s, ready, online, toast, typing, lastActivity, liveStats, serverMsgs, showToast, groupsFor, groupById, myGroupFor, banner, pushNotif, simulateIncoming, learn]
  );

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore() {
  const c = useContext(StoreCtx);
  if (!c) throw new Error('useStore outside provider');
  return c;
}
