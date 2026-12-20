import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { useState } from 'react';
import { Alert, View } from 'react-native';

import { ME } from '@/data/mock';
import { shareText } from '@/lib/notify';
import { useStore } from '@/lib/store';
import { C, R } from '@/lib/theme';
import { Btn, Card, Row, Screen, T, TopBar } from '@/ui/kit';

export default function ResumeScreen() {
  const { profile, saveProfile, showToast, interests, bookings, connections } = useStore();
  const [busy, setBusy] = useState(false);
  const attended = Object.values(bookings).filter((b) => b.status === 'done').length;

  const upload = async () => {
    try {
      setBusy(true);
      const r = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'], copyToCacheDirectory: true });
      setBusy(false);
      if (r.canceled || !r.assets?.[0]) return;
      const a = r.assets[0];
      saveProfile({ resume: { name: a.name, size: a.size || 0, at: Date.now() } });
      showToast('Resume uploaded ✓ Recruiters on st. can now see it');
    } catch {
      setBusy(false);
      showToast('Could not open files', 'error');
    }
  };

  const text = [
    profile.name.toUpperCase(),
    `${profile.title} · @${profile.handle} · Hyderabad`,
    '',
    profile.bio,
    '',
    'EDUCATION',
    ...profile.education.map((e) => `• ${e.school} — ${e.degree}, ${e.branch} (${e.start} – ${e.end})`),
    '',
    'EXPERIENCE',
    ...profile.experience.map((x) => `• ${x.role}, ${x.company} · ${x.type} (${x.start} – ${x.end}), ${x.location}`),
    '',
    'SKILLS',
    profile.skills.join(' · '),
    '',
    'INTERESTS & COMMUNITY',
    `${interests.join(' · ')} · ${ME.hackathons}+ hackathons · ${attended} events attended · ${connections.length} connections via st.`,
  ].join('\n');

  return (
    <Screen header={<TopBar title="Resume" />}>
      <Card style={{ borderColor: profile.resume ? C.green : C.border }}>
        {profile.resume ? (
          <Row>
            <View style={{ width: 46, height: 46, borderRadius: 12, backgroundColor: C.redSoft, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="document-text" size={24} color={C.red} />
            </View>
            <View style={{ marginLeft: 12, flex: 1 }}>
              <T style={{ fontWeight: '800' }} numberOfLines={1}>
                {profile.resume.name}
              </T>
              <T style={{ color: C.sub, fontSize: 12 }}>
                {profile.resume.size ? `${Math.max(1, Math.round(profile.resume.size / 1024))} KB · ` : ''}uploaded {new Date(profile.resume.at).toLocaleDateString()}
              </T>
            </View>
            <Ionicons
              name="trash-outline"
              size={22}
              color={C.sub}
              onPress={() =>
                Alert.alert('Remove resume?', '', [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Remove', style: 'destructive', onPress: () => saveProfile({ resume: null }) },
                ])
              }
            />
          </Row>
        ) : (
          <>
            <T style={{ fontWeight: '800' }}>No resume uploaded yet</T>
            <T style={{ color: C.sub, marginTop: 4, fontSize: 13 }}>Upload a PDF or use the st. resume auto-built from your profile below.</T>
          </>
        )}
        <Btn label={profile.resume ? 'Replace file' : 'Upload resume (PDF/DOC)'} icon="cloud-upload" loading={busy} style={{ marginTop: 14, height: 48 }} onPress={upload} />
      </Card>

      <Row style={{ marginTop: 22, marginBottom: 10 }}>
        <T style={{ fontWeight: '800', fontSize: 17, flex: 1 }}>st. Resume · auto-built</T>
        <T style={{ color: C.orange, fontWeight: '800' }} onPress={() => shareText(text)}>
          Share
        </T>
      </Row>
      <View style={{ backgroundColor: '#FAFAFA', borderRadius: R.md, padding: 18 }}>
        <T style={{ color: '#111', fontSize: 20, fontWeight: '900' }}>{profile.name}</T>
        <T style={{ color: '#555', marginTop: 2, fontSize: 13 }}>
          {profile.title} · @{profile.handle} · Hyderabad
        </T>
        <T style={{ color: '#333', marginTop: 8, fontSize: 13, lineHeight: 19 }}>{profile.bio}</T>
        <Block title="Education" lines={profile.education.map((e) => `${e.school}\n${e.degree} · ${e.branch} · ${e.start} – ${e.end}`)} />
        <Block title="Experience" lines={profile.experience.map((x) => `${x.role} — ${x.company} (${x.type})\n${x.start} – ${x.end} · ${x.location}`)} />
        <Block title="Skills" lines={[profile.skills.join('  ·  ')]} />
        <Block title="Community" lines={[`${interests.join(' · ')}`, `${ME.hackathons}+ hackathons · ${attended} events attended via Student Tribe`]} />
      </View>
      <Btn kind="secondary" label="Share resume" icon="share-social" style={{ marginTop: 14 }} onPress={() => shareText(text)} />
    </Screen>
  );
}

function Block({ title, lines }: { title: string; lines: string[] }) {
  return (
    <View style={{ marginTop: 14 }}>
      <T style={{ color: C.red, fontWeight: '900', fontSize: 12, letterSpacing: 1 }}>{title.toUpperCase()}</T>
      <View style={{ height: 1, backgroundColor: '#ddd', marginVertical: 6 }} />
      {lines.length ? (
        lines.map((l, i) => (
          <T key={i} style={{ color: '#222', fontSize: 13, lineHeight: 19, marginBottom: 6 }}>
            {l}
          </T>
        ))
      ) : (
        <T style={{ color: '#999', fontSize: 13 }}>Nothing added yet</T>
      )}
    </View>
  );
}
