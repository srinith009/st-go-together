import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';

import { ME, STUDENTS, eventById } from '@/data/mock';
import { track } from '@/lib/analytics';
import { useStore } from '@/lib/store';
import { C, R } from '@/lib/theme';
import { GroupCard } from '@/ui/group-card';
import { Avatar, AvatarStack, Btn, Card, IconText, Poster, Row, Screen, Section, T, Tag, TopBar } from '@/ui/kit';

export default function EventScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const e = eventById(String(id));
  const { bookings, groupsFor, myGroupFor, stats, learn } = useStore();
  useEffect(() => {
    track('event_view', { eventId: e.id, category: e.category });
    learn(e.id, 1, 'view');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [e.id]);
  const live = stats(e.id, e);
  const booked = bookings[e.id];
  const groups = groupsFor(e.id).filter((g) => !g.filters.includes('girls') || ME.gender === 'F');
  const mine = myGroupFor(e.id);
  const attendees = STUDENTS.filter((s) => s.interests.some((i) => e.interests.includes(i)));
  const sameCollege = attendees.filter((s) => s.college === ME.college);
  const soloFriendlyGroups = groups.filter((g) => g.memberIds.length < g.maxSize).length;

  return (
    <Screen
      header={<TopBar title={e.category} />}
      footer={
        booked ? (
          <Row style={{ gap: 10 }}>
            <Btn kind="secondary" label="My ticket" icon="qr-code" style={{ flex: 1 }} onPress={() => router.push('/book/' + e.id)} />
            <Btn
              label={mine ? 'Open my group' : 'Find a group'}
              icon="people"
              style={{ flex: 1.4 }}
              onPress={() => router.push(mine ? `/group/${mine.id}` : `/groups/${e.id}`)}
            />
          </Row>
        ) : (
          <Btn label={e.price ? `Book ticket · ₹${e.price}` : 'Register · FREE'} icon="ticket" onPress={() => router.push('/book/' + e.id)} />
        )
      }>
      <Poster e={e} height={210} big />
      <Row style={{ flexWrap: 'wrap', marginTop: 8 }}>
        {e.soloLastTime >= 25 && <Tag label="Solo-friendly" />}
        <Tag label={`By ${e.organizer}`} color={C.gold} />
        {booked && <Tag label="You're going ✓" color={C.orange} />}
      </Row>
      <IconText icon="calendar-outline" text={`${e.date} · ${e.time} – ${e.endsAt}`} />
      <IconText icon="location-outline" text={`${e.venue}, ${e.area}`} />
      <T style={{ color: C.sub, marginTop: 12, lineHeight: 21 }}>{e.desc}</T>

      <Section title="Who's going" sub="Only ticket holders can see names" />
      <Card>
        <Row>
          <AvatarStack people={attendees} />
          <T style={{ marginLeft: 10, fontWeight: '800', flex: 1 }}>{live.going} going</T>
        </Row>
        <Row style={{ marginTop: 14, gap: 8 }}>
          <Stat n={e.fromCollege} label={`from ${ME.college}`} color={C.gold} />
          <Stat n={live.solo} label="going solo" color={C.purple} />
          <Stat n={soloFriendlyGroups} label="open groups" color={C.green} />
        </Row>
        {booked ? (
          <View style={{ marginTop: 14 }}>
            <T style={{ color: C.sub, fontSize: 13, marginBottom: 8 }}>People who share your vibe</T>
            {sameCollege.concat(attendees.filter((a) => a.college !== ME.college)).slice(0, 4).map((p) => (
              <Row key={p.id} style={{ paddingVertical: 7 }} onPress={() => router.push(`/person/${p.id}`)}>
                <Avatar p={p} size={36} />
                <View style={{ marginLeft: 10, flex: 1 }}>
                  <T style={{ fontWeight: '700' }}>{p.name}</T>
                  <T style={{ color: C.sub, fontSize: 12 }}>
                    {p.college} · {p.year} · {p.interests.filter((i) => ME.interests.includes(i)).join(', ') || p.interests[0]}
                  </T>
                </View>
                {p.firstTimer && <Tag label="First-timer" color={C.blue} />}
              </Row>
            ))}
          </View>
        ) : (
          <Row style={{ marginTop: 14, backgroundColor: C.card2, padding: 12, borderRadius: R.md }}>
            <Ionicons name="lock-closed" size={16} color={C.sub} />
            <T style={{ color: C.sub, fontSize: 13, marginLeft: 8, flex: 1 }}>Book to see who's going and join a Go-Together group.</T>
          </Row>
        )}
      </Card>

      <Section title="Vibe check" sub="From students who went last time" />
      <Card>
        <Row>
          <T style={{ fontSize: 30, fontWeight: '900' }}>{e.rating}</T>
          <Ionicons name="star" size={20} color={C.gold} style={{ marginLeft: 6 }} />
          <View style={{ marginLeft: 14, flex: 1 }}>
            <T style={{ color: C.sub, fontSize: 13 }}>Crowd: {e.crowd}</T>
            <T style={{ color: C.green, fontSize: 13, marginTop: 2, fontWeight: '700' }}>{e.soloLastTime}% came solo last time</T>
          </View>
        </Row>
        {e.quotes.map((q, i) => (
          <View key={i} style={{ marginTop: 12, borderLeftWidth: 3, borderLeftColor: C.red, paddingLeft: 10 }}>
            <T style={{ lineHeight: 20 }}>"{q.text}"</T>
            <T style={{ color: C.dim, fontSize: 12, marginTop: 3 }}>{q.by}</T>
          </View>
        ))}
      </Card>

      <Section
        title="Go-Together groups"
        sub="Meet near you, travel together, return together"
        right={
          <T style={{ color: C.orange, fontWeight: '800' }} onPress={() => router.push(`/groups/${e.id}`)}>
            See all
          </T>
        }
      />
      {groups.slice(0, 2).map((g) => (
        <GroupCard key={g.id} g={g} onPress={() => router.push(booked ? `/group/${g.id}` : `/groups/${e.id}`)} />
      ))}
    </Screen>
  );
}

function Stat({ n, label, color }: { n: number; label: string; color: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: color + '1F', borderRadius: 14, padding: 10 }}>
      <T style={{ fontSize: 20, fontWeight: '900', color }}>{n}</T>
      <T style={{ fontSize: 12, color: C.sub, marginTop: 2 }}>{label}</T>
    </View>
  );
}
