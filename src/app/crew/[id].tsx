import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Image, Pressable, View } from 'react-native';

import { EVENTS, eventById, student } from '@/data/mock';
import { shareText } from '@/lib/notify';
import { useStore } from '@/lib/store';
import { C, R } from '@/lib/theme';
import { Avatar, Btn, Card, Empty, Row, Screen, Section, T, Tag, TopBar } from '@/ui/kit';

export default function CrewScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const e = eventById(String(id));
  const { bookings, myGroupFor, markReachedHome, connectionStatus, requestConnect, interests, memories, addMemory, tribes, makeTribe, showToast, profile } = useStore();
  const b = bookings[e.id];
  const g = myGroupFor(e.id);

  if (!b || b.status !== 'done') {
    return (
      <Screen header={<TopBar title="Crew" />}>
        <Empty icon="moon-outline" title="Not wrapped up yet" sub="Your crew page opens after the event ends." action={<Btn label="Back to event day" onPress={() => router.replace(`/eventday/${e.id}`)} />} />
      </Screen>
    );
  }

  const others = g ? g.memberIds.filter((m) => m !== 'me').map(student) : [];
  const crewInterests = new Set(others.flatMap((p) => p.interests));
  const next = EVENTS.filter((x) => x.id !== e.id && x.interests.some((i) => crewInterests.has(i))).slice(0, 2);
  const mems = g ? memories[g.id] || [] : [];
  const isTribe = g ? tribes.includes(g.id) : false;

  const reachedHome = () => {
    markReachedHome(e.id);
    shareText(`Reached home safely 🏠 Thanks for the amazing night! – ${profile.name.split(' ')[0]} (via Student Tribe)`);
  };

  return (
    <Screen header={<TopBar title="Your crew" />}>
      <LinearGradient colors={['#4A0B16', '#160307', '#0D0D0F']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: R.lg, padding: 18 }}>
        <T style={{ fontSize: 13, opacity: 0.9 }}>{e.emoji} {e.title}</T>
        <T style={{ fontSize: 24, fontWeight: '900', marginTop: 6 }}>{g ? `You went with ${others.length} new people 🙌` : 'You went! 🙌'}</T>
        <T style={{ opacity: 0.9, marginTop: 4 }}>Came alone. Leaving with a crew.</T>
      </LinearGradient>

      <Card style={{ marginTop: 14, borderColor: b.reachedHome ? C.green : C.orange }}>
        {b.reachedHome ? (
          <Row>
            <Ionicons name="home" size={24} color={C.green} />
            <View style={{ marginLeft: 12, flex: 1 }}>
              <T style={{ fontWeight: '800' }}>Reached home safely ✓</T>
              <T style={{ color: C.sub, fontSize: 13 }}>Your crew and parent were told. +10 st. coins</T>
            </View>
          </Row>
        ) : (
          <>
            <T style={{ fontWeight: '800', fontSize: 16 }}>Home yet? 🏠</T>
            <T style={{ color: C.sub, marginTop: 4, fontSize: 13 }}>Let your crew and family know you reached safely.</T>
            <Btn kind="green" label="I've reached home" icon="home" style={{ marginTop: 12, height: 48 }} onPress={reachedHome} />
          </>
        )}
      </Card>

      {g && (
        <>
          <Section title="Stay connected" sub="Add the people you went with" />
          {others.map((p) => {
            const st = connectionStatus(p.id);
            const shared = p.interests.filter((i) => interests.includes(i));
            return (
              <Card key={p.id} onPress={() => router.push(`/person/${p.id}`)} style={{ marginBottom: 10, padding: 12 }}>
                <Row>
                  <Avatar p={p} size={42} />
                  <View style={{ marginLeft: 10, flex: 1 }}>
                    <T style={{ fontWeight: '700' }}>{p.name}</T>
                    <T style={{ color: C.sub, fontSize: 12 }}>
                      {p.college} · {shared.length ? `✨ both into ${shared.join(', ')}` : p.interests.join(', ')}
                    </T>
                  </View>
                  {st === 'connected' ? (
                    <Tag label="Connected ✓" color={C.green} />
                  ) : st === 'pending' ? (
                    <Tag label="Requested" color={C.gold} />
                  ) : (
                    <Btn
                      label="Connect"
                      style={{ height: 38, paddingHorizontal: 16 }}
                      onPress={() => {
                        requestConnect(p.id, `Great meeting you at the event! ${shared.length ? `Let's catch more ${shared[0]} events together.` : ''}`);
                        showToast(`Request sent to ${p.name.split(' ')[0]} ✉️`, 'info');
                      }}
                    />
                  )}
                </Row>
              </Card>
            );
          })}

          <Section title="Crew memories" sub="Only your crew can see these" />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {mems.map((m, i) =>
              /^(file|content|https?|data|ph|blob):/.test(m) ? (
                <Image key={i} source={{ uri: m }} style={{ width: '31%', aspectRatio: 1, borderRadius: 12, backgroundColor: C.card2 }} />
              ) : (
                <LinearGradient key={i} colors={['#3A0A12', C.card2]} style={{ width: '31%', aspectRatio: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center' }}>
                  <T style={{ fontSize: 34 }}>{m}</T>
                </LinearGradient>
              ),
            )}
            <Pressable
              onPress={async () => {
                let r: ImagePicker.ImagePickerResult | null = null;
                try {
                  r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: 10, quality: 0.7 });
                } catch {
                  try {
                    await ImagePicker.requestMediaLibraryPermissionsAsync();
                    r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.7 });
                  } catch {
                    showToast('Could not open your gallery', 'error');
                    return;
                  }
                }
                if (!r || r.canceled || !r.assets?.length) return;
                addMemory(g.id, r.assets.map((a) => a.uri));
                showToast(`${r.assets.length} photo${r.assets.length > 1 ? 's' : ''} added to the crew album`);
              }}
              style={{ width: '31%', aspectRatio: 1, borderRadius: 14, borderWidth: 2, borderStyle: 'dashed', borderColor: C.border, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="images-outline" size={26} color={C.sub} />
              <T style={{ color: C.sub, fontSize: 12, marginTop: 4 }}>Add from gallery</T>
            </Pressable>
          </View>

          <Section title="Go again together" sub="Your crew is interested in these" />
          {next.map((x) => (
            <Card key={x.id} onPress={() => router.push(`/event/${x.id}`)} style={{ marginBottom: 10 }}>
              <Row>
                <T style={{ fontSize: 30 }}>{x.emoji}</T>
                <View style={{ marginLeft: 12, flex: 1 }}>
                  <T style={{ fontWeight: '800' }} numberOfLines={1}>{x.title}</T>
                  <T style={{ color: C.sub, fontSize: 13, marginTop: 2 }}>{x.date} · {x.area}</T>
                  <T style={{ color: C.gold, fontSize: 12, marginTop: 3, fontWeight: '700' }}>
                    {others.filter((p) => p.interests.some((i) => x.interests.includes(i))).length} from your crew are interested
                  </T>
                </View>
                <Ionicons name="chevron-forward" size={20} color={C.sub} />
              </Row>
            </Card>
          ))}

          <Card style={{ marginTop: 10, borderColor: C.gold, backgroundColor: C.goldSoft }}>
            {isTribe ? (
              <>
                <Row>
                  <T style={{ fontSize: 28 }}>🏕️</T>
                  <View style={{ marginLeft: 12, flex: 1 }}>
                    <T style={{ fontWeight: '800', color: C.gold }}>"{g.name}" is now a Tribe!</T>
                    <T style={{ color: C.sub, fontSize: 13 }}>Plan your next outing together anytime.</T>
                  </View>
                </Row>
                <Btn kind="gold" label="Open Tribe" icon="bonfire" style={{ marginTop: 12, height: 48 }} onPress={() => router.push(`/tribe/${g.id}`)} />
              </>
            ) : (
              <>
                <T style={{ fontWeight: '800', color: C.gold, fontSize: 16 }}>Keep this crew going 🏕️</T>
                <T style={{ color: C.sub, marginTop: 4, fontSize: 13 }}>Turn your group into a Tribe so you can plan more events together.</T>
                <Btn
                  kind="gold"
                  label="Turn crew into a Tribe"
                  style={{ marginTop: 12, height: 48 }}
                  onPress={() => {
                    makeTribe(g.id);
                    showToast('Tribe created! +15 st. coins');
                    setTimeout(() => router.push(`/tribe/${g.id}`), 600);
                  }}
                />
              </>
            )}
          </Card>
        </>
      )}
    </Screen>
  );
}
