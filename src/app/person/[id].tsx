import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Linking, Modal, Pressable, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PEOPLE_PHOTOS } from '@/data/images';
import { EVENTS, ME, student } from '@/data/mock';
import { track } from '@/lib/analytics';
import { useStore } from '@/lib/store';
import { C, MAXW, R } from '@/lib/theme';
import { Btn, Card, Chip, Row, T, Tag } from '@/ui/kit';

export default function PersonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const p = student(String(id));
  const { interests, connectionStatus, requestConnect, showToast, groupsFor, respondRequest, incoming } = useStore();
  const req = incoming.find((x) => x.id === p.id);
  useEffect(() => {
    track('person_view', { personId: p.id });
  }, [p.id]);
  const status = connectionStatus(p.id);
  const shared = p.interests.filter((i) => interests.includes(i));
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState<string[]>(shared.length ? shared : [p.interests[0]]);
  const [note, setNote] = useState('');
  const goingTo = EVENTS.filter((e) => groupsFor(e.id).some((g) => g.memberIds.includes(p.id)));
  const initials = p.name.split(' ').map((x) => x[0]).slice(0, 2).join('');

  const defaultNote = `Hey ${p.name.split(' ')[0]}! Saw we're both into ${pick.join(' & ') || 'events'}. Let's connect and go to the next one together 🙌`;

  const send = () => {
    requestConnect(p.id, note || defaultNote);
    setOpen(false);
    showToast(`Request sent to ${p.name.split(' ')[0]} ✉️`, 'info');
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={{ width: '100%', maxWidth: MAXW, alignSelf: 'center' }}>
          <LinearGradient colors={['#3A0A12', '#0A0A0B', C.bg]} style={{ height: 420, justifyContent: 'flex-end', padding: 20 }}>
            <SafeAreaView edges={['top']} style={{ position: 'absolute', top: 0, left: 16, right: 16 }}>
              <Row style={{ justifyContent: 'space-between', marginTop: 8 }}>
                <Pressable onPress={() => router.back()} style={hero.btn}>
                  <Ionicons name="chevron-back" size={22} color="#fff" />
                </Pressable>
                <Pressable onPress={() => showToast('Profile link copied', 'info')} style={hero.btn}>
                  <Ionicons name="share-social" size={18} color="#fff" />
                </Pressable>
              </Row>
            </SafeAreaView>
            <View style={{ alignItems: 'center', position: 'absolute', top: 64, left: 0, right: 0 }}>
              <View style={{ width: 160, height: 160, borderRadius: 80, overflow: 'hidden', borderWidth: 3, borderColor: 'rgba(255,255,255,0.45)', backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' }}>
                {PEOPLE_PHOTOS[p.id] ? (
                  <Image source={PEOPLE_PHOTOS[p.id]} style={{ width: '100%', height: '100%' }} blurRadius={status === 'connected' ? 0 : 28} />
                ) : (
                  <T style={{ fontSize: 56, fontWeight: '900' }}>{initials}</T>
                )}
                {status !== 'connected' && PEOPLE_PHOTOS[p.id] && (
                  <View style={{ position: 'absolute', alignItems: 'center' }}>
                    <Ionicons name="lock-closed" size={30} color="#fff" />
                    <T style={{ fontSize: 11, fontWeight: '800', marginTop: 4, textAlign: 'center' }}>Photo unlocks{'\n'}after connecting</T>
                  </View>
                )}
              </View>
            </View>
            <T style={{ fontSize: 28, fontWeight: '900' }}>{p.name}</T>
            <T style={{ color: C.sub, marginTop: 2 }}>
              @{p.handle} | {p.age}
              {p.gender}
            </T>
            <Row style={{ marginTop: 8 }}>
              <View style={{ backgroundColor: C.red, paddingHorizontal: 12, paddingVertical: 4, borderRadius: R.pill }}>
                <T style={{ fontWeight: '800', fontSize: 13 }}>Student</T>
              </View>
              <T style={{ color: C.sub, marginLeft: 10 }}>
                {p.college} · {p.year}
              </T>
            </Row>
            <Row style={{ marginTop: 8 }}>
              <Ionicons name="shield-checkmark" size={15} color={C.green} />
              <T style={{ color: C.green, fontSize: 12, fontWeight: '700', marginLeft: 5 }}>Verified student · {p.college} email</T>
            </Row>
            <T style={{ marginTop: 8, lineHeight: 20 }}>{p.bio}</T>
          </LinearGradient>

          <View style={{ padding: 18 }}>
            <Row style={{ gap: 10 }}>
              <StatCard n={p.eventsAttended} label="Events attended" emoji="🎟️" />
              <StatCard n={p.hackathons} label="Hackathons" emoji="🏆" />
              <StatCard n={8 + (p.eventsAttended % 9)} label="Connections" emoji="🤝" />
            </Row>

            <T style={hero.h}>Interests</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {p.interests.map((i) => (
                <Tag key={i} label={(shared.includes(i) ? '✨ ' : '') + i} color={shared.includes(i) ? C.gold : C.purple} />
              ))}
              {p.firstTimer && <Tag label="🌱 First-timer" color={C.blue} />}
            </View>
            {shared.length > 0 && (
              <Card style={{ marginTop: 12, backgroundColor: C.goldSoft, borderColor: C.gold }}>
                <T style={{ color: C.gold, fontWeight: '800' }}>✨ You both like {shared.join(' & ')}</T>
                <T style={{ color: C.sub, fontSize: 13, marginTop: 3 }}>Great reason to connect and plan the next event together.</T>
              </Card>
            )}

            {goingTo.length > 0 && (
              <>
                <T style={hero.h}>Going to</T>
                {goingTo.map((e) => (
                  <Card key={e.id} onPress={() => router.push(`/event/${e.id}`)} style={{ marginBottom: 8, padding: 12 }}>
                    <Row>
                      <T style={{ fontSize: 24 }}>{e.emoji}</T>
                      <View style={{ marginLeft: 10, flex: 1 }}>
                        <T style={{ fontWeight: '700' }} numberOfLines={1}>
                          {e.title}
                        </T>
                        <T style={{ color: C.sub, fontSize: 12 }}>
                          {e.date} · {e.area}
                        </T>
                      </View>
                    </Row>
                  </Card>
                ))}
              </>
            )}

            <T style={hero.h}>Socials</T>
            {status === 'connected' ? (
              <View style={{ gap: 8 }}>
                <Social icon="logo-linkedin" color="#0A66C2" label="LinkedIn" handle={`in/${p.handle}`} url={p.socials.linkedin} />
                <Social icon="logo-instagram" color="#E1306C" label="Instagram" handle={`@${p.handle}`} url={p.socials.instagram} />
                {p.socials.github ? <Social icon="logo-github" color="#fff" label="GitHub" handle={p.handle} url={p.socials.github} /> : null}
              </View>
            ) : (
              <Card>
                <Row>
                  <Ionicons name="lock-closed" size={18} color={C.sub} />
                  <T style={{ color: C.sub, marginLeft: 8, flex: 1 }}>
                    {status === 'pending' ? 'Request sent. Photo & socials unlock when they accept.' : 'Connect to unlock their photo, LinkedIn, Instagram and GitHub.'}
                  </T>
                </Row>
                <Row style={{ marginTop: 10, gap: 14, opacity: 0.35 }}>
                  <Ionicons name="logo-linkedin" size={26} color="#fff" />
                  <Ionicons name="logo-instagram" size={26} color="#fff" />
                  <Ionicons name="logo-github" size={26} color="#fff" />
                </Row>
              </Card>
            )}

            <View style={{ marginTop: 22 }}>
              {status === 'incoming' && req ? (
                <Card style={{ borderColor: C.orange }}>
                  <T style={{ fontWeight: '800' }}>{p.name.split(' ')[0]} wants to connect</T>
                  <T style={{ color: C.sub, marginTop: 4, lineHeight: 20 }}>"{req.note}"</T>
                  <Row style={{ gap: 10, marginTop: 12 }}>
                    <Btn kind="ghost" label="Decline" style={{ flex: 1, height: 46 }} onPress={() => respondRequest(p.id, false)} />
                    <Btn kind="green" label="Accept" icon="checkmark" style={{ flex: 1, height: 46 }} onPress={() => respondRequest(p.id, true)} />
                  </Row>
                </Card>
              ) : status === 'connected' ? (
                <Btn kind="green" label="Connected ✓" icon="checkmark-circle" disabled />
              ) : status === 'pending' ? (
                <Btn kind="secondary" label="Request sent · waiting…" icon="time" disabled />
              ) : (
                <Btn label={shared.length ? `Connect · you both like ${shared[0]}` : 'Connect'} icon="person-add" onPress={() => setOpen(true)} />
              )}
            </View>
          </View>
        </View>
      </ScrollView>

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' }} onPress={() => setOpen(false)} />
        <View style={{ backgroundColor: C.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 30 }}>
          <View style={{ width: '100%', maxWidth: MAXW, alignSelf: 'center' }}>
            <T style={{ fontSize: 20, fontWeight: '900' }}>Connect with {p.name.split(' ')[0]}</T>
            <T style={{ color: C.sub, marginTop: 4 }}>Pick what you'd like to connect over</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 12 }}>
              {Array.from(new Set([...p.interests, ...ME.interests])).map((i) => (
                <Chip key={i} label={i} active={pick.includes(i)} onPress={() => setPick((x) => (x.includes(i) ? x.filter((y) => y !== i) : [...x, i]))} />
              ))}
            </View>
            <TextInput
              value={note || defaultNote}
              onChangeText={setNote}
              multiline
              style={{ backgroundColor: C.card2, color: '#fff', borderRadius: R.md, padding: 14, minHeight: 90, marginTop: 8, textAlignVertical: 'top', fontSize: 15 }}
            />
            <Btn label="Send request" icon="send" style={{ marginTop: 14 }} onPress={send} />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function StatCard({ n, label, emoji }: { n: number; label: string; emoji: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: C.card, borderRadius: R.md, padding: 12, borderWidth: 1, borderColor: C.border }}>
      <T style={{ fontSize: 18 }}>{emoji}</T>
      <T style={{ fontSize: 24, fontWeight: '900', marginTop: 4 }}>{String(n).padStart(2, '0')}</T>
      <T style={{ color: C.sub, fontSize: 12 }}>{label}</T>
    </View>
  );
}

function Social({ icon, color, label, handle, url }: { icon: React.ComponentProps<typeof Ionicons>['name']; color: string; label: string; handle: string; url: string }) {
  return (
    <Card onPress={() => Linking.openURL(url).catch(() => {})} style={{ padding: 12 }}>
      <Row>
        <Ionicons name={icon} size={26} color={color} />
        <View style={{ marginLeft: 12, flex: 1 }}>
          <T style={{ fontWeight: '800' }}>{label}</T>
          <T style={{ color: C.sub, fontSize: 12 }}>{handle}</T>
        </View>
        <Ionicons name="open-outline" size={18} color={C.sub} />
      </Row>
    </Card>
  );
}

const hero = {
  btn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center' as const, justifyContent: 'center' as const },
  h: { fontWeight: '800' as const, fontSize: 17, marginTop: 22, marginBottom: 10 },
};
