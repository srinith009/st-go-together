import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Switch, View } from 'react-native';

import { student } from '@/data/mock';
import { setupNotifications } from '@/lib/notify';
import { useStore } from '@/lib/store';
import { C } from '@/lib/theme';
import { Avatar, Btn, Card, Empty, Row, Screen, Section, T, TopBar } from '@/ui/kit';

const ICON: Record<string, React.ComponentProps<typeof Ionicons>['name']> = { request: 'person-add', message: 'chatbubble', accepted: 'checkmark-circle', system: 'notifications' };

export default function NotificationsScreen() {
  const { incoming, notifs, respondRequest, markAllRead, prefs, setPref, showToast } = useStore();
  useEffect(() => {
    const t = setTimeout(markAllRead, 800);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Screen header={<TopBar title="Notifications" />}>
      <Section title="Connection requests" sub={incoming.length ? `${incoming.length} waiting` : 'No pending requests'} />
      {incoming.length === 0 ? (
        <Card>
          <T style={{ color: C.sub }}>When someone from your group or event wants to connect, it shows up here.</T>
        </Card>
      ) : (
        incoming.map((r) => {
          const p = student(r.id);
          return (
            <Card key={r.id} style={{ marginBottom: 10 }} onPress={() => router.push(`/person/${r.id}`)}>
              <Row>
                <Avatar p={p} size={46} />
                <View style={{ marginLeft: 12, flex: 1 }}>
                  <T style={{ fontWeight: '800' }}>{p.name}</T>
                  <T style={{ color: C.sub, fontSize: 12 }}>
                    {p.college} · {p.interests.join(', ')}
                  </T>
                </View>
              </Row>
              <T style={{ color: C.sub, marginTop: 8, lineHeight: 20 }}>"{r.note}"</T>
              <Row style={{ gap: 10, marginTop: 12 }}>
                <Btn kind="ghost" label="Decline" style={{ flex: 1, height: 44 }} onPress={() => respondRequest(r.id, false)} />
                <Btn kind="green" label="Accept" icon="checkmark" style={{ flex: 1, height: 44 }} onPress={() => respondRequest(r.id, true)} />
              </Row>
            </Card>
          );
        })
      )}

      <Section title="Recent" />
      {notifs.length === 0 ? (
        <Empty icon="notifications-outline" title="You're all caught up" sub="Messages from your groups and connection updates will appear here." />
      ) : (
        notifs.map((n) => (
          <Card key={n.id} onPress={n.route ? () => router.push(n.route as never) : undefined} style={{ marginBottom: 8, padding: 12, borderColor: n.read ? C.border : C.orange }}>
            <Row>
              {n.personId ? (
                <Avatar p={student(n.personId)} size={38} />
              ) : (
                <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: C.redSoft, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name={ICON[n.type]} size={18} color={C.red} />
                </View>
              )}
              <View style={{ marginLeft: 10, flex: 1 }}>
                <T style={{ fontWeight: '700', fontSize: 14 }} numberOfLines={1}>
                  {n.title}
                </T>
                <T style={{ color: C.sub, fontSize: 13, marginTop: 2 }} numberOfLines={2}>
                  {n.body}
                </T>
              </View>
              <T style={{ color: C.dim, fontSize: 11, marginLeft: 6 }}>{ago(n.at)}</T>
            </Row>
          </Card>
        ))
      )}

      <Section title="Notification settings" />
      <Card>
        <Toggle label="🤝 Connection requests" value={prefs.requests} onChange={(v) => setPref('requests', v)} />
        <View style={{ height: 1, backgroundColor: C.border, marginVertical: 12 }} />
        <Toggle label="💬 Group messages" value={prefs.messages} onChange={(v) => setPref('messages', v)} />
      </Card>
      <Btn
        kind="ghost"
        label="Allow phone notifications"
        icon="notifications"
        style={{ marginTop: 14 }}
        onPress={async () => {
          const ok = await setupNotifications();
          showToast(ok ? 'Phone notifications are on' : 'Turn on notifications for Expo Go in Android settings', ok ? 'success' : 'error');
        }}
      />
    </Screen>
  );
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Row>
      <T style={{ flex: 1, fontWeight: '700' }}>{label}</T>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: C.red, false: C.border }} thumbColor="#fff" />
    </Row>
  );
}

function ago(at: number) {
  const sec = Math.max(1, Math.round((Date.now() - at) / 1000));
  return sec < 60 ? `${sec}s` : sec < 3600 ? `${Math.round(sec / 60)}m` : `${Math.round(sec / 3600)}h`;
}
