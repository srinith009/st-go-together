import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Alert, Image, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ME_PHOTO } from '@/data/images';
import { ME, eventById, student } from '@/data/mock';
import { shareText } from '@/lib/notify';
import { useStore } from '@/lib/store';
import { C, MAXW, R } from '@/lib/theme';
import { AvatarStack, Btn, Row, T, Tag } from '@/ui/kit';

export default function ProfileTab({ goTab }: { goTab: (t: string) => void }) {
  const { profile, bookings, joined, connections, tribes, coins, reset, showToast, interests, saveProfile } = useStore();
  const attended = Object.values(bookings).filter((b) => b.status === 'done').length;
  const homeSafe = Object.values(bookings).filter((b) => b.reachedHome).length;
  const crews = Object.keys(joined).length;
  const passport = Object.keys(bookings).filter((id) => bookings[id].status === 'done');

  const badges = [
    { on: Object.values(bookings).some((b) => b.mode === 'solo'), emoji: '🙋', title: 'Brave solo', sub: 'Booked an event alone' },
    { on: crews > 0, emoji: '🤝', title: 'Went together', sub: 'Joined a Go-Together group' },
    { on: homeSafe > 0, emoji: '🏠', title: 'Home safe', sub: 'Confirmed reaching home' },
    { on: tribes.length > 0, emoji: '🏕️', title: 'Tribe builder', sub: 'Turned a crew into a Tribe' },
  ];
  const connPeople = connections.map(student);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
        <View style={{ width: '100%', maxWidth: MAXW, alignSelf: 'center' }}>
          {/* hero */}
          <View style={{ width: '100%', aspectRatio: 0.92 }}>
            <Image source={profile.photoUri ? { uri: profile.photoUri } : ME_PHOTO} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
            <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.2)', 'rgba(0,0,0,0.85)', C.bg]} locations={[0, 0.45, 0.8, 1]} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
            <SafeAreaView edges={['top']} style={{ position: 'absolute', top: 0, left: 16, right: 16 }}>
              <Row style={{ justifyContent: 'flex-end', marginTop: 8, gap: 8 }}>
                <Pressable onPress={() => shareText(`Check out ${profile.name} on st. – @${profile.handle}`)} style={st.glass}>
                  <Ionicons name="share-social" size={18} color="#fff" />
                </Pressable>
                <Pressable onPress={() => router.push('/edit-profile')} style={[st.glass, { width: 120 }]}>
                  <T style={{ fontWeight: '700', fontSize: 14 }} numberOfLines={1}>
                    Edit profile
                  </T>
                </Pressable>
              </Row>
              <View style={st.badge}>
                <T style={{ fontSize: 22 }}>🏕️</T>
                <T style={{ fontSize: 9, color: C.gold, fontWeight: '800', textAlign: 'center' }}>GO TOGETHER{'\n'}PIONEER</T>
              </View>
            </SafeAreaView>
            <View style={{ position: 'absolute', left: 20, right: 20, bottom: 8 }}>
              <Row>
                <T style={{ fontSize: 30, fontWeight: '900' }}>{profile.name}</T>
                <View style={st.crown}>
                  <T style={{ fontSize: 14 }}>👑</T>
                </View>
              </Row>
              <T style={{ color: C.sub, marginTop: 2 }}>
                @{profile.handle} | {ME.age}
                {ME.gender}
              </T>
              <Row style={{ marginTop: 8 }}>
                <View style={{ backgroundColor: C.red, paddingHorizontal: 12, paddingVertical: 4, borderRadius: R.pill }}>
                  <T style={{ fontWeight: '800', fontSize: 13 }}>{profile.title}</T>
                </View>
                {profile.tags.filter(Boolean).map((t) => (
                  <View key={t} style={{ marginLeft: 6, borderWidth: 1, borderColor: C.border, paddingHorizontal: 10, paddingVertical: 3, borderRadius: R.pill }}>
                    <T style={{ fontSize: 12, color: C.sub }}>{t}</T>
                  </View>
                ))}
              </Row>
              <T style={{ marginTop: 8, lineHeight: 20 }}>{profile.bio}</T>
            </View>
          </View>

          <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
            {/* grid */}
            <Row style={{ gap: 10 }}>
              <Tile onPress={() => goTab('crews')}>
                <Row>
                  {connPeople.length ? <AvatarStack people={connPeople} size={30} max={3} /> : <Ionicons name="people" size={22} color={C.sub} />}
                  <T style={{ marginLeft: 8, fontWeight: '800' }}>+{8 + connections.length}</T>
                </Row>
                <T style={st.tileLabel}>Connections</T>
              </Tile>
              <Tile onPress={() => (tribes.length ? router.push(`/tribe/${tribes[0]}`) : goTab('crews'))}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Ionicons name="bonfire" size={22} color={C.gold} />
                  {tribes.length ? <Tag label={`${tribes.length} ACTIVE`} color={C.green} /> : <Tag label="START ONE" color={C.red} />}
                </Row>
                <T style={st.tileLabel}>Tribes</T>
              </Tile>
            </Row>
            <Row style={{ gap: 10, marginTop: 10 }}>
              <DocTile title="Resume" done={!!profile.resume} onPress={() => router.push('/resume')} />
              <DocTile title="Cover Letter" done={!!profile.coverLetter} onPress={() => router.push('/cover-letter')} />
            </Row>
            <Row style={{ gap: 10, marginTop: 10 }}>
              <CountTile title="Events Attended" emoji="🎟️" n={attended} />
              <CountTile title="Go-Together Crews" emoji="🤝" n={crews} />
            </Row>
            <Row style={{ gap: 10, marginTop: 10 }}>
              <CountTile title="Met IRL" emoji="✨" n={connections.length} />
              <CountTile title="st. coins" emoji="🪙" n={coins} />
            </Row>

            <SectionH icon="ribbon-outline" title="Badges" />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {badges.map((b) => (
                <View key={b.title} style={[st.card, { width: '48%', opacity: b.on ? 1 : 0.4 }]}>
                  <T style={{ fontSize: 26 }}>{b.emoji}</T>
                  <T style={{ fontWeight: '800', marginTop: 6 }}>{b.title}</T>
                  <T style={{ color: C.sub, fontSize: 12, marginTop: 2 }}>{b.on ? b.sub : 'Locked'}</T>
                </View>
              ))}
            </View>

            {passport.length > 0 && (
              <>
                <SectionH icon="airplane-outline" title="Event passport" />
                {passport.map((id) => {
                  const e = eventById(id);
                  return (
                    <Pressable key={id} onPress={() => router.push(`/crew/${id}`)} style={[st.card, { flexDirection: 'row', alignItems: 'center', marginBottom: 8 }]}>
                      <T style={{ fontSize: 26 }}>{e.emoji}</T>
                      <View style={{ marginLeft: 12, flex: 1 }}>
                        <T style={{ fontWeight: '700' }}>{e.title}</T>
                        <T style={{ color: C.sub, fontSize: 12 }}>Went together · {bookings[id].reachedHome ? 'Home safe ✓' : 'Attended'}</T>
                      </View>
                    </Pressable>
                  );
                })}
              </>
            )}

            <SectionH icon="document-text-outline" title="Experience" onAdd={() => router.push('/edit-section?type=experience')} />
            {profile.experience.length === 0 && <EmptyRow text="Add an internship, freelance or project" />}
            {profile.experience.map((x) => (
              <View key={x.id} style={[st.card, { flexDirection: 'row', marginBottom: 8 }]}>
                <View style={st.logo}>
                  <Ionicons name="business" size={22} color="#666" />
                </View>
                <View style={{ marginLeft: 12, flex: 1 }}>
                  <T style={{ fontWeight: '800', fontSize: 16 }}>{x.role}</T>
                  <T style={{ fontSize: 13, marginTop: 2 }}>
                    {x.company} · {x.type}
                  </T>
                  <T style={{ color: C.sub, fontSize: 12, marginTop: 2 }}>
                    {x.start} - {x.end}
                  </T>
                  <T style={{ color: C.sub, fontSize: 12 }}>{x.location}</T>
                </View>
                <EditDel
                  onEdit={() => router.push(`/edit-section?type=experience&id=${x.id}`)}
                  onDelete={() => confirmDel(x.role, () => saveProfile({ experience: profile.experience.filter((y) => y.id !== x.id) }))}
                />
              </View>
            ))}

            <SectionH icon="school-outline" title="Education" onAdd={() => router.push('/edit-section?type=education')} />
            {profile.education.length === 0 && <EmptyRow text="Add your college" />}
            {profile.education.map((x) => (
              <View key={x.id} style={[st.card, { flexDirection: 'row', marginBottom: 8 }]}>
                <View style={st.logo}>
                  <Ionicons name="library" size={22} color="#666" />
                </View>
                <View style={{ marginLeft: 12, flex: 1 }}>
                  <T style={{ fontWeight: '800', fontSize: 15 }}>{x.school}</T>
                  <T style={{ fontSize: 13, marginTop: 2 }}>
                    {x.degree} · {x.branch}
                  </T>
                  <T style={{ color: C.sub, fontSize: 12, marginTop: 2 }}>
                    {x.start} - {x.end}
                  </T>
                </View>
                <EditDel
                  onEdit={() => router.push(`/edit-section?type=education&id=${x.id}`)}
                  onDelete={() => confirmDel(x.school, () => saveProfile({ education: profile.education.filter((y) => y.id !== x.id) }))}
                />
              </View>
            ))}

            <SectionH icon="trophy-outline" title="Skills" onAdd={() => router.push('/edit-section?type=skill')} />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {profile.skills.map((k) => (
                <Pressable key={k} onLongPress={() => confirmDel(k, () => saveProfile({ skills: profile.skills.filter((y) => y !== k) }))} style={st.skill}>
                  <T style={{ fontSize: 14 }}>{k}</T>
                </Pressable>
              ))}
            </View>

            <SectionH icon="sparkles-outline" title="Interests" />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {interests.map((k) => (
                <View key={k} style={[st.skill, { borderColor: C.red }]}>
                  <T style={{ fontSize: 14, color: C.red, fontWeight: '700' }}>{k}</T>
                </View>
              ))}
            </View>

            <Btn
              kind="ghost"
              label="Reset demo"
              icon="refresh"
              style={{ marginTop: 28 }}
              onPress={() =>
                Alert.alert('Reset demo?', 'Clears bookings, groups, chats and connections (keeps your profile).', [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Reset',
                    style: 'destructive',
                    onPress: () => {
                      reset();
                      showToast('Demo reset', 'info');
                    },
                  },
                ])
              }
            />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function Tile({ children, onPress }: { children: React.ReactNode; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} style={[st.card, { flex: 1, minHeight: 92, justifyContent: 'space-between' }]}>
      {children}
    </Pressable>
  );
}

function DocTile({ title, onPress, done }: { title: string; onPress: () => void; done?: boolean }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [st.card, { flex: 1, flexDirection: 'row', minHeight: 100, overflow: 'hidden', opacity: pressed ? 0.8 : 1 }]}>
      <View style={{ flex: 1 }}>
        <T style={{ fontWeight: '700' }}>{title}</T>
        <T style={{ color: done ? C.green : C.sub, fontSize: 11, marginTop: 3 }}>{done ? '✓ Ready · tap to view' : `Tap to manage your ${title.toLowerCase()}`}</T>
      </View>
      <View style={st.doc}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <View key={i} style={{ height: 3, backgroundColor: '#ccc', marginTop: 5, width: i % 2 ? '70%' : '90%', borderRadius: 2 }} />
        ))}
      </View>
    </Pressable>
  );
}

function CountTile({ title, emoji, n }: { title: string; emoji: string; n: number }) {
  return (
    <View style={[st.card, { flex: 1, flexDirection: 'row', alignItems: 'flex-end', minHeight: 96 }]}>
      <View style={{ flex: 1 }}>
        <T style={{ fontWeight: '700', fontSize: 13 }}>{title}</T>
        <T style={{ fontSize: 30, marginTop: 6 }}>{emoji}</T>
      </View>
      <View style={st.count}>
        <T style={{ fontSize: 26, color: C.dim, fontWeight: '300' }}>{String(n).padStart(2, '0')}</T>
      </View>
    </View>
  );
}

function SectionH({ icon, title, onAdd }: { icon: React.ComponentProps<typeof Ionicons>['name']; title: string; onAdd?: () => void }) {
  return (
    <Row style={{ marginTop: 24, marginBottom: 10 }}>
      <Ionicons name={icon} size={20} color={C.sub} />
      <T style={{ marginLeft: 8, fontSize: 16, flex: 1, color: '#ddd' }}>{title}</T>
      {onAdd && (
        <Pressable onPress={onAdd} hitSlop={10} style={({ pressed }) => ({ width: 34, height: 34, borderRadius: 9, backgroundColor: pressed ? C.red : C.card2, alignItems: 'center', justifyContent: 'center' })}>
          <Ionicons name="add" size={20} color="#fff" />
        </Pressable>
      )}
    </Row>
  );
}

function EditDel({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  return (
    <Row style={{ alignItems: 'flex-start', gap: 12 }}>
      <Pressable onPress={onEdit} hitSlop={8}>
        <Ionicons name="create-outline" size={20} color={C.sub} />
      </Pressable>
      <Pressable onPress={onDelete} hitSlop={8}>
        <Ionicons name="trash-outline" size={20} color={C.sub} />
      </Pressable>
    </Row>
  );
}

function EmptyRow({ text }: { text: string }) {
  return (
    <View style={[st.card, { borderStyle: 'dashed' }]}>
      <T style={{ color: C.sub }}>{text}</T>
    </View>
  );
}

function confirmDel(what: string, fn: () => void) {
  Alert.alert(`Delete "${what}"?`, 'This removes it from your profile.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: fn },
  ]);
}

const st = {
  glass: { height: 40, width: 40, borderRadius: 20, backgroundColor: 'rgba(40,40,44,0.75)', alignItems: 'center' as const, justifyContent: 'center' as const },
  badge: {
    position: 'absolute' as const,
    right: 0,
    top: 70,
    width: 74,
    height: 82,
    borderRadius: 18,
    backgroundColor: 'rgba(20,14,6,0.85)',
    borderWidth: 2,
    borderColor: C.gold,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    transform: [{ rotate: '0deg' }],
  },
  crown: { marginLeft: 8, width: 28, height: 28, borderRadius: 14, backgroundColor: '#3a3320', alignItems: 'center' as const, justifyContent: 'center' as const, borderWidth: 1, borderColor: C.gold },
  card: { backgroundColor: C.card, borderRadius: R.md, padding: 14, borderWidth: 1, borderColor: C.border },
  tileLabel: { color: C.sub, marginTop: 10, fontSize: 14 },
  doc: { width: 58, height: 72, backgroundColor: '#f4f4f4', borderRadius: 6, padding: 6, marginLeft: 6 },
  count: { backgroundColor: C.card2, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
  logo: { width: 52, height: 52, borderRadius: 26, backgroundColor: '#e8e8e8', alignItems: 'center' as const, justifyContent: 'center' as const },
  skill: { borderWidth: 1, borderColor: C.border, backgroundColor: C.card, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12 },
};
