import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, StyleSheet, Text, View } from 'react-native';

import { C } from '@/lib/theme';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const LOGO = require('../../assets/images/st-circle.png');

export function OpeningSplash() {
  const [done, setDone] = useState(false);
  const scale = useRef(new Animated.Value(0.6)).current;
  const fade = useRef(new Animated.Value(0)).current;
  const out = useRef(new Animated.Value(1)).current;
  const ring = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.spring(scale, { toValue: 1, friction: 6, tension: 60, useNativeDriver: true }),
        Animated.timing(fade, { toValue: 1, duration: 450, useNativeDriver: true }),
        Animated.timing(ring, { toValue: 1, duration: 1100, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      ]),
      Animated.delay(1100),
      Animated.timing(out, { toValue: 0, duration: 380, useNativeDriver: true }),
    ]).start(() => setDone(true));
  }, [scale, fade, out, ring]);

  if (done) return null;
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', opacity: out, zIndex: 999 }]}>
      <View style={{ alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View
          style={{
            position: 'absolute',
            width: 200,
            height: 200,
            borderRadius: 100,
            borderWidth: 2,
            borderColor: '#D50014',
            opacity: ring.interpolate({ inputRange: [0, 1], outputRange: [0.8, 0] }),
            transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [1, 1.9] }) }],
          }}
        />
        <Animated.View style={{ opacity: fade, transform: [{ scale }] }}>
          {/* drawn logo (always renders) with the official image on top */}
          <View style={{ width: 200, height: 200, borderRadius: 100, backgroundColor: '#D50014', alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: '#fff', fontSize: 92, fontWeight: '900', letterSpacing: -4, marginTop: -14 }}>st.</Text>
            <Text style={{ color: '#fff', fontSize: 20, fontWeight: '500', marginTop: -10 }}>Student Tribe</Text>
          </View>
          <Image source={LOGO} style={{ width: 200, height: 200, position: 'absolute' }} fadeDuration={0} />
        </Animated.View>
      </View>
    </Animated.View>
  );
}
