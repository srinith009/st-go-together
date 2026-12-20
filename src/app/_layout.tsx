import { DarkTheme, Stack, ThemeProvider, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useFonts } from 'expo-font';
import { useEffect, useState } from 'react';
import { LogBox, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { initAnalytics, screen, screenNameFromPath, tap } from '@/lib/analytics';
import { setupNotifications } from '@/lib/notify';
import { StoreProvider, useStore } from '@/lib/store';
import { C } from '@/lib/theme';
import { BannerHost, ToastHost } from '@/ui/kit';
import { OpeningSplash } from '@/ui/splash';

LogBox.ignoreAllLogs(true);
// Stop Expo Go's "Refreshing..." banner from file changes during the demo (dev only; reload manually to update).
if (__DEV__) {
  setTimeout(() => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const m = require('react-native/Libraries/Utilities/HMRClient');
      (m.default || m).disable();
    } catch {}
  }, 2000);
}
SplashScreen.preventAutoHideAsync().catch(() => {});
SystemUI.setBackgroundColorAsync(C.bg).catch(() => {});

const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: C.bg, card: C.bg, border: C.border, primary: C.orange, text: '#fff' } };

function Gate() {
  const { ready, profile } = useStore();
  const path = usePathname();
  const [fontsOk, fontErr] = useFonts({
    'SG-Regular': require('../../assets/fonts/SG-Regular.ttf'),
    'SG-Medium': require('../../assets/fonts/SG-Medium.ttf'),
    'SG-Bold': require('../../assets/fonts/SG-Bold.ttf'),
  });
  const [fontWait, setFontWait] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setFontWait(false), 2500);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync().catch(() => {});
      initAnalytics(profile.handle || 'anoop');
      setTimeout(() => setupNotifications(), 1500);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);
  useEffect(() => {
    screen(screenNameFromPath(path));
  }, [path]);
  if (!ready || (!fontsOk && !fontErr && fontWait)) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }} onTouchStart={(e) => tap(e.nativeEvent.pageX, e.nativeEvent.pageY)}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: C.bg },
          animation: 'ios_from_right',
          animationDuration: 260,
          freezeOnBlur: true,
        }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="book/[id]" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="edit-profile" options={{ animation: 'slide_from_bottom' }} />
        <Stack.Screen name="edit-section" options={{ animation: 'slide_from_bottom' }} />
      </Stack>
      <ToastHost />
      <BannerHost />
      <OpeningSplash />
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider style={{ backgroundColor: C.bg }}>
      <ThemeProvider value={theme}>
        <StoreProvider>
          <StatusBar style="light" />
          <Gate />
        </StoreProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
