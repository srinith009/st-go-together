import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { View } from 'react-native';

import { eventById, student } from '@/data/mock';
import { useStore } from '@/lib/store';
import { C } from '@/lib/theme';
import { AvatarStack, Btn, Card, Empty, Row, Screen, Section, T, Tag, TopBar } from '@/ui/kit';

export default function CrewsTab({ goTab }: { goTab: (t: string) => void }) {
  const { joined, groupById, tribes, bookings } = useStore();
  const groups = Object.keys(joined)
    .map((id) => groupById(id))
    .filter((g): g is NonNullable<typeof g> => !!g);
  const tribeGroups = groups.filter((g) => tribes.includes(g.id));

  return (
    <Screen header={<TopBar title="Crews & Tribes" back={false} />}>
      <T style={{ color: C.sub }}>The people you go to events with.</T>

      <Section title="🏕️ My Tribes" sub="Crews that stayed together after an event" />
      {tribeGroups.length === 0 ? (
        <Card>
          <T style={{ color: C.sub }}>No tribes yet. After an event, turn your crew into a Tribe from the crew page.</T>
        </Card>
      ) : (
        tribeGroups.map((g) => (
          <Card key={g.id} onPress={() => router.push(`/tribe/${g.id}`)} style={{ marginBottom: 12, borderColor: C.gold }}>
            <Row>
              <T style={{ fontSize: 30 }}>🏕️</T>
              <View style={{ marginLeft: 12, flex: 1 }}>
                <T style={{ fontWeight: '900', fontSize: 16, color: C.gold }}>{g.name} Tribe</T>
                <T style={{ color: C.sub, fontSize: 13, marginTop: 2 }}>{g.memberIds.length} members · {g.interests.join(', ')}</T>
              </View>
              <Ionicons name="chevron-forward" size={20} color={C.sub} />
            </Row>
            <View style={{ marginTop: 10 }}>
              <AvatarStack people={g.memberIds.map(student)} size={28} max={6} />
            </View>
          </Card>
        ))
      )}

      <Section title="👥 My Crews" sub="Go-Together groups you joined" />
      {groups.length === 0 ? (
        <Empty
          icon="people-outline"
          title="No crews yet"
          sub="Book an event as solo and join a Go-Together group. Your crews will show up here."
          action={<Btn label="Find an event" icon="compass" onPress={() => goTab('home')} />}
        />
      ) : (
        groups.map((g) => {
          const e = eventById(g.eventId);
          const done = bookings[g.eventId]?.status === 'done';
          return (
            <Card key={g.id} onPress={() => router.push(done ? `/crew/${g.eventId}` : `/group/${g.id}`)} style={{ marginBottom: 12 }}>
              <Row>
                <View style={{ flex: 1 }}>
                  <T style={{ fontWeight: '800', fontSize: 16 }}>{g.name}</T>
                  <T style={{ color: C.sub, fontSize: 13, marginTop: 2 }}>
                    {e.emoji} {e.title}
                  </T>
                </View>
                <Ionicons name="chevron-forward" size={20} color={C.sub} />
              </Row>
              <Row style={{ marginTop: 10, justifyContent: 'space-between' }}>
                <AvatarStack people={g.memberIds.map(student)} size={28} />
                <Row>
                  {tribes.includes(g.id) && <Tag label="🏕️ Tribe" color={C.gold} />}
                  <Tag label={done ? 'Went together' : `Meet ${g.meetTime}`} color={done ? C.green : C.orange} />
                </Row>
              </Row>
            </Card>
          );
        })
      )}
    </Screen>
  );
}
