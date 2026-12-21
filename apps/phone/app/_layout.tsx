import { Baloo2_800ExtraBold } from '@expo-google-fonts/baloo-2/800ExtraBold';
import { DMSans_500Medium } from '@expo-google-fonts/dm-sans/500Medium';
import { DMSans_700Bold } from '@expo-google-fonts/dm-sans/700Bold';
import { DMSans_800ExtraBold } from '@expo-google-fonts/dm-sans/800ExtraBold';
import { DMSans_900Black } from '@expo-google-fonts/dm-sans/900Black';
import { useFonts } from '@expo-google-fonts/dm-sans/useFonts';
import { BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque/800ExtraBold';
import { Shrikhand_400Regular } from '@expo-google-fonts/shrikhand/400Regular';
import { StatusBar } from 'react-native';
import { playroomColors } from '@huddle/design-tokens';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { StatusSurface, useSystemReducedMotion } from '@huddle/ui/native';
import { RoomClientProvider } from '../src/platform/room-client/native';
import { PhoneSessionProvider, usePhoneSession } from '../src/platform/session';
import { phoneNavigationAnimations } from '../src/ui';
import { PhoneLaunch } from '../src/ui/native';

void SplashScreen.preventAutoHideAsync();

export default function PhoneLayout() {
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
          <PhoneStack fontsLoaded={fontsLoaded} />
        </PhoneSessionProvider>
      </SafeAreaProvider>
    </RoomClientProvider>
  );
}

function PhoneStack({ fontsLoaded }: { fontsLoaded: boolean }) {
  const { session, restoringToken } = usePhoneSession();
  const navigation = phoneNavigationAnimations(useSystemReducedMotion());
  return (
    <PhoneLaunch
      fontsLoaded={fontsLoaded}
      ready={session !== undefined}
      status={restoringToken ? 'Restoring your room…' : 'Starting Huddle…'}
      onPresent={SplashScreen.hide}
    >
      {fontsLoaded && (
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: playroomColors.canvas }, animation: navigation.root }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="scan" options={{ presentation: 'modal', animation: navigation.scan }} />
        </Stack>
      )}
    </PhoneLaunch>
  );
}
