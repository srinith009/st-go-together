import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { COLLEGES, ME, eventById } from '@/data/mock';
import { track } from '@/lib/analytics';
import { useStore } from '@/lib/store';
import { C } from '@/lib/theme';
import { GroupCard } from '@/ui/group-card';
import { Btn, Card, Chip, Empty, Row, Screen, T, TopBar } from '@/ui/kit';

type G = 'space' | 'first' | 'vibe';

export default function GroupsScreen() {
  const { eventId } = useLocalSearchParams<{ eventId: string }>();
  const e = eventById(String(eventId));
  const { groupsFor, joinGroup, showToast, bookings, myGroupFor, interests } = useStore();
  const [area, setArea] = useState('All');
  const [college, setCollege] = useState('Any');
  const [gen, setGen] = useState<G[]>([]);
  const [joining, setJoining] = useState<string | null>(null);
  const mine = myGroupFor(e.id);
  useEffect(() => {
    if (area !== 'All' || college !== 'Any' || gen.length) track('group_filter', { area, college, more: gen.join(',') });
  }, [area, college, gen]);

  const all = groupsFor(e.id);
  const visible = all.filter((g) => !g.filters.includes('girls') || ME.gender === 'F');
  const hiddenGirls = all.length - visible.length;
  const areas = ['All', ...Array.from(new Set(visible.map((g) => g.area)))];
  const toggle = (f: G) => setGen((p) => (p.includes(f) ? p.filter((x) => x !== f) : [...p, f]));

  const list = visible.filter((g) => {
    if (area !== 'All' && g.area !== area) return false;
    if (college === 'Mine' && g.collegeOnly !== ME.college) return false;
    if (college === 'Open' && g.collegeOnly) return false;
    if (gen.includes('space') && g.memberIds.length >= g.maxSize) return false;
    if (gen.includes('first') && !g.filters.includes('first')) return false;
    if (gen.includes('vibe') && !g.interests.some((i) => interests.includes(i))) return false;
    return true;
  });

  const join = (gid: string) => {
    setJoining(gid);
    setTimeout(() => {
      const r = joinGroup(gid);
      setJoining(null);
      if (r.ok) {
        showToast('You joined the group! Say hi 👋');
        router.replace(`/group/${gid}`);
      } else showToast(r.error || 'Could not join', 'error');
    }, 900);
  };

  return (
    <Screen
      header={<TopBar title="Go-Together groups" />}
      footer={<Btn kind="ghost" label="Start a group near me" icon="add-circle" onPress={() => router.push(`/create-group/${e.id}`)} />}>
      <T style={{ color: C.sub }}>{e.title}</T>
      <T style={{ fontSize: 22, fontWeight: '900', marginTop: 4 }}>Pick where you'll meet</T>
      <T style={{ color: C.sub, marginTop: 4, lineHeight: 20 }}>Small groups of 4–6 who meet at a spot, travel together and come back together.</T>

      {!bookings[e.id] && (
        <Card style={{ marginTop: 14, borderColor: C.orange }}>
          <T style={{ fontWeight: '800' }}>Book your ticket to join</T>
          <T style={{ color: C.sub, fontSize: 13, marginTop: 4 }}>Groups are only for verified ticket holders, so everyone is safe.</T>
          <Btn label="Book ticket" style={{ marginTop: 12, height: 46 }} onPress={() => router.push('/book/' + e.id)} />
        </Card>
      )}

      <FilterLabel text="📍 Place" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {areas.map((a) => (
          <Chip key={a} label={a} active={area === a} onPress={() => setArea(a)} />
        ))}
      </ScrollView>
      <FilterLabel text="🎓 College" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <Chip label="Any college" active={college === 'Any'} onPress={() => setCollege('Any')} />
        <Chip label={`Only ${ME.college}`} active={college === 'Mine'} onPress={() => setCollege('Mine')} />
        <Chip label="Open to all colleges" active={college === 'Open'} onPress={() => setCollege('Open')} />
      </ScrollView>
      <FilterLabel text="✨ More" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        <Chip label="Has space" icon="person-add" active={gen.includes('space')} onPress={() => toggle('space')} />
        <Chip label="First-timers" icon="leaf" active={gen.includes('first')} onPress={() => toggle('first')} />
        <Chip label="Matches my vibe" icon="sparkles" active={gen.includes('vibe')} onPress={() => toggle('vibe')} />
      </View>

      {hiddenGirls > 0 && (
        <Row style={{ marginTop: 6, backgroundColor: 'rgba(236,72,153,0.1)', padding: 10, borderRadius: 12 }}>
          <T style={{ color: C.pink, fontSize: 12, flex: 1 }}>
            👭 {hiddenGirls} girls-only group{hiddenGirls > 1 ? 's are' : ' is'} hidden. They're only visible to women, for safety.
          </T>
        </Row>
      )}

      <T style={{ color: C.sub, fontSize: 13, marginTop: 14, marginBottom: 8 }}>
        {list.length} group{list.length === 1 ? '' : 's'} found
      </T>
      {list.length === 0 ? (
        <Empty
          icon="people-outline"
          title="No group matches these filters"
          sub="Be the first. Start a group from your area and others going solo will join you."
          action={<Btn label="Start a group" icon="add" onPress={() => router.push(`/create-group/${e.id}`)} />}
        />
      ) : (
        list.map((g) => {
          const isMine = mine?.id === g.id;
          const full = g.memberIds.length >= g.maxSize;
          const locked = !!g.collegeOnly && g.collegeOnly !== ME.college;
          return (
            <GroupCard
              key={g.id}
              g={g}
              onPress={() => router.push(`/group/${g.id}`)}
              action={
                isMine ? (
                  <Pressable onPress={() => router.push(`/group/${g.id}`)}>
                    <T style={{ color: C.orange, fontWeight: '800' }}>Open →</T>
                  </Pressable>
                ) : (
                  <Btn
                    label={full ? 'Full' : locked ? `${g.collegeOnly} only` : 'Join'}
                    disabled={full || locked}
                    loading={joining === g.id}
                    style={{ height: 38, paddingHorizontal: 22 }}
                    onPress={() => join(g.id)}
                  />
                )
              }
            />
          );
        })
      )}
      <T style={{ color: C.dim, fontSize: 12, marginTop: 6 }}>🔒 Only verified students with a ticket can see or join these groups.</T>
      <View style={{ height: 1 }}>{COLLEGES.length ? null : null}</View>
    </Screen>
  );
}

function FilterLabel({ text }: { text: string }) {
  return <T style={{ color: C.sub, fontSize: 12, fontWeight: '800', marginTop: 14, marginBottom: 8, letterSpacing: 0.5 }}>{text.toUpperCase()}</T>;
}
