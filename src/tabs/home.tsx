import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';

import { EVENTS, INTERESTS, ME, eventById } from '@/data/mock';
import { useStore } from '@/lib/store';
import { C, MAXW, R } from '@/lib/theme';
import { Avatar, Card, Chip, CoinPill, Empty, IconText, LiveBadge, Poster, Row, Screen, Section, T, Tag } from '@/ui/kit';

export default function HomeTab({ goTab }: { goTab: (t: string) => void }) {
  const { interests, toggleInterest, bookings, myGroupFor, profile, lastActivity, online, stats, unread, incoming, affinity } = useStore();
  const badge = unread + incoming.length;
  const [, force] = useState(0);
  useEffect(() => {
    const t = setInterval(() => force((x) => x + 1), 5000);
    return () => clearInterval(t);
  }, []);
  const [slide, setSlide] = useState(0);
  const { width: winW } = useWindowDimensions();
  const cardW = Math.min(winW, MAXW) - 36 - 28;
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 700);
    return () => clearTimeout(t);
  }, []);

  const totalAff = Object.values(affinity).reduce((a, b) => a + b, 0);
  const scored = EVENTS.map((e) => {
    const match = e.interests.filter((i) => interests.includes(i));
    const learned = e.interests.reduce((a, i) => a + (affinity[i] || 0), 0);
    const topLearned = [...e.interests].sort((a, b) => (affinity[b] || 0) - (affinity[a] || 0))[0];
    const score = match.length * 4 + learned * 1.5 + (e.date === 'Today' ? 3 : 0) + (bookings[e.id] ? -20 : 0);
    return { e, match, score, topLearned, learnedFor: affinity[topLearned] || 0 };
  })
    .filter((x) => interests.length === 0 || x.match.length > 0 || x.learnedFor > 0)
    .sort((a, b) => b.score - a.score);
  const taste = Object.entries(affinity)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  const upcoming = Object.keys(bookings).filter((id) => bookings[id].status !== 'done');

  return (
    <Screen
      header={
        <Row style={{ paddingHorizontal: 18, paddingTop: 8, paddingBottom: 6 }}>
          <Pressable onPress={() => goTab('profile')}>
            <Avatar p={ME} size={38} />
          </Pressable>
          <View style={{ marginLeft: 10 }}>
            <CoinPill />
          </View>
          <View style={{ flex: 1 }} />
          <Pressable onPress={() => router.push('/notifications')} style={{ width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="notifications-outline" size={19} color="#fff" />
            {badge ? (
              <View style={{ position: 'absolute', top: 4, right: 4, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: C.red, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
                <T style={{ fontSize: 10, fontWeight: '900' }}>{badge > 9 ? '9+' : badge}</T>
              </View>
            ) : null}
          </Pressable>
        </Row>
      }>
      <T style={{ fontSize: 11.5, fontWeight: '700', letterSpacing: 1.8, color: C.sub, marginTop: 6 }}>TONIGHT IN HYDERABAD</T>
      <T style={{ fontSize: 34, fontWeight: '700', lineHeight: 36, marginTop: 6 }}>
        Nobody to go with?{'\n'}
        <T style={{ fontSize: 34, fontWeight: '700', color: C.red }}>Go together.</T>
      </T>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={cardW + 12}
        snapToAlignment="start"
        style={{ marginTop: 18, marginHorizontal: -18 }}
        contentContainerStyle={{ paddingHorizontal: 18 }}
        onScroll={(ev) => setSlide(Math.round(ev.nativeEvent.contentOffset.x / (cardW + 12)))}
        scrollEventThrottle={32}>
        {(scored.length ? scored.map((x) => x.e) : EVENTS).map((ev) => {
          const st = stats(ev.id, ev);
          return (
            <Pressable key={ev.id} onPress={() => router.push(`/event/${ev.id}`)} style={{ width: cardW, marginRight: 12 }}>
              <Poster e={ev} height={300} big />
              <Row style={{ marginTop: 14 }}>
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <T style={{ fontSize: 13, color: C.sub }}>
                    <T style={{ fontSize: 13, color: '#fff', fontWeight: '700' }}>{st.solo} going solo</T> · {st.going} going
                  </T>
                  <T style={{ fontSize: 12, color: C.dim, marginTop: 3 }} numberOfLines={2}>
                    Groups leave from metros and college gates
                  </T>
                </View>
                <Pressable
                  onPress={() => router.push(`/event/${ev.id}`)}
                  style={({ pressed }) => ({ backgroundColor: '#fff', borderRadius: 999, paddingHorizontal: 18, paddingVertical: 11, opacity: pressed ? 0.8 : 1 })}>
                  <T style={{ color: '#000', fontWeight: '700', fontSize: 14 }}>Go together</T>
                </Pressable>
              </Row>
            </Pressable>
          );
        })}
      </ScrollView>
      <Row style={{ justifyContent: 'center', marginTop: 14 }}>
        {(scored.length ? scored : EVENTS).map((_, i) => (
          <View key={i} style={{ width: i === slide ? 18 : 6, height: 6, borderRadius: 3, marginHorizontal: 3, backgroundColor: i === slide ? C.red : '#2E2E33' }} />
        ))}
      </Row>

      {online && lastActivity && (
        <Row style={{ marginTop: 22, paddingVertical: 12, borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.border }}>
          <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: C.red }} />
          <T style={{ color: C.red, fontWeight: '700', fontSize: 11, letterSpacing: 1.4, marginLeft: 7 }}>LIVE</T>
          <T style={{ color: C.sub, fontSize: 13, marginLeft: 8, flex: 1 }} numberOfLines={1}>
            {lastActivity.text}
          </T>
          <T style={{ color: C.dim, fontSize: 11 }}>{ago(lastActivity.at)}</T>
        </Row>
      )}

      {upcoming.length > 0 && (
        <>
          <Section title="Your next plan" />
          {upcoming.map((id) => {
            const e = eventById(id);
            const g = myGroupFor(id);
            return (
              <Card key={id} onPress={() => router.push(g ? `/eventday/${id}` : `/event/${id}`)} style={{ marginBottom: 10, borderColor: C.red }}>
                <Row>
                  <T style={{ fontSize: 30 }}>{e.emoji}</T>
                  <View style={{ marginLeft: 12, flex: 1 }}>
                    <T style={{ fontWeight: '800' }} numberOfLines={1}>{e.title}</T>
                    <T style={{ color: C.sub, fontSize: 13, marginTop: 2 }}>
                      {g ? `With ${g.name} · meet ${g.meetTime}` : 'Going solo · find a group →'}
                    </T>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={C.sub} />
                </Row>
              </Card>
            );
          })}
        </>
      )}

      <Section title="Your vibe" sub="We use this to pick events for you" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {INTERESTS.map((i) => (
          <Chip key={i} label={i} active={interests.includes(i)} onPress={() => toggleInterest(i)} />
        ))}
      </View>

      {totalAff > 0 && (
        <Card style={{ marginTop: 18 }}>
          <Row>
            <Ionicons name="pulse" size={18} color={C.red} />
            <T style={{ fontWeight: '800', marginLeft: 8, flex: 1 }}>Your taste, learned from your activity</T>
          </Row>
          {taste.map(([k, v]) => (
            <Row key={k} style={{ marginTop: 10 }}>
              <T style={{ width: 70, color: C.sub, fontSize: 13 }}>{k}</T>
              <View style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: C.card2, overflow: 'hidden' }}>
                <View style={{ width: `${Math.round((v / totalAff) * 100)}%`, height: 3, backgroundColor: C.red, borderRadius: 4 }} />
              </View>
              <T style={{ width: 40, textAlign: 'right', color: '#fff', fontSize: 12, fontWeight: '700' }}>{Math.round((v / totalAff) * 100)}%</T>
            </Row>
          ))}
          <T style={{ color: C.dim, fontSize: 11, marginTop: 10 }}>Updates as you view, book and join. Your "For you" feed re-ranks live.</T>
        </Card>
      )}

      <Section title="For you" sub={totalAff > 0 ? 'Personalised from your taps, bookings and groups' : `${scored.length} events match your vibe`} />
      {loading ? (
        <View style={{ paddingVertical: 40, alignItems: 'center' }}>
          <ActivityIndicator color={C.red} />
          <T style={{ color: C.sub, marginTop: 10 }}>Finding events for you…</T>
        </View>
      ) : scored.length === 0 ? (
        <Empty icon="sparkles-outline" title="Pick a vibe" sub="Select at least one interest above to see events picked for you." />
      ) : (
        scored.slice(1).map(({ e, match, topLearned, learnedFor }, i) => { const idx = i + 1; return (
          <Card key={e.id} onPress={() => router.push(`/event/${e.id}`)} style={{ marginBottom: 26, padding: 0, backgroundColor: 'transparent', borderWidth: 0 }}>
            <Poster e={e} height={190} />
            <View style={{ paddingTop: 10 }}>
              <Row style={{ flexWrap: 'wrap' }}>
                {e.soloLastTime >= 25 && <Tag label="Solo-friendly" color={C.green} />}
                <Tag label={`${stats(e.id, e).solo} going solo`} color="#FFFFFF" />
                {bookings[e.id] && <Tag label="Booked ✓" color={C.orange} />}
              </Row>
              {learnedFor >= 2 ? (
                <IconText icon="flash" color={C.red} text={`${idx === 0 ? 'Top pick · ' : ''}Because you've been exploring ${topLearned} events`} />
              ) : match.length > 0 ? (
                <IconText icon="flash" color={C.red} text={`${idx === 0 ? 'Top pick · ' : ''}Because you like ${match.join(' & ')}`} />
              ) : null}
              <Row style={{ justifyContent: 'space-between', marginTop: 8 }}>
                <T style={{ color: C.sub, fontSize: 13 }}>{stats(e.id, e).going} going · {e.fromCollege} from {ME.college}</T>
                <T style={{ fontWeight: '700', color: e.price ? '#fff' : C.green }}>{e.price ? `₹${e.price}` : 'FREE'}</T>
              </Row>
            </View>
          </Card>
        ); })
      )}
      <View style={{ height: 30 }} />
    </Screen>
  );
}

function ago(at: number) {
  const sec = Math.max(1, Math.round((Date.now() - at) / 1000));
  return sec < 60 ? `${sec}s ago` : `${Math.round(sec / 60)}m ago`;
}
