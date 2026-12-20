import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { eventById } from '@/data/mock';
import { track } from '@/lib/analytics';
import { addToCalendar, scheduleReminder, shareText } from '@/lib/notify';
import { useStore } from '@/lib/store';
import { C, R } from '@/lib/theme';
import { Btn, Card, IconText, Row, Screen, T, TopBar } from '@/ui/kit';

export default function BookScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const e = eventById(String(id));
  const { bookings, book, myGroupFor, showToast } = useStore();
  const [remindSet, setRemindSet] = useState(false);
  const existing = bookings[e.id];
  const [qty, setQty] = useState(1);
  const [mode, setMode] = useState<'solo' | 'friends' | null>(null);
  const [paying, setPaying] = useState(false);
  const [err, setErr] = useState('');

  if (existing) {
    const mine = myGroupFor(e.id);
    return (
      <Screen
        header={<TopBar title="Your ticket" />}
        footer={
          existing.mode === 'solo' && !mine ? (
            <Btn label="Find a Go-Together group" icon="people" onPress={() => router.replace(`/groups/${e.id}`)} />
          ) : existing.mode === 'friends' ? (
            <Btn
              label="Invite your friends"
              icon="share-social"
              onPress={() => shareText(`I'm going to ${e.title} (${e.date}, ${e.time}) at ${e.venue}! Book on the st. app and let's go together 🎉`)}
            />
          ) : (
            <Btn label="Open my group" icon="people" onPress={() => router.replace(`/group/${mine!.id}`)} />
          )
        }>
        <View style={{ alignItems: 'center', marginTop: 4 }}>
          <View style={{ width: 70, height: 70, borderRadius: 35, backgroundColor: C.greenSoft, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="checkmark" size={40} color={C.green} />
          </View>
          <T style={{ fontSize: 24, fontWeight: '900', marginTop: 12 }}>You're going! 🎉</T>
          <T style={{ color: C.gold, marginTop: 4, fontWeight: '700' }}>+10 st. coins</T>
        </View>
        <Card style={{ marginTop: 20, alignItems: 'center' }}>
          <T style={{ fontWeight: '800', fontSize: 17, textAlign: 'center' }}>{e.title}</T>
          <T style={{ color: C.sub, marginTop: 4 }}>{e.date} · {e.time} · {e.venue}</T>
          <View style={{ backgroundColor: '#fff', padding: 14, borderRadius: 16, marginTop: 16 }}>
            <QRCode value={`st-ticket:${existing.ticketId}:${e.id}`} size={170} />
          </View>
          <T style={{ marginTop: 10, fontWeight: '800', letterSpacing: 2 }}>#{existing.ticketId}</T>
          <T style={{ color: C.sub, fontSize: 13, marginTop: 2 }}>{existing.qty} ticket{existing.qty > 1 ? 's' : ''} · Show this at the gate</T>
        </Card>
        <Row style={{ gap: 10, marginTop: 14 }}>
          <Btn
            kind="secondary"
            label="Add to calendar"
            icon="calendar"
            style={{ flex: 1, height: 50 }}
            onPress={async () => {
              track('calendar_add', { eventId: e.id });
              const ok = await addToCalendar(e, `Student Tribe ticket #${existing.ticketId}${mine ? ` · Meet ${mine.name} at ${mine.meetPoint}, ${mine.meetTime}` : ''}`);
              if (!ok) showToast('Could not open calendar', 'error');
            }}
          />
          <Btn
            kind={remindSet ? 'green' : 'secondary'}
            label={remindSet ? 'Reminder set ✓' : 'Remind me'}
            icon="alarm"
            style={{ flex: 1, height: 50 }}
            onPress={async () => {
              track('reminder_set', { eventId: e.id });
              const ok = await scheduleReminder(`⏰ ${e.title} starts soon`, `${e.time} at ${e.venue}. ${mine ? `Your group meets at ${mine.meetPoint}, ${mine.meetTime}.` : 'Leave on time!'}`, 10);
              setRemindSet(ok);
              showToast(ok ? 'Reminder set · 1 hr before the event (demo: pops in 10s)' : 'Allow notifications to get reminders', ok ? 'success' : 'error');
            }}
          />
        </Row>
        {existing.mode === 'solo' && !mine && (
          <Card style={{ marginTop: 14, borderColor: C.gold }}>
            <T style={{ fontWeight: '800' }}>Going solo? You don't have to go alone.</T>
            <T style={{ color: C.sub, marginTop: 4, lineHeight: 20 }}>{e.solo} others are going solo too. Join a small group meeting near you.</T>
          </Card>
        )}
      </Screen>
    );
  }

  const total = e.price * qty;
  const pay = () => {
    if (!mode) {
      setErr('Tell us how you are going, so we can help you plan.');
      return;
    }
    setErr('');
    setPaying(true);
    setTimeout(() => {
      book(e.id, qty, mode);
      setPaying(false);
    }, 1300);
  };

  return (
    <Screen
      header={<TopBar title="Book ticket" />}
      footer={<Btn label={paying ? 'Processing…' : total ? `Pay ₹${total}` : 'Confirm · FREE'} loading={paying} onPress={pay} />}>
      <Card>
        <T style={{ fontWeight: '800', fontSize: 17 }}>{e.title}</T>
        <IconText icon="calendar-outline" text={`${e.date} · ${e.time}`} />
        <IconText icon="location-outline" text={`${e.venue}, ${e.area}`} />
      </Card>

      <T style={{ fontWeight: '800', fontSize: 17, marginTop: 22 }}>Tickets</T>
      <Row style={{ marginTop: 10, justifyContent: 'space-between' }}>
        <T style={{ color: C.sub }}>{e.price ? `₹${e.price} each` : 'Free entry'}</T>
        <Row style={{ gap: 14 }}>
          <Step icon="remove" onPress={() => setQty(Math.max(1, qty - 1))} />
          <T style={{ fontSize: 20, fontWeight: '900', minWidth: 20, textAlign: 'center' }}>{qty}</T>
          <Step icon="add" onPress={() => setQty(Math.min(5, qty + 1))} />
        </Row>
      </Row>

      <T style={{ fontWeight: '800', fontSize: 17, marginTop: 26 }}>How are you going?</T>
      <T style={{ color: C.sub, marginTop: 4 }}>One quick question, so we can help you plan.</T>
      <Row style={{ gap: 10, marginTop: 12 }}>
        <ModeCard on={mode === 'solo'} emoji="🙋‍♀️" title="Going solo" sub="Help me find people to go with" onPress={() => setMode('solo')} />
        <ModeCard on={mode === 'friends'} emoji="👯" title="With friends" sub="I'll invite my gang" onPress={() => setMode('friends')} />
      </Row>
      {err ? (
        <Row style={{ marginTop: 12 }}>
          <Ionicons name="alert-circle" size={16} color={C.red} />
          <T style={{ color: C.red, marginLeft: 6, fontSize: 13 }}>{err}</T>
        </Row>
      ) : null}
      {mode === 'solo' && (
        <Card style={{ marginTop: 14, backgroundColor: C.goldSoft, borderColor: C.gold }}>
          <T style={{ color: C.gold, fontWeight: '800' }}>✨ {e.solo} students are going solo to this</T>
          <T style={{ color: C.sub, marginTop: 4, fontSize: 13 }}>After booking, join a group meeting near you.</T>
        </Card>
      )}
    </Screen>
  );
}

function Step({ icon, onPress }: { icon: 'add' | 'remove'; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.card2, alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={icon} size={20} color="#fff" />
    </Pressable>
  );
}

function ModeCard({ on, emoji, title, sub, onPress }: { on: boolean; emoji: string; title: string; sub: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={{ flex: 1, padding: 14, borderRadius: R.lg, borderWidth: 2, borderColor: on ? C.orange : C.border, backgroundColor: on ? 'rgba(255,107,0,0.1)' : C.card }}>
      <T style={{ fontSize: 30 }}>{emoji}</T>
      <T style={{ fontWeight: '800', marginTop: 8 }}>{title}</T>
      <T style={{ color: C.sub, fontSize: 12, marginTop: 3 }}>{sub}</T>
    </Pressable>
  );
}
