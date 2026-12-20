import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { EVENTS, eventById, student } from '@/data/mock';
import { useStore } from '@/lib/store';
import { C, R } from '@/lib/theme';
import { Avatar, AvatarStack, Btn, Card, Empty, Row, Screen, Section, T, Tag, TopBar } from '@/ui/kit';

export default function TribeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { groupById, tribes, connectionStatus, sendMsg, showToast } = useStore();
  const g = groupById(String(id));

  if (!g || !tribes.includes(g.id)) {
    return (
      <Screen header={<TopBar title="Tribe" />}>
        <Empty icon="bonfire-outline" title="Tribe not found" sub="Turn a crew into a Tribe after an event to see it here." action={<Btn label="Go home" onPress={() => router.replace('/')} />} />
      </Screen>
    );
  }
  const e = eventById(g.eventId);
  const people = g.memberIds.map(student);
  const vibe = Array.from(new Set(people.flatMap((p) => p.interests)));
  const next = EVENTS.filter((x) => x.id !== e.id && x.interests.some((i) => vibe.includes(i))).slice(0, 3);

  return (
    <Screen header={<TopBar title="Tribe" />}>
      <LinearGradient colors={['#4A0B16', '#160307', C.card]} style={{ borderRadius: R.lg, padding: 20, borderWidth: 1, borderColor: C.red }}>
        <T style={{ fontSize: 40 }}>🏕️</T>
        <T style={{ fontSize: 24, fontWeight: '900', marginTop: 8 }}>{g.name} Tribe</T>
        <T style={{ color: C.sub, marginTop: 4 }}>
          Formed at {e.title} · {people.length} members
        </T>
        <Row style={{ marginTop: 12, justifyContent: 'space-between' }}>
          <AvatarStack people={people} size={34} max={6} />
          <Tag label="🔥 1 event together" color={C.gold} />
        </Row>
        <Row style={{ flexWrap: 'wrap', marginTop: 6 }}>
          {vibe.map((i) => (
            <Tag key={i} label={i} color={C.purple} />
          ))}
        </Row>
      </LinearGradient>

      <Row style={{ gap: 10, marginTop: 14 }}>
        <Btn label="Tribe chat" icon="chatbubbles" style={{ flex: 1 }} onPress={() => router.push(`/group/${g.id}`)} />
        <Btn kind="secondary" label="Invite" icon="person-add" style={{ flex: 1 }} onPress={() => showToast('Invite link copied · share it with friends', 'info')} />
      </Row>

      <Section title="Members" sub="Tap to view profile & connect" />
      {people.map((p) => {
        const st = p.id === 'me' ? 'me' : connectionStatus(p.id);
        return (
          <Card key={p.id} onPress={p.id === 'me' ? undefined : () => router.push(`/person/${p.id}`)} style={{ marginBottom: 8, padding: 12 }}>
            <Row>
              <Avatar p={p} size={42} />
              <View style={{ marginLeft: 10, flex: 1 }}>
                <T style={{ fontWeight: '800' }}>{p.id === 'me' ? 'You' : p.name}</T>
                <T style={{ color: C.sub, fontSize: 12 }}>
                  {p.college} · {p.interests.join(', ')}
                </T>
              </View>
              {st === 'connected' ? <Tag label="Connected" color={C.green} /> : st === 'pending' ? <Tag label="Pending" color={C.gold} /> : st === 'me' ? null : <Ionicons name="chevron-forward" size={18} color={C.sub} />}
            </Row>
          </Card>
        );
      })}

      <Section title="Plan the next outing" sub="Events your tribe would love" />
      {next.map((x) => (
        <Card key={x.id} style={{ marginBottom: 10 }}>
          <Row>
            <T style={{ fontSize: 28 }}>{x.emoji}</T>
            <View style={{ marginLeft: 12, flex: 1 }}>
              <T style={{ fontWeight: '800' }} numberOfLines={1}>
                {x.title}
              </T>
              <T style={{ color: C.sub, fontSize: 12, marginTop: 2 }}>
                {x.date} · {x.area}
              </T>
            </View>
            <Btn
              label="Propose"
              style={{ height: 36, paddingHorizontal: 14 }}
              onPress={() => {
                sendMsg(g.id, `📅 Tribe plan: ${x.title} on ${x.date}, ${x.time} at ${x.venue}. Who's in? 🙋`);
                showToast('Proposed to your tribe · check the chat');
              }}
            />
          </Row>
        </Card>
      ))}
    </Screen>
  );
}
