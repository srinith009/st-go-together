import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { eventById, student } from '@/data/mock';
import { track } from '@/lib/analytics';
import { scheduleReminder, shareText } from '@/lib/notify';
import { useStore } from '@/lib/store';
import { C, R } from '@/lib/theme';
import { Avatar, Btn, Card, Empty, Row, Screen, T, Tag, TopBar } from '@/ui/kit';

const STATUS = ['On the way 🚇', 'Confirmed ✓', 'Reached spot 📍'];

export default function EventDay() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const e = eventById(String(id));
  const { bookings, myGroupFor, onTheWay, setOnTheWay, checkIn, finishEvent, showToast, profile } = useStore();
  const b = bookings[e.id];
  const g = myGroupFor(e.id);
  const [now, setNow] = useState(Date.now());
  const [scanning, setScanning] = useState(false);
  const [reminding, setReminding] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  if (!b) {
    return (
      <Screen header={<TopBar title="Event day" />}>
        <Empty icon="ticket-outline" title="No ticket yet" sub="Book this event to unlock event-day mode." action={<Btn label="Book ticket" onPress={() => router.replace('/book/' + e.id)} />} />
      </Screen>
    );
  }

  const left = Math.max(0, b.startsAt - now);
  const h = Math.floor(left / 3600000);
  const m = Math.floor((left % 3600000) / 60000);
  const sec = Math.floor((left % 60000) / 1000);
  const checked = b.status !== 'booked';

  const remind = async () => {
    setReminding(true);
    const ok = await scheduleReminder(
      `⏰ ${g ? g.name : e.title}`,
      g ? `Your group meets at ${g.meetPoint} at ${g.meetTime}. ${g.memberIds.length - 1} others confirmed. Don't be late!` : `${e.title} starts at ${e.time}. Leave on time!`,
      5
    );
    setReminding(false);
    showToast(ok ? 'Reminder set! It will pop up in 5 seconds.' : 'Notifications are off. Allow them in settings.', ok ? 'success' : 'error');
  };

  const shareTrip = () => {
    track('share_trip', { eventId: e.id });
    return shareText(
      `Hi Amma 👋 I'm going to ${e.title} at ${e.venue}, ${e.area} today (${e.time} – ${e.endsAt}).\n` +
        (g ? `I'm going with a group of ${g.memberIds.length} students I found on Student Tribe. We meet at ${g.meetPoint} at ${g.meetTime} and come back together towards ${g.returnTo}.\n` : '') +
        `I'll send "Reached home" when I'm back. ❤️ – ${profile.name.split(' ')[0]}`
    );
  };

  const scan = () => {
    setScanning(true);
    setTimeout(() => {
      checkIn(e.id);
      setScanning(false);
      showToast('Checked in! +20 st. coins 🎉');
    }, 1400);
  };

  return (
    <Screen header={<TopBar title="Event day" />}>
      <Card style={{ alignItems: 'center', borderColor: C.orange }}>
        <T style={{ color: C.sub }}>{e.emoji} {e.title}</T>
        {checked ? (
          <T style={{ fontSize: 30, fontWeight: '900', marginTop: 8, color: C.green }}>You're in! 🎉</T>
        ) : (
          <>
            <T style={{ fontSize: 40, fontWeight: '900', marginTop: 6, fontVariant: ['tabular-nums'] }}>
              {String(h).padStart(2, '0')}:{String(m).padStart(2, '0')}:{String(sec).padStart(2, '0')}
            </T>
            <T style={{ color: C.sub }}>until the event starts</T>
          </>
        )}
      </Card>

      {g ? (
        <Card style={{ marginTop: 14 }}>
          <Row>
            <Ionicons name="people" size={20} color={C.orange} />
            <T style={{ fontWeight: '800', marginLeft: 8, flex: 1 }}>{g.name}</T>
            <T style={{ color: C.orange, fontWeight: '700' }} onPress={() => router.push(`/group/${g.id}`)}>Chat →</T>
          </Row>
          <T style={{ fontSize: 18, fontWeight: '900', marginTop: 10 }}>📍 {g.meetPoint}</T>
          <T style={{ color: C.sub, marginTop: 2 }}>Meet at {g.meetTime} · back together at {e.endsAt}</T>
          <View style={{ marginTop: 12 }}>
            {g.memberIds.map((mid, i) => {
              const p = student(mid);
              const st = mid === 'me' ? (checked ? 'Checked in ✓' : onTheWay[g.id] ? 'On the way 🚇' : 'Not started yet') : checked ? 'Checked in ✓' : STATUS[i % STATUS.length];
              return (
                <Row key={mid} style={{ paddingVertical: 6 }}>
                  <Avatar p={p} size={32} />
                  <T style={{ marginLeft: 10, flex: 1, fontWeight: '600' }}>{mid === 'me' ? 'You' : p.name.split(' ')[0]}</T>
                  <T style={{ color: st.includes('Not') ? C.dim : C.green, fontSize: 13, fontWeight: '700' }}>{st}</T>
                </Row>
              );
            })}
          </View>
          {!checked && !onTheWay[g.id] && (
            <Btn
              kind="green"
              label="I'm on my way"
              icon="walk"
              style={{ marginTop: 12, height: 48 }}
              onPress={() => {
                setOnTheWay(g.id);
                showToast('Your group knows you are on the way 🚇');
              }}
            />
          )}
        </Card>
      ) : (
        <Card style={{ marginTop: 14, borderColor: C.gold }}>
          <T style={{ fontWeight: '800' }}>Going alone today?</T>
          <T style={{ color: C.sub, marginTop: 4, fontSize: 13 }}>There's still time to join a group meeting near you.</T>
          <Btn label="Find a group" style={{ marginTop: 12, height: 46 }} onPress={() => router.push(`/groups/${e.id}`)} />
        </Card>
      )}

      <Row style={{ gap: 10, marginTop: 14 }}>
        <Btn kind="secondary" label="Remind me" icon="notifications" loading={reminding} style={{ flex: 1 }} onPress={remind} />
        <Btn kind="secondary" label="Share trip" icon="shield-checkmark" style={{ flex: 1 }} onPress={shareTrip} />
      </Row>
      <T style={{ color: C.dim, fontSize: 12, marginTop: 8, textAlign: 'center' }}>Share trip sends your plan to a parent on WhatsApp</T>

      <T style={{ fontWeight: '800', fontSize: 17, marginTop: 24, marginBottom: 10 }}>Check-in</T>
      <Card style={{ alignItems: 'center' }}>
        {checked ? (
          <>
            <View style={{ width: 70, height: 70, borderRadius: 35, backgroundColor: C.greenSoft, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="checkmark-done" size={36} color={C.green} />
            </View>
            <T style={{ fontWeight: '800', fontSize: 17, marginTop: 10 }}>Checked in · Enjoy the show!</T>
            <Tag label="+20 st. coins" color={C.gold} />
            {b.status === 'checked_in' && (
              <Btn
                label="Event over? Wrap up with your crew"
                icon="moon"
                style={{ marginTop: 16, alignSelf: 'stretch' }}
                onPress={() => {
                  finishEvent(e.id);
                  router.replace(`/crew/${e.id}`);
                }}
              />
            )}
          </>
        ) : (
          <>
            <View style={{ backgroundColor: '#fff', padding: 12, borderRadius: R.md }}>
              <QRCode value={`st-ticket:${b.ticketId}:${e.id}`} size={150} />
            </View>
            <T style={{ marginTop: 8, fontWeight: '800', letterSpacing: 2 }}>#{b.ticketId}</T>
            <Btn label={scanning ? 'Scanning at gate…' : 'Scan at gate (demo)'} icon="scan" loading={scanning} style={{ marginTop: 14, alignSelf: 'stretch' }} onPress={scan} />
          </>
        )}
      </Card>
    </Screen>
  );
}
