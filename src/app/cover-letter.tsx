import { useState } from 'react';
import { TextInput } from 'react-native';

import { shareText } from '@/lib/notify';
import { useStore } from '@/lib/store';
import { C, R } from '@/lib/theme';
import { Btn, Chip, Row, Screen, T, TopBar } from '@/ui/kit';

const ROLES = ['Software Intern', 'Video Editor', 'AI/ML Intern', 'Marketing Intern'];

export default function CoverLetter() {
  const { profile, saveProfile, showToast } = useStore();
  const [role, setRole] = useState(ROLES[0]);
  const [company, setCompany] = useState('');
  const [text, setText] = useState(profile.coverLetter || '');

  const generate = () => {
    const edu = profile.education[0];
    const exp = profile.experience[0];
    setText(
      `Dear Hiring Team${company ? ` at ${company}` : ''},\n\n` +
        `I'm ${profile.name}, a ${edu ? `${edu.branch} student at ${edu.school}` : 'student'}, and I'd love to apply for the ${role} role.\n\n` +
        `${exp ? `I've worked as a ${exp.role.toLowerCase()} (${exp.type}) with ${exp.company}, which taught me to deliver on deadlines and work with real clients. ` : ''}` +
        `My core skills include ${profile.skills.slice(0, 4).join(', ')}, and I keep sharpening them through hackathons and student communities like Student Tribe.\n\n` +
        `I'm curious, quick to learn and genuinely enjoy building things people use. I'd be glad to bring that energy to your team.\n\n` +
        `Thank you for your time.\n\nWarm regards,\n${profile.name}\n@${profile.handle} on st.`
    );
  };

  return (
    <Screen
      header={<TopBar title="Cover Letter" />}
      footer={
        <Row style={{ gap: 10 }}>
          <Btn kind="secondary" label="Share" icon="share-social" style={{ flex: 1 }} onPress={() => (text.trim() ? shareText(text) : showToast('Write or generate a letter first', 'error'))} />
          <Btn
            label="Save"
            icon="checkmark"
            style={{ flex: 1.3 }}
            onPress={() => {
              saveProfile({ coverLetter: text });
              showToast('Cover letter saved ✓');
            }}
          />
        </Row>
      }>
      <T style={{ fontWeight: '800', fontSize: 16 }}>Role you're applying for</T>
      <Row style={{ flexWrap: 'wrap', marginTop: 10 }}>
        {ROLES.map((r) => (
          <Chip key={r} label={r} active={role === r} onPress={() => setRole(r)} />
        ))}
      </Row>
      <TextInput
        value={company}
        onChangeText={setCompany}
        placeholder="Company name (optional)"
        placeholderTextColor={C.dim}
        style={{ backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: R.md, color: '#fff', paddingHorizontal: 14, height: 50, marginTop: 6 }}
      />
      <Btn kind="gold" label="✨ Generate from my profile" style={{ marginTop: 12, height: 48 }} onPress={generate} />
      <T style={{ fontWeight: '800', fontSize: 16, marginTop: 20, marginBottom: 8 }}>Your letter</T>
      <TextInput
        value={text}
        onChangeText={setText}
        multiline
        placeholder="Write your cover letter or tap Generate"
        placeholderTextColor={C.dim}
        style={{ backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: R.md, color: '#fff', padding: 14, minHeight: 320, textAlignVertical: 'top', fontSize: 15, lineHeight: 22 }}
      />
    </Screen>
  );
}
