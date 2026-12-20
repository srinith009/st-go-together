import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Switch, TextInput, View } from 'react-native';

import { INTERESTS, ME, MEET_POINTS, MEET_TIMES, eventById } from '@/data/mock';
import { useStore } from '@/lib/store';
import { C, R } from '@/lib/theme';
import { Btn, Card, Chip, Row, Screen, T, TopBar } from '@/ui/kit';

export default function CreateGroup() {
  const { eventId } = useLocalSearchParams<{ eventId: string }>();
  const e = eventById(String(eventId));
  const { createGroup, showToast, interests: myInterests } = useStore();
  const [point, setPoint] = useState('');
  const [custom, setCustom] = useState('');
  const [customArea, setCustomArea] = useState('');
  const [time, setTime] = useState(MEET_TIMES[1]);
  const [ret, setRet] = useState('');
  const [name, setName] = useState('');
  const [girls, setGirls] = useState(false);
  const [collegeOnly, setCollegeOnly] = useState(false);
  const [first, setFirst] = useState(true);
  const [vibe, setVibe] = useState<string[]>(myInterests.filter((i) => e.interests.includes(i)).slice(0, 2));
  const [size, setSize] = useState(5);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  const preset = MEET_POINTS.find((p) => p.label === point);
  const meetPoint = point === 'custom' ? custom : point;
  const area = preset ? preset.area : customArea || 'Hyderabad';

  const save = () => {
    if (!meetPoint.trim()) return setErr('Choose where your group will meet');
    if (point === 'custom' && !customArea.trim()) return setErr('Add the area for your meeting point');
    setErr('');
    setSaving(true);
    setTimeout(() => {
      const r = createGroup({
        eventId: e.id,
        name,
        meetPoint,
        area,
        collegeOnly: collegeOnly ? ME.college : undefined,
        interests: vibe.length ? vibe : e.interests,
        meetTime: time,
        returnTo: ret.trim() || area,
        filters: [...(girls ? (['girls'] as const) : []), ...(collegeOnly ? (['college'] as const) : []), ...(first ? (['first'] as const) : [])],
        maxSize: size,
        note: 'New group, everyone welcome!',
      });
      setSaving(false);
      if (r.ok && r.id) {
        showToast('Group created! Students going solo can now find and join you.');
        router.replace(`/group/${r.id}`);
      } else {
        setErr(r.error || 'Something went wrong');
        showToast(r.error || 'Something went wrong', 'error');
      }
    }, 900);
  };

  return (
    <Screen header={<TopBar title="Start a group" />} footer={<Btn label="Create group" icon="people" loading={saving} onPress={save} />}>
      <T style={{ color: C.sub }}>
        {e.title} · {e.time}
      </T>

      <Label text="Group name (optional)" />
      <Input value={name} onChange={setName} placeholder="e.g. CMR concert gang" />

      <Label text="📍 Where will you meet?" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {MEET_POINTS.map((p) => (
          <Chip key={p.label} label={p.label} icon="location" active={point === p.label} onPress={() => setPoint(p.label)} />
        ))}
        <Chip label="Other…" icon="create" active={point === 'custom'} onPress={() => setPoint('custom')} />
      </View>
      {point === 'custom' && (
        <View style={{ gap: 8 }}>
          <Input value={custom} onChange={setCustom} placeholder="Meeting spot, e.g. Kothaguda junction" />
          <Input value={customArea} onChange={setCustomArea} placeholder="Area, e.g. Kondapur" />
        </View>
      )}

      <Label text="⏰ Meet time" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {MEET_TIMES.map((t) => (
          <Chip key={t} label={t} active={time === t} onPress={() => setTime(t)} />
        ))}
      </View>

      <Label text="🏠 Heading back towards" />
      <Input value={ret} onChange={setRet} placeholder="e.g. Ameerpet / Kukatpally" />

      <Label text="✨ Group vibe" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {INTERESTS.map((i) => (
          <Chip key={i} label={i} active={vibe.includes(i)} onPress={() => setVibe((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i].slice(-3)))} />
        ))}
      </View>

      <Label text="👥 Who can join" />
      <Card>
        <Toggle label={`🎓 Only ${ME.college} students`} sub="Verified with college email" value={collegeOnly} onChange={setCollegeOnly} />
        <Divider />
        <Toggle label="🌱 First-timers welcome" sub="Mark as beginner friendly" value={first} onChange={setFirst} />
        <Divider />
        <Toggle
          label="👭 Girls only"
          sub={ME.gender === 'F' ? 'Only women can see and join' : 'Only available to women hosts'}
          value={girls}
          onChange={setGirls}
          disabled={ME.gender !== 'F'}
        />
      </Card>

      <Label text="Group size" />
      <Row style={{ gap: 8 }}>
        {[4, 5, 6].map((n) => (
          <Pressable
            key={n}
            onPress={() => setSize(n)}
            style={{ flex: 1, height: 48, borderRadius: R.md, alignItems: 'center', justifyContent: 'center', backgroundColor: size === n ? C.red : C.card, borderWidth: 1, borderColor: size === n ? C.red : C.border }}>
            <T style={{ fontWeight: '800' }}>{n} people</T>
          </Pressable>
        ))}
      </Row>
      {err ? <T style={{ color: C.red, marginTop: 14 }}>⚠ {err}</T> : null}
    </Screen>
  );
}

const Divider = () => <View style={{ height: 1, backgroundColor: C.border, marginVertical: 12 }} />;

function Label({ text }: { text: string }) {
  return <T style={{ fontWeight: '800', fontSize: 16, marginTop: 22, marginBottom: 10 }}>{text}</T>;
}

function Input({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <TextInput
      value={value}
      onChangeText={onChange}
      placeholder={placeholder}
      placeholderTextColor={C.dim}
      style={{ backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: R.md, color: '#fff', paddingHorizontal: 14, height: 50, fontSize: 15 }}
    />
  );
}

function Toggle({ label, sub, value, onChange, disabled }: { label: string; sub: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <Row style={{ opacity: disabled ? 0.5 : 1 }}>
      <View style={{ flex: 1 }}>
        <T style={{ fontWeight: '700' }}>{label}</T>
        <T style={{ color: C.sub, fontSize: 12, marginTop: 2 }}>{sub}</T>
      </View>
      <Switch value={value} disabled={disabled} onValueChange={onChange} trackColor={{ true: C.red, false: C.border }} thumbColor="#fff" />
    </Row>
  );
}
