import { DMSans_500Medium } from '@expo-google-fonts/dm-sans/500Medium';
import { DMSans_700Bold } from '@expo-google-fonts/dm-sans/700Bold';
import { DMSans_800ExtraBold } from '@expo-google-fonts/dm-sans/800ExtraBold';
import { DMSans_900Black } from '@expo-google-fonts/dm-sans/900Black';
import { useFonts } from '@expo-google-fonts/dm-sans/useFonts';
import { LibreBaskerville_400Regular } from '@expo-google-fonts/libre-baskerville/400Regular';
import { LibreBaskerville_700Bold_Italic } from '@expo-google-fonts/libre-baskerville/700Bold_Italic';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';

import { StatusSurface } from '@huddle/ui/native';
import { RoomClientProvider } from '../src/platform/room-client/native';

void SplashScreen.preventAutoHideAsync();

export default function TvLayout() {
  const [fontsLoaded, fontError] = useFonts({
    DMSans_500Medium,
    DMSans_700Bold,
    DMSans_800ExtraBold,
    DMSans_900Black,
    LibreBaskerville_400Regular,
    LibreBaskerville_700Bold_Italic,
  });
  const [frameReady, setFrameReady] = useState(false);

  const ready = (fontsLoaded || fontError !== null) && frameReady;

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
        platform="tv"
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
        platform="tv"
        variant="error"
        systemFont
        title="Huddle couldn't start"
        message="Huddle could not load its typeface. Restart the app to try again."
      />
    );
  }

  const app = <Stack screenOptions={{ headerShown: false }} />;
  return <RoomClientProvider>{app}</RoomClientProvider>;
}
