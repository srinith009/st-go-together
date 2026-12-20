import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';

import { setTab as trackTab } from '@/lib/analytics';
import { Pressable, StyleSheet, View } from 'react-native';

import { C, MAXW } from '@/lib/theme';
import CrewsTab from '@/tabs/crews';
import HomeTab from '@/tabs/home';
import ProfileTab from '@/tabs/profile';
import TicketsTab from '@/tabs/tickets';
import { IconName, T } from '@/ui/kit';

const TABS: { key: string; label: string; icon: IconName; iconOn: IconName }[] = [
  { key: 'home', label: 'Discover', icon: 'compass-outline', iconOn: 'compass' },
  { key: 'tickets', label: 'My Plans', icon: 'ticket-outline', iconOn: 'ticket' },
  { key: 'crews', label: 'Crews', icon: 'people-outline', iconOn: 'people' },
  { key: 'profile', label: 'Profile', icon: 'person-outline', iconOn: 'person' },
];

export default function Shell() {
  const [tab, setTab] = useState('home');
  useEffect(() => {
    trackTab(TABS.find((t) => t.key === tab)?.label || tab);
  }, [tab]);
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {tab === 'home' && <HomeTab goTab={setTab} />}
      {tab === 'tickets' && <TicketsTab goTab={setTab} />}
      {tab === 'crews' && <CrewsTab goTab={setTab} />}
      {tab === 'profile' && <ProfileTab goTab={setTab} />}
      <View style={s.barWrap} pointerEvents="box-none">
        <View style={s.bar}>
          {TABS.map((t) => {
            const on = t.key === tab;
            return (
              <Pressable key={t.key} onPress={() => setTab(t.key)} style={[s.item, on && s.itemOn]}>
                <Ionicons name={on ? t.iconOn : t.icon} size={21} color={on ? '#fff' : '#6E6E76'} />
                <T style={{ fontSize: 11, marginTop: 2, fontWeight: on ? '700' : '500', color: on ? '#fff' : '#6E6E76', letterSpacing: 0.6 }}>{t.label.toUpperCase()}</T>
                {on ? <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: C.red, marginTop: 4 }} /> : <View style={{ height: 8 }} />}
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  barWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.96)', borderTopWidth: StyleSheet.hairlineWidth * 2, borderTopColor: '#1C1C20' },
  bar: {
    flexDirection: 'row',
    backgroundColor: 'transparent',
    paddingTop: 8,
    paddingBottom: 14,
    width: '100%',
    maxWidth: MAXW,
    elevation: 10,
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 14,
  },
  item: { flex: 1, alignItems: 'center', paddingVertical: 4 },
  itemOn: {},
});
