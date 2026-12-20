import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Image, KeyboardAvoidingView, Pressable, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ME_PHOTO } from '@/data/images';
import { useStore } from '@/lib/store';
import { C, MAXW, R } from '@/lib/theme';
import { Btn, Row, T } from '@/ui/kit';

export default function EditProfile() {
  const { profile, saveProfile, showToast } = useStore();
  const [name, setName] = useState(profile.name);
  const [title, setTitle] = useState(profile.title);
  const [bio, setBio] = useState(profile.bio);
  const [tags, setTags] = useState<string[]>([profile.tags[0] || '', profile.tags[1] || '', profile.tags[2] || '']);
  const [dob, setDob] = useState(profile.dob);
  const [photo, setPhoto] = useState<string | undefined>(profile.photoUri);
  const [saving, setSaving] = useState(false);

  const pick = async () => {
    try {
      const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
      if (!r.canceled && r.assets?.[0]?.uri) setPhoto(r.assets[0].uri);
    } catch {
      showToast('Could not open gallery', 'error');
    }
  };

  const save = () => {
    if (!name.trim()) return showToast('Name cannot be empty', 'error');
    setSaving(true);
    setTimeout(() => {
      saveProfile({ name: name.trim(), title: title.trim() || 'Student', bio, tags: tags.map((t) => t.trim()).filter(Boolean).slice(0, 3), dob, photoUri: photo });
      setSaving(false);
      showToast('Profile updated');
      router.back();
    }, 600);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#1A1A1C' }} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={{ flex: 1, width: '100%', maxWidth: MAXW, alignSelf: 'center' }}>
        <Row style={{ padding: 18, paddingBottom: 6 }}>
          <T style={{ fontSize: 20, fontWeight: '800', flex: 1 }}>Edit profile</T>
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Ionicons name="close" size={28} color="#fff" />
          </Pressable>
        </Row>
        <ScrollView contentContainerStyle={{ padding: 18, paddingTop: 6 }}>
          <Label text="Full name" />
          <Field value={name} onChange={setName} placeholder="Your name" />
          <Label text="Upload Profile" />
          <Pressable onPress={pick} style={{ alignSelf: 'center', marginVertical: 8 }}>
            <Image source={photo ? { uri: photo } : ME_PHOTO} style={{ width: 130, height: 130, borderRadius: 65, borderWidth: 3, borderColor: '#ddd' }} />
            <View style={{ position: 'absolute', right: 2, bottom: 4, width: 36, height: 36, borderRadius: 18, backgroundColor: C.red, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="camera" size={18} color="#fff" />
            </View>
          </Pressable>
          <Label text="Title" />
          <Field value={title} onChange={setTitle} placeholder="Student" />
          <Label text="Short bio" />
          <Field value={bio} onChange={setBio} placeholder="Tell people about you" />
          <Label text="Tags (max 3)" />
          {tags.map((t, i) => (
            <View key={i} style={{ marginBottom: 10 }}>
              <Field value={t} onChange={(v) => setTags((p) => p.map((x, j) => (j === i ? v : x)))} placeholder={`Tag ${i + 1}`} />
            </View>
          ))}
          <Label text="Date of birth" />
          <Field value={dob} onChange={setDob} placeholder="DD-MM-YYYY" outlined />
          <Btn label="Save changes" loading={saving} onPress={save} style={{ backgroundColor: C.red, marginTop: 26 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Label({ text }: { text: string }) {
  return <T style={{ fontWeight: '800', fontSize: 16, marginTop: 16, marginBottom: 8 }}>{text}</T>;
}

function Field({ value, onChange, placeholder, outlined }: { value: string; onChange: (v: string) => void; placeholder: string; outlined?: boolean }) {
  return (
    <TextInput
      value={value}
      onChangeText={onChange}
      placeholder={placeholder}
      placeholderTextColor="#777"
      style={{
        backgroundColor: '#3A3A36',
        borderRadius: R.lg,
        color: '#fff',
        paddingHorizontal: 16,
        height: 54,
        fontSize: 15,
        borderWidth: outlined ? 1.5 : 0,
        borderColor: '#999',
      }}
    />
  );
}
