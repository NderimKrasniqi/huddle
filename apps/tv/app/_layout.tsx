import { Baloo2_800ExtraBold } from '@expo-google-fonts/baloo-2/800ExtraBold';
import { DMSans_500Medium } from '@expo-google-fonts/dm-sans/500Medium';
import { DMSans_700Bold } from '@expo-google-fonts/dm-sans/700Bold';
import { DMSans_800ExtraBold } from '@expo-google-fonts/dm-sans/800ExtraBold';
import { DMSans_900Black } from '@expo-google-fonts/dm-sans/900Black';
import { useFonts } from '@expo-google-fonts/dm-sans/useFonts';
import { BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque/800ExtraBold';
import { Shrikhand_400Regular } from '@expo-google-fonts/shrikhand/400Regular';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

import { StatusSurface } from '@huddle/ui/native';
import { RoomClientProvider } from '../src/platform/room-client/native';

void SplashScreen.preventAutoHideAsync();

export default function TvLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Baloo2_800ExtraBold,
    DMSans_500Medium,
    DMSans_700Bold,
    DMSans_800ExtraBold,
    DMSans_900Black,
    BricolageGrotesque_800ExtraBold,
    Shrikhand_400Regular,
  });
  useEffect(() => {
    if (fontError) SplashScreen.hide();
  }, [fontError]);

  if (!fontsLoaded && !fontError) return null;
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
