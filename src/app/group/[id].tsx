import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ME, eventById, student } from '@/data/mock';
import { useStore } from '@/lib/store';
import { C, MAXW, R } from '@/lib/theme';
import { FILTER_LABEL } from '@/ui/group-card';
import { Avatar, Btn, Card, Empty, Row, T, Tag, TopBar } from '@/ui/kit';

export default function GroupScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { groupById, messagesFor, sendMsg, leaveGroup, showToast, connections, typing, joinGroup, interests, setActiveGroup } = useStore();
  useFocusEffect(
    useCallback(() => {
      setActiveGroup(String(id));
      return () => setActiveGroup(null);
    }, [id, setActiveGroup])
  );
  const [joining, setJoining] = useState(false);
  const g = groupById(String(id));
  const [text, setText] = useState('');
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  if (!g) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
        <TopBar title="Group" />
        <Empty icon="alert-circle-outline" title="Group not found" sub="It may have been removed by the host." action={<Btn label="Go home" onPress={() => router.replace('/')} />} />
      </SafeAreaView>
    );
  }
  const e = eventById(g.eventId);
  const member = g.memberIds.includes('me');
  const msgs = messagesFor(g.id);

  const send = () => {
    if (!text.trim()) return;
    sendMsg(g.id, text.trim());
    setText('');
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 1800);
  };

  const leave = () =>
    Alert.alert('Leave this group?', 'The group will be told you are not coming with them.', [
      { text: 'Stay', style: 'cancel' },
      {
        text: 'Leave',
        style: 'destructive',
        onPress: () => {
          leaveGroup(g.id);
          showToast('You left the group', 'info');
          router.back();
        },
      },
    ]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={{ flex: 1, width: '100%', maxWidth: MAXW, alignSelf: 'center' }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <TopBar
          title={g.name}
          right={
            member ? (
              <Pressable onPress={leave} hitSlop={10}>
                <Ionicons name="exit-outline" size={24} color={C.sub} />
              </Pressable>
            ) : undefined
          }
        />
        <ScrollView ref={scrollRef} contentContainerStyle={{ padding: 18, paddingBottom: 20 }} onContentSizeChange={() => member && scrollRef.current?.scrollToEnd({ animated: true })}>
          <Card style={{ borderColor: C.orange }}>
            <T style={{ color: C.sub, fontSize: 13 }}>{e.emoji} {e.title}</T>
            <Row style={{ marginTop: 10 }}>
              <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: C.redSoft, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="location" size={24} color={C.red} />
              </View>
              <View style={{ marginLeft: 12, flex: 1 }}>
                <T style={{ fontWeight: '900', fontSize: 17 }}>{g.meetPoint}</T>
                <T style={{ color: C.sub, marginTop: 2 }}>Meet at {g.meetTime} · Event at {e.time}</T>
              </View>
            </Row>
            <Row style={{ marginTop: 12, backgroundColor: C.card2, borderRadius: R.md, padding: 10 }}>
              <Ionicons name="home" size={16} color={C.green} />
              <T style={{ color: C.sub, fontSize: 13, marginLeft: 8, flex: 1 }}>
                Return plan: leave together at {e.endsAt}, heading to {g.returnTo}
              </T>
            </Row>
            <Row style={{ flexWrap: 'wrap', marginTop: 4 }}>
              {g.filters.map((f) => (
                <Tag key={f} label={FILTER_LABEL[f].label} color={FILTER_LABEL[f].color} />
              ))}
            </Row>
            {member && <Btn label="Open event-day mode" icon="flash" style={{ marginTop: 14, height: 48 }} onPress={() => router.push(`/eventday/${e.id}`)} />}
          </Card>

          <T style={{ fontWeight: '800', fontSize: 17, marginTop: 22, marginBottom: 8 }}>
            Members · {g.memberIds.length}/{g.maxSize}
          </T>
          {g.memberIds.map((mid) => {
            const p = student(mid);
            const isMe = mid === 'me';
            return (
              <Card key={mid} onPress={isMe ? undefined : () => router.push(`/person/${mid}`)} style={{ marginBottom: 8, padding: 12 }}>
                <Row>
                  <Avatar p={p} size={44} />
                  <View style={{ marginLeft: 10, flex: 1 }}>
                    <T style={{ fontWeight: '800' }}>
                      {isMe ? 'You' : p.name} {g.hostId === mid ? '· Host' : ''}
                    </T>
                    <T style={{ color: C.sub, fontSize: 12 }}>
                      {p.college} · {p.year}
                    </T>
                    {!isMe && (
                      <Row style={{ marginTop: 3, gap: 10 }}>
                        <Row>
                          <Ionicons name="trophy" size={12} color={C.gold} />
                          <T style={{ color: C.gold, fontSize: 12, fontWeight: '700', marginLeft: 4 }}>
                            {p.hackathons} hackathon{p.hackathons === 1 ? '' : 's'}
                          </T>
                        </Row>
                        <Row>
                          <Ionicons name="ticket" size={12} color={C.gold} />
                          <T style={{ color: C.gold, fontSize: 12, fontWeight: '700', marginLeft: 4 }}>{p.eventsAttended} events</T>
                        </Row>
                        <Row>
                          <Ionicons name="shield-checkmark" size={12} color={C.green} />
                          <T style={{ color: C.green, fontSize: 12, fontWeight: '700', marginLeft: 3 }}>Verified</T>
                        </Row>
                      </Row>
                    )}
                  </View>
                  {!isMe && <Ionicons name="chevron-forward" size={18} color={C.sub} />}
                </Row>
                {!isMe && (
                  <Row style={{ flexWrap: 'wrap', marginTop: 4 }}>
                    {p.interests.map((i) => (
                      <Tag key={i} label={i + (interests.includes(i) ? ' · shared' : '')} color={interests.includes(i) ? C.gold : C.purple} />
                    ))}
                    {p.firstTimer && <Tag label="First-timer" color={C.blue} />}
                    {connections.includes(mid) && <Tag label="Connected" color={C.green} />}
                  </Row>
                )}
              </Card>
            );
          })}

          <T style={{ fontWeight: '800', fontSize: 17, marginTop: 20, marginBottom: 10 }}>Group chat</T>
          {!member ? (
            <Card>
              <T style={{ color: C.sub }}>Join this group to see the chat and plan together.</T>
              <Btn
                label={g.memberIds.length >= g.maxSize ? 'Group full' : 'Join this group'}
                disabled={g.memberIds.length >= g.maxSize}
                loading={joining}
                style={{ marginTop: 12, height: 48 }}
                onPress={() => {
                  setJoining(true);
                  setTimeout(() => {
                    const r = joinGroup(g.id);
                    setJoining(false);
                    showToast(r.ok ? 'You joined the group! Say hi 👋' : r.error || 'Could not join', r.ok ? 'success' : 'error');
                  }, 800);
                }}
              />
            </Card>
          ) : (
            msgs.map((m) => {
              const mineMsg = m.from === 'me';
              const p = student(m.from);
              return (
                <Row key={m.id} style={{ alignItems: 'flex-end', marginBottom: 10, justifyContent: mineMsg ? 'flex-end' : 'flex-start' }}>
                  {!mineMsg && <Avatar p={p} size={28} />}
                  <View
                    style={{
                      maxWidth: '78%',
                      marginLeft: mineMsg ? 0 : 8,
                      backgroundColor: mineMsg ? C.red : C.card2,
                      padding: 10,
                      paddingHorizontal: 12,
                      borderRadius: 16,
                      borderBottomRightRadius: mineMsg ? 4 : 16,
                      borderBottomLeftRadius: mineMsg ? 16 : 4,
                    }}>
                    {!mineMsg && <T style={{ color: p.color, fontSize: 12, fontWeight: '800', marginBottom: 2 }}>{p.name.split(' ')[0]}</T>}
                    <T style={{ lineHeight: 20 }}>{m.text}</T>
                  </View>
                </Row>
              );
            })
          )}
          {member && typing[g.id] ? (
            <Row style={{ marginTop: 2 }}>
              <Avatar p={student(typing[g.id]!)} size={22} />
              <T style={{ color: C.sub, fontSize: 13, marginLeft: 8, fontStyle: 'italic' }}>{student(typing[g.id]!).name.split(' ')[0]} is typing…</T>
            </Row>
          ) : null}
        </ScrollView>
        {member && (
          <Row style={{ padding: 12, borderTopWidth: 1, borderTopColor: C.border, gap: 10 }}>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder="Message the group…"
              placeholderTextColor={C.dim}
              onSubmitEditing={send}
              returnKeyType="send"
              style={{ flex: 1, backgroundColor: C.card, borderRadius: R.pill, paddingHorizontal: 16, height: 46, color: '#fff', borderWidth: 1, borderColor: C.border }}
            />
            <Pressable onPress={send} style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: C.orange, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="send" size={20} color="#fff" />
            </Pressable>
          </Row>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
