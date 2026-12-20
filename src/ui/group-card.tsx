import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';

import { Group, student } from '@/data/mock';
import { C } from '@/lib/theme';
import { AvatarStack, Card, Row, T, Tag } from '@/ui/kit';

export const FILTER_LABEL: Record<string, { label: string; color: string }> = {
  girls: { label: 'Girls only', color: C.pink },
  college: { label: 'Same college', color: C.gold },
  first: { label: 'First-timers', color: C.blue },
};

export function GroupCard({ g, onPress, action }: { g: Group; onPress?: () => void; action?: React.ReactNode }) {
  const people = g.memberIds.map(student);
  const full = g.memberIds.length >= g.maxSize;
  const mine = g.memberIds.includes('me');
  const icon = g.meetPoint.toLowerCase().includes('metro') ? 'train' : g.meetPoint.toLowerCase().includes('gate') ? 'school' : 'bus';
  const tags: { label: string; color: string }[] = [];
  if (g.collegeOnly) tags.push({ label: `${g.collegeOnly} only`, color: C.gold });
  if (g.filters.includes('girls')) tags.push(FILTER_LABEL.girls);
  if (g.filters.includes('first')) tags.push(FILTER_LABEL.first);
  return (
    <Card onPress={onPress} style={{ marginBottom: 12, borderColor: mine ? C.orange : C.border }}>
      <Row>
        <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: C.redSoft, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={icon} size={22} color={C.red} />
        </View>
        <View style={{ marginLeft: 12, flex: 1 }}>
          <Row>
            <T style={{ fontWeight: '800', fontSize: 16, flexShrink: 1 }} numberOfLines={1}>
              {g.name}
            </T>
            {mine && <Tag label="Your group" color={C.green} />}
          </Row>
          <T style={{ color: C.sub, fontSize: 13, marginTop: 2 }} numberOfLines={1}>
            {g.meetPoint} · {g.meetTime}
          </T>
          <T style={{ color: C.dim, fontSize: 12, marginTop: 1 }} numberOfLines={1}>
            Back together to {g.returnTo} · {g.interests.join(', ')}
          </T>
        </View>
      </Row>
      {tags.length > 0 && (
        <Row style={{ flexWrap: 'wrap', marginTop: 4 }}>
          {tags.map((t) => (
            <Tag key={t.label} label={t.label} color={t.color} />
          ))}
        </Row>
      )}
      <Row style={{ marginTop: 12, justifyContent: 'space-between' }}>
        <Row>
          <AvatarStack people={people} size={28} />
          <View style={{ marginLeft: 8 }}>
            <T style={{ color: full ? C.red : C.sub, fontSize: 13, fontWeight: '700' }}>{full ? 'Full' : `${g.memberIds.length}/${g.maxSize} joined`}</T>
            <Row>
              <Ionicons name="shield-checkmark" size={11} color={C.green} />
              <T style={{ color: C.green, fontSize: 10, fontWeight: '700', marginLeft: 3 }}>All verified</T>
            </Row>
          </View>
        </Row>
        {action}
      </Row>
    </Card>
  );
}
