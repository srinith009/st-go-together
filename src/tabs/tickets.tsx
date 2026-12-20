import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { View } from 'react-native';

import { eventById } from '@/data/mock';
import { useStore } from '@/lib/store';
import { C } from '@/lib/theme';
import { Btn, Card, Empty, Row, Screen, T, Tag, TopBar } from '@/ui/kit';

export default function TicketsTab({ goTab }: { goTab: (t: string) => void }) {
  const { bookings, myGroupFor } = useStore();
  const ids = Object.keys(bookings);
  return (
    <Screen header={<TopBar title="My Plans" back={false} />}>
      {ids.length === 0 ? (
        <Empty
          icon="ticket-outline"
          title="No plans yet"
          sub="Book an event and we'll help you find people to go with."
          action={<Btn label="Discover events" icon="compass" onPress={() => goTab('home')} />}
        />
      ) : (
        ids.map((id) => {
          const e = eventById(id);
          const b = bookings[id];
          const g = myGroupFor(id);
          const label = b.status === 'done' ? (b.reachedHome ? 'Completed · Home safe' : 'Ended · Confirm reached home') : b.status === 'checked_in' ? 'Checked in' : 'Upcoming';
          const color = b.status === 'done' ? C.green : b.status === 'checked_in' ? C.purple : C.orange;
          const go = () => router.push(b.status === 'done' ? `/crew/${id}` : `/eventday/${id}`);
          return (
            <Card key={id} onPress={go} style={{ marginBottom: 12 }}>
              <Row>
                <T style={{ fontSize: 34 }}>{e.emoji}</T>
                <View style={{ marginLeft: 12, flex: 1 }}>
                  <T style={{ fontWeight: '800' }} numberOfLines={1}>{e.title}</T>
                  <T style={{ color: C.sub, fontSize: 13, marginTop: 2 }}>{e.date} · {e.time}</T>
                  <Row style={{ flexWrap: 'wrap' }}>
                    <Tag label={label} color={color} />
                    <Tag label={g ? `With ${g.name}` : b.mode === 'solo' ? 'Solo · no group yet' : 'With friends'} color={g ? C.gold : C.sub} />
                  </Row>
                </View>
                <Ionicons name="chevron-forward" size={20} color={C.sub} />
              </Row>
            </Card>
          );
        })
      )}
    </Screen>
  );
}
