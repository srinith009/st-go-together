import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useStore } from '@/lib/store';
import { C, MAXW, R } from '@/lib/theme';
import { Btn, Chip, Row, T } from '@/ui/kit';

const SKILL_SUGGEST = ['React Native', 'UI/UX', 'Public Speaking', 'Figma', 'C++', 'Data Analysis', 'Photography', 'Leadership'];

export default function EditSection() {
  const { type, id } = useLocalSearchParams<{ type: 'experience' | 'education' | 'skill'; id?: string }>();
  const { profile, saveProfile, showToast } = useStore();
  const exp = type === 'experience' ? profile.experience.find((x) => x.id === id) : undefined;
  const edu = type === 'education' ? profile.education.find((x) => x.id === id) : undefined;

  const [a, setA] = useState(exp?.role || edu?.school || '');
  const [b, setB] = useState(exp?.company || edu?.degree || '');
  const [c, setC] = useState(exp?.type || edu?.branch || '');
  const [start, setStart] = useState(exp?.start || edu?.start || '');
  const [end, setEnd] = useState(exp?.end || edu?.end || '');
  const [loc, setLoc] = useState(exp?.location || 'Hyderabad');
  const [skill, setSkill] = useState('');

  const title = type === 'skill' ? 'Add skills' : `${id ? 'Edit' : 'Add'} ${type}`;

  const save = () => {
    if (type === 'skill') {
      const v = skill.trim();
      if (!v) return showToast('Type a skill', 'error');
      if (profile.skills.includes(v)) return showToast('Already added', 'error');
      saveProfile({ skills: [...profile.skills, v] });
      showToast(`Added ${v}`);
      setSkill('');
      return;
    }
    if (!a.trim() || !b.trim()) return showToast('Please fill the first two fields', 'error');
    if (type === 'experience') {
      const item = { id: id || 'x' + Date.now(), role: a.trim(), company: b.trim(), type: c.trim() || 'internship', start: start.trim(), end: end.trim() || 'Present', location: loc.trim() };
      saveProfile({ experience: id ? profile.experience.map((x) => (x.id === id ? item : x)) : [...profile.experience, item] });
    } else {
      const item = { id: id || 'ed' + Date.now(), school: a.trim(), degree: b.trim(), branch: c.trim(), start: start.trim(), end: end.trim() || 'Present' };
      saveProfile({ education: id ? profile.education.map((x) => (x.id === id ? item : x)) : [...profile.education, item] });
    }
    showToast(id ? 'Updated ✓' : 'Added ✓');
    router.back();
  };

  const L = type === 'experience'
    ? ['Role / title', 'Company', 'Type (internship, freelance…)', 'Start (e.g. Jun 2026)', 'End (or Present)']
    : ['College / school', 'Degree (e.g. Graduation)', 'Branch (e.g. CSM)', 'Start year', 'End year (or Present)'];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#1A1A1C' }} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={{ flex: 1, width: '100%', maxWidth: MAXW, alignSelf: 'center' }}>
        <Row style={{ padding: 18, paddingBottom: 6 }}>
          <T style={{ fontSize: 20, fontWeight: '800', flex: 1, textTransform: 'capitalize' }}>{title}</T>
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Ionicons name="close" size={28} color="#fff" />
          </Pressable>
        </Row>
        <ScrollView contentContainerStyle={{ padding: 18 }}>
          {type === 'skill' ? (
            <>
              <F label="Skill" value={skill} onChange={setSkill} />
              <T style={{ color: C.sub, marginTop: 14, marginBottom: 8 }}>Suggestions</T>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                {SKILL_SUGGEST.filter((x) => !profile.skills.includes(x)).map((x) => (
                  <Chip key={x} label={`+ ${x}`} onPress={() => setSkill(x)} />
                ))}
              </View>
              <T style={{ color: C.sub, marginTop: 14, marginBottom: 8 }}>Your skills (tap to remove)</T>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                {profile.skills.map((x) => (
                  <Chip key={x} label={`${x}  ✕`} active onPress={() => saveProfile({ skills: profile.skills.filter((y) => y !== x) })} />
                ))}
              </View>
              <Btn label="Add skill" icon="add" style={{ marginTop: 20, backgroundColor: C.red }} onPress={save} />
            </>
          ) : (
            <>
              <F label={L[0]} value={a} onChange={setA} />
              <F label={L[1]} value={b} onChange={setB} />
              <F label={L[2]} value={c} onChange={setC} />
              <Row style={{ gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <F label={L[3]} value={start} onChange={setStart} />
                </View>
                <View style={{ flex: 1 }}>
                  <F label={L[4]} value={end} onChange={setEnd} />
                </View>
              </Row>
              {type === 'experience' && <F label="Location" value={loc} onChange={setLoc} />}
              <Btn label="Save changes" style={{ marginTop: 24, backgroundColor: C.red }} onPress={save} />
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function F({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <View style={{ marginTop: 12 }}>
      <T style={{ fontWeight: '700', marginBottom: 6 }}>{label}</T>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholderTextColor="#777"
        style={{ backgroundColor: '#3A3A36', borderRadius: R.lg, color: '#fff', paddingHorizontal: 16, height: 52, fontSize: 15 }}
      />
    </View>
  );
}
