import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
  ImageBackground,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EVENT_IMAGES, ME_PHOTO, PEOPLE_PHOTOS } from '@/data/images';
import { EventItem, Student, student as STUDENT_LOOKUP } from '@/data/mock';
import { API_BASE } from '@/lib/api';
import { useStore } from '@/lib/store';
import { C, F, MAXW, R } from '@/lib/theme';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

export function T({
  style,
  children,
  numberOfLines,
  onPress,
}: {
  style?: StyleProp<TextStyle>;
  children: React.ReactNode;
  numberOfLines?: number;
  onPress?: () => void;
}) {
  const flat = (StyleSheet.flatten(style) || {}) as TextStyle;
  const w = String(flat.fontWeight || '400');
  const fam = flat.fontFamily || (w === 'bold' || Number(w) >= 700 ? F.bold : Number(w) >= 500 || w === '600' ? F.medium : F.regular);
  return (
    <Text
      style={[{ color: C.text, fontSize: 15 }, style, { fontFamily: fam, fontWeight: 'normal', letterSpacing: flat.letterSpacing ?? (Number(w) >= 700 && (flat.fontSize || 15) >= 20 ? -0.4 : 0) }]}
      numberOfLines={numberOfLines}
      onPress={onPress}
      suppressHighlighting>
      {children}
    </Text>
  );
}

export function Screen({
  children,
  scroll = true,
  footer,
  header,
}: {
  children: React.ReactNode;
  scroll?: boolean;
  footer?: React.ReactNode;
  header?: React.ReactNode;
}) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top', 'bottom']}>
      <View style={{ flex: 1, width: '100%', maxWidth: MAXW, alignSelf: 'center' }}>
        {header}
        {scroll ? (
          <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: footer ? 30 : 110 }} showsVerticalScrollIndicator={false}>
            {children}
          </ScrollView>
        ) : (
          <View style={{ flex: 1 }}>{children}</View>
        )}
        {footer ? <View style={s.footer}>{footer}</View> : null}
      </View>
    </SafeAreaView>
  );
}

export function CoinPill() {
  const { coins } = useStore();
  return (
    <View style={s.coin}>
      <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: '#F5B700', borderWidth: 1.5, borderColor: '#C98A00', alignItems: 'center', justifyContent: 'center' }}>
        <T style={{ fontSize: 10, fontWeight: '700', color: '#5A3B00' }}>C</T>
      </View>
      <T style={{ fontWeight: '700', fontSize: 13, letterSpacing: 0.3 }}>{coins} coins</T>
    </View>
  );
}

export function TopBar({ title, right, back = true }: { title?: string; right?: React.ReactNode; back?: boolean }) {
  return (
    <View style={s.topbar}>
      {back ? (
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={s.iconBtn} hitSlop={10}>
          <Ionicons name="chevron-back" size={22} color={C.text} />
        </Pressable>
      ) : null}
      <T style={{ fontSize: 13, fontWeight: '700', letterSpacing: 1.6, flex: 1, marginLeft: back ? 12 : 0 }} numberOfLines={1}>
        {title?.toUpperCase()}
      </T>
      {right ?? <CoinPill />}
    </View>
  );
}

export function Avatar({ p, size = 40, ring }: { p: Student; size?: number; ring?: string }) {
  const { profile } = useStore();
  if (p.id === 'me') {
    return (
      <Image
        source={profile.photoUri ? { uri: profile.photoUri } : ME_PHOTO}
        style={{ width: size, height: size, borderRadius: size / 2, borderWidth: ring ? 2 : 0, borderColor: ring || 'transparent', backgroundColor: C.card2 }}
      />
    );
  }
  const photo = PEOPLE_PHOTOS[p.id];
  if (photo) {
    return <PersonPhoto p={p} size={size} ring={ring} photo={photo} />;
  }
  const initials = p.name
    .split(' ')
    .map((x) => x[0])
    .slice(0, 2)
    .join('');
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: p.color,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: ring ? 2 : 0,
        borderColor: ring || 'transparent',
      }}>
      <T style={{ fontWeight: '800', fontSize: size * 0.36 }}>{initials}</T>
    </View>
  );
}

function PersonPhoto({ p, size, ring, photo }: { p: Student; size: number; ring?: string; photo: number }) {
  const { connections } = useStore();
  const unlocked = connections.includes(p.id);
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', borderWidth: ring ? 2 : 0, borderColor: ring || 'transparent', backgroundColor: p.color }}>
      <Image source={photo} style={{ width: '100%', height: '100%' }} blurRadius={unlocked ? 0 : Math.max(6, size / 4)} />
      {!unlocked && size >= 36 ? (
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.18)' }}>
          <T style={{ fontWeight: '900', fontSize: size * 0.32, textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 4 }}>
            {p.name
              .split(' ')
              .map((x) => x[0])
              .slice(0, 2)
              .join('')}
          </T>
        </View>
      ) : null}
    </View>
  );
}

export function AvatarStack({ people, size = 30, max = 5 }: { people: Student[]; size?: number; max?: number }) {
  return (
    <View style={{ flexDirection: 'row' }}>
      {people.slice(0, max).map((p, i) => (
        <View key={p.id} style={{ marginLeft: i === 0 ? 0 : -size * 0.3 }}>
          <Avatar p={p} size={size} ring={C.bg} />
        </View>
      ))}
    </View>
  );
}

export function Chip({ label, active, onPress, icon }: { label: string; active?: boolean; onPress?: () => void; icon?: IconName }) {
  return (
    <Pressable onPress={onPress} style={[s.chip, active && { backgroundColor: '#fff', borderColor: '#fff' }]}>
      {icon ? <Ionicons name={icon} size={14} color={active ? '#000' : C.sub} style={{ marginRight: 5 }} /> : null}
      <T style={{ fontSize: 13, fontWeight: '500', color: active ? '#000' : C.text }}>{label}</T>
    </Pressable>
  );
}

export function Tag({ label, color = C.green, bg }: { label: string; color?: string; bg?: string }) {
  return (
    <View style={[s.tag, { borderColor: bg || color + '55' }]}>
      <T style={{ fontSize: 10.5, fontWeight: '700', color, letterSpacing: 0.8 }}>{label.toUpperCase()}</T>
    </View>
  );
}

export function Btn({
  label,
  onPress,
  kind = 'primary',
  icon,
  loading,
  disabled,
  style,
}: {
  label: string;
  onPress?: () => void;
  kind?: 'primary' | 'secondary' | 'ghost' | 'gold' | 'green';
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const bg =
    kind === 'primary' ? '#FFFFFF' : kind === 'gold' ? C.red : kind === 'green' ? C.green : kind === 'secondary' ? C.card2 : 'transparent';
  const fg = kind === 'primary' || kind === 'green' ? '#000' : '#fff';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        s.btn,
        { backgroundColor: bg, opacity: disabled ? 0.45 : pressed ? 0.85 : 1 },
        kind === 'ghost' && { borderWidth: 1, borderColor: C.border },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={18} color={fg} style={{ marginRight: 8 }} /> : null}
          <T style={{ fontWeight: '700', fontSize: 16, color: fg }}>{label}</T>
        </>
      )}
    </Pressable>
  );
}

export function Card({ children, style, onPress }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  if (onPress)
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [s.card, { opacity: pressed ? 0.9 : 1 }, style]}>
        {children}
      </Pressable>
    );
  return <View style={[s.card, style]}>{children}</View>;
}

export function Section({ title, sub, right }: { title: string; sub?: string; right?: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: 30, marginBottom: 12 }}>
      <View style={{ flex: 1 }}>
        <T style={{ fontSize: 11.5, fontWeight: '700', letterSpacing: 1.8, color: C.sub }}>{title.toUpperCase()}</T>
        {sub ? <T style={{ color: C.dim, fontSize: 12.5, marginTop: 4 }}>{sub}</T> : null}
      </View>
      {right}
    </View>
  );
}

export function Poster({ e, height = 150, big }: { e: EventItem; height?: number; big?: boolean }) {
  return (
    <ImageBackground source={EVENT_IMAGES[e.id]} resizeMode="cover" style={{ height, borderRadius: R.md, overflow: 'hidden', backgroundColor: C.card2 }} imageStyle={{ borderRadius: R.md }}>
      <LinearGradient colors={['rgba(0,0,0,0.6)', 'rgba(40,0,8,0.2)', 'rgba(0,0,0,0.96)']} locations={[0, 0.45, 1]} style={{ flex: 1, padding: 16, justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <T style={{ fontWeight: '700', fontSize: 11, letterSpacing: 1.6 }}>{e.date.toUpperCase()}</T>
          <T style={{ fontWeight: '700', fontSize: 11, letterSpacing: 1.6, color: C.red }}>{e.category.toUpperCase()}</T>
        </View>
        <View>
          <T style={{ fontWeight: '700', fontSize: big ? 32 : 24, lineHeight: big ? 34 : 26 }} numberOfLines={2}>
            {e.title}
          </T>
          <T style={{ fontSize: 12, color: '#C8C8CE', marginTop: 6, letterSpacing: 0.4 }}>
            {e.time} · {e.venue}, {e.area}
          </T>
        </View>
      </LinearGradient>
    </ImageBackground>
  );
}

export function LiveBadge() {
  const { online } = useStore();
  if (!API_BASE) return null;
  return (
    <View style={[s.live, { borderWidth: 1, borderColor: C.border }]}>
      <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: online ? C.red : C.dim }} />
      <T style={{ fontSize: 10.5, fontWeight: '700', letterSpacing: 1.2, color: online ? '#fff' : C.sub, marginLeft: 6 }}>{online ? 'LIVE' : 'OFFLINE'}</T>
    </View>
  );
}

export function Empty({ icon, title, sub, action }: { icon: IconName; title: string; sub: string; action?: React.ReactNode }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: 36, paddingHorizontal: 20 }}>
      <View style={s.emptyIcon}>
        <Ionicons name={icon} size={30} color={C.red} />
      </View>
      <T style={{ fontSize: 17, fontWeight: '800', marginTop: 14, textAlign: 'center' }}>{title}</T>
      <T style={{ color: C.sub, textAlign: 'center', marginTop: 6, lineHeight: 20 }}>{sub}</T>
      {action ? <View style={{ marginTop: 18, alignSelf: 'stretch' }}>{action}</View> : null}
    </View>
  );
}

export function Row({ children, style, onPress }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  if (onPress)
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', opacity: pressed ? 0.7 : 1 }, style]}>
        {children}
      </Pressable>
    );
  return <View style={[{ flexDirection: 'row', alignItems: 'center' }, style]}>{children}</View>;
}

export function IconText({ icon, text, color = C.sub }: { icon: IconName; text: string; color?: string }) {
  return (
    <Row style={{ marginTop: 6 }}>
      <Ionicons name={icon} size={15} color={color} />
      <T style={{ color, fontSize: 13, marginLeft: 6, flexShrink: 1 }}>{text}</T>
    </Row>
  );
}

export function BannerHost() {
  const { banner, dismissBanner } = useStore();
  const y = useRef(new Animated.Value(-160)).current;
  useEffect(() => {
    Animated.spring(y, { toValue: banner ? 0 : -160, useNativeDriver: true, friction: 8 }).start();
  }, [banner, y]);
  const pid = banner?.personId;
  return (
    <Animated.View style={[s.banner, { transform: [{ translateY: y }] }]} pointerEvents={banner ? 'auto' : 'none'}>
      <Pressable
        style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}
        onPress={() => {
          const r = banner?.route;
          dismissBanner();
          if (r) router.push(r as never);
        }}>
        {pid ? <Avatar p={STUDENT_LOOKUP(pid)} size={42} /> : <Ionicons name="notifications" size={24} color={C.red} />}
        <View style={{ marginLeft: 12, flex: 1 }}>
          <T style={{ fontWeight: '800' }} numberOfLines={1}>
            {banner?.title ?? ''}
          </T>
          <T style={{ color: C.sub, fontSize: 13, marginTop: 2 }} numberOfLines={2}>
            {banner?.body ?? ''}
          </T>
        </View>
      </Pressable>
      <Pressable onPress={dismissBanner} hitSlop={10}>
        <Ionicons name="close" size={18} color={C.sub} />
      </Pressable>
    </Animated.View>
  );
}

export function ToastHost() {
  const { toast } = useStore();
  const y = useRef(new Animated.Value(-120)).current;
  useEffect(() => {
    Animated.spring(y, { toValue: toast ? 0 : -120, useNativeDriver: true }).start();
  }, [toast, y]);
  const color = toast?.kind === 'error' ? C.red : toast?.kind === 'info' ? C.purple : C.green;
  return (
    <Animated.View pointerEvents="none" style={[s.toast, { transform: [{ translateY: y }], borderLeftColor: color }]}>
      <Ionicons name={toast?.kind === 'error' ? 'alert-circle' : toast?.kind === 'info' ? 'information-circle' : 'checkmark-circle'} size={20} color={color} />
      <T style={{ marginLeft: 10, flex: 1, fontWeight: '600' }}>{toast?.text ?? ''}</T>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  footer: { padding: 16, borderTopWidth: StyleSheet.hairlineWidth * 2, borderTopColor: C.border, backgroundColor: C.bg },
  coin: { flexDirection: 'row', alignItems: 'center', gap: 7, borderWidth: 1, borderColor: C.border, paddingHorizontal: 11, paddingVertical: 6, borderRadius: R.pill },
  topbar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 10 },
  iconBtn: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 8, borderRadius: R.pill, borderWidth: 1, borderColor: '#2E2E33', backgroundColor: 'transparent', marginRight: 8, marginBottom: 8 },
  tag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: R.pill, borderWidth: 1, marginRight: 6, marginTop: 6 },
  btn: { height: 52, borderRadius: R.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  card: { backgroundColor: C.card, borderRadius: R.lg, padding: 16, borderWidth: StyleSheet.hairlineWidth * 2, borderColor: C.border },
  dateBadge: { backgroundColor: '#fff', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  catBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  live: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 999 },
  emptyIcon: { width: 70, height: 70, borderRadius: 35, backgroundColor: C.redSoft, alignItems: 'center', justifyContent: 'center' },
  banner: {
    position: 'absolute',
    top: 38,
    left: 12,
    right: 12,
    maxWidth: MAXW - 24,
    alignSelf: 'center',
    backgroundColor: '#111113',
    borderRadius: 16,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#26262B',
    elevation: 20,
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 16,
    zIndex: 100,
  },
  toast: {
    position: 'absolute',
    top: 50,
    left: 16,
    right: 16,
    maxWidth: MAXW - 32,
    alignSelf: 'center',
    backgroundColor: C.card2,
    borderRadius: 14,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    borderLeftWidth: 4,
    elevation: 12,
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 12,
  },
});
