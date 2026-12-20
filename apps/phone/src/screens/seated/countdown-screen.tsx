import type { AvatarId } from '@huddle/domain';
import { playroomColors, playroomMotion, playroomPhone } from '@huddle/design-tokens';
import { PlayroomButton, PlayroomText, useCountdownUntil, useSystemReducedMotion } from '@huddle/ui/native';
import * as Haptics from 'expo-haptics';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import type { BusyAction } from '../use-room-action';
import { PhoneFrame, PhoneNotice, PhoneTopBar } from './phone-frame';
import { setupStyles as styles } from './setup-styles';

export function CountdownScreen({
  you,
  youAreHost,
  busy,
  failure,
  onStop,
  countdownEndsAt,
}: {
  readonly you: { readonly nickname: string; readonly avatarId: AvatarId };
  readonly youAreHost: boolean;
  readonly busy: BusyAction;
  readonly failure?: string;
  readonly onStop: () => void;
  readonly countdownEndsAt: number;
}) {
  const seconds = useCountdownUntil(countdownEndsAt);
  const flash = useSharedValue(0);
  const reduceMotion = useSystemReducedMotion();
  useEffect(() => {
    if (seconds <= 0) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      return;
    }
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }, [seconds]);
  useEffect(() => {
    if (reduceMotion !== false || seconds <= 0) return;
    flash.set(0.35);
    flash.set(withTiming(0, { duration: playroomMotion.highlight }));
  }, [flash, seconds, reduceMotion]);
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.get() }));

  return (
    <PhoneFrame
      avatarId={you.avatarId}
      testID="phone-game-countdown"
      footer={
        <PlayroomButton
          label={youAreHost ? 'Cancel start' : 'I need a minute'}
          variant="raised" prominent
          onPress={onStop}
          busy={busy === 'stop'}
          testID="stop-countdown"
        />
      }
      contentStyle={styles.countdown}
      backdrop={
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { backgroundColor: playroomColors.blue }, flashStyle]}
        />
      }
    >
      <PhoneTopBar you={you} />
      <View style={styles.flex} />
      <View style={styles.ring} accessible accessibilityLabel={seconds > 0 ? `${seconds}` : 'Go'} accessibilityLiveRegion="polite">
        <PlayroomText color="accent" style={seconds > 0 ? styles.number : styles.go}>{seconds > 0 ? String(seconds) : 'Go!'}</PlayroomText>
      </View>
      <PlayroomText style={[playroomPhone.type.hero, styles.center]}>Eyes on TV</PlayroomText>
      {failure ? <PhoneNotice testID="setup-error">{failure}</PhoneNotice> : null}
      <View style={styles.flex} />
    </PhoneFrame>
  );
}
