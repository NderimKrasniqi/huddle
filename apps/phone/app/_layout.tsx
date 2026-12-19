import { DMSans_500Medium } from '@expo-google-fonts/dm-sans/500Medium';
import { DMSans_700Bold } from '@expo-google-fonts/dm-sans/700Bold';
import { DMSans_800ExtraBold } from '@expo-google-fonts/dm-sans/800ExtraBold';
import { DMSans_900Black } from '@expo-google-fonts/dm-sans/900Black';
import { useFonts } from '@expo-google-fonts/dm-sans/useFonts';
import { LibreBaskerville_400Regular } from '@expo-google-fonts/libre-baskerville/400Regular';
import { LibreBaskerville_700Bold_Italic } from '@expo-google-fonts/libre-baskerville/700Bold_Italic';
import { StatusBar } from 'react-native';
import { playroomColors } from '@huddle/design-tokens';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { StatusSurface, useSystemReducedMotion } from '@huddle/ui/native';
import { RoomClientProvider } from '../src/platform/room-client/native';
import { PhoneSessionProvider } from '../src/platform/session';
import { phoneNavigationAnimations } from '../src/ui/navigation-motion';

void SplashScreen.preventAutoHideAsync();

export default function PhoneLayout() {
  const [fontsLoaded, fontError] = useFonts({
    DMSans_500Medium,
    DMSans_700Bold,
    DMSans_800ExtraBold,
    DMSans_900Black,
    LibreBaskerville_400Regular,
    LibreBaskerville_700Bold_Italic,
  });
  const [frameReady, setFrameReady] = useState(false);
  const reduceMotion = useSystemReducedMotion();

  const ready = (fontsLoaded || fontError !== null) && frameReady;
  const navigationAnimations = phoneNavigationAnimations(reduceMotion);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setFrameReady(true);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!ready) return;
    void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) {
    return (
      <StatusSurface
        variant={fontError ? 'error' : 'loading'}
        systemFont={fontError !== null}
        title={fontError ? "Huddle couldn't start" : 'Starting Huddle…'}
        message={fontError ? 'Huddle could not load its typeface. Restart the app to try again.' : 'Getting things ready'}
      />
    );
  }

  if (fontError) {
    return (
      <StatusSurface
        variant="error"
        systemFont
        title="Huddle couldn't start"
        message="Huddle could not load its typeface. Restart the app to try again."
      />
    );
  }

  return (
    <RoomClientProvider>
      <SafeAreaProvider>
        <PhoneSessionProvider>
          <StatusBar barStyle="light-content" />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: playroomColors.canvas }, animation: navigationAnimations.root }}>
            <Stack.Screen name="scan" options={{ presentation: 'modal', animation: navigationAnimations.scan }} />
          </Stack>
        </PhoneSessionProvider>
      </SafeAreaProvider>
    </RoomClientProvider>
  );
}
