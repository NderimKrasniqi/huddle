import { playroomPhone } from '@huddle/design-tokens';
import { PlayroomButton, PlayroomHeading, PlayroomStatusImage, PlayroomText } from '@huddle/ui/native';
import { Linking, Platform, StyleSheet, View } from 'react-native';

import type { ConnectionProblem } from '../platform/room-client';
import { PhoneFrame } from './seated/phone-frame';

const COPY: Readonly<Record<ConnectionProblem, { readonly title: string; readonly message: string }>> = {
  localNetworkDenied: {
    title: 'Huddle needs Local Network access',
    message: 'Huddle finds the TV on your Wi-Fi. Turn on Local Network for Huddle in Settings, then try again.',
  },
  unreachable: {
    title: 'Can’t reach the TV',
    message: Platform.OS === 'web'
      ? 'Keep Huddle open on the Mac and connect to the same Wi-Fi. Guest networks can block connections between devices.'
      : 'Make sure this phone is on the same Wi-Fi as the TV. Guest and hotel Wi-Fi often stop devices from reaching each other. If you turned off Local Network for Huddle, turn it back on in Settings.',
  },
  incompatible: {
    title: Platform.OS === 'web' ? 'Refresh Huddle' : 'Update Huddle',
    message: Platform.OS === 'web'
      ? 'Refresh the TV and this page, then scan the new code.'
      : 'This phone and the TV run different versions of Huddle. Update the app on both, then join again.',
  },
};

export function ConnectionProblemScreen({
  problem,
  onRetry,
}: {
  readonly problem: ConnectionProblem;
  readonly onRetry: () => void;
}) {
  const copy = COPY[problem];
  const canFixInSettings = Platform.OS !== 'web' && problem !== 'incompatible';
  return (
    <PhoneFrame
      testID={`phone-connection-${problem}`}
      contentStyle={styles.content}
      footer={
        <View style={styles.actions}>
          {canFixInSettings ? (
            <PlayroomButton
              label="Open Settings"
              variant="secondary"
              onPress={() => void Linking.openSettings()}
              testID="phone-connection-settings"
            />
          ) : null}
          <PlayroomButton
            label={problem === 'incompatible' ? 'OK' : 'Try again'}
            onPress={onRetry}
            testID="phone-connection-retry"
          />
        </View>
      }
    >
      <PlayroomHeading type={playroomPhone.type.heading}>{copy.title}</PlayroomHeading>
      <PlayroomStatusImage outlined art={problem === 'incompatible' ? 'waiting' : 'disconnected'} width={220} height={220} />
      <PlayroomText
        color="muted"
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={[playroomPhone.type.body, styles.center]}
        testID="phone-connection-message"
      >
        {copy.message}
      </PlayroomText>
    </PhoneFrame>
  );
}

const styles = StyleSheet.create({
  content: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    textAlign: 'center',
  },
  actions: {
    gap: 12,
  },
});
