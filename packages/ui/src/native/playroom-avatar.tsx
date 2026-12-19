import type { AvatarId } from '@huddle/contracts';
import {
  playroomColors,
  playroomEasing,
  playroomMotion,
} from '@huddle/design-tokens';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, Keyframe, ReduceMotion } from 'react-native-reanimated';

import { PLAYROOM_ARTWORK, PLAYROOM_AVATARS } from './playroom-artwork';

const BADGE_POP = new Keyframe({
  0: { opacity: 0, transform: [{ scale: 0.9 }] },
  100: { opacity: 1, transform: [{ scale: 1 }], easing: Easing.bezier(...playroomEasing.out) },
})
  .duration(playroomMotion.transition)
  .reduceMotion(ReduceMotion.System);

export type PlayroomAvatarProps = {
  readonly avatarId: AvatarId;
  readonly size: number;
  readonly host?: boolean;
  readonly ready?: boolean;
  readonly away?: boolean;
  readonly accessibilityLabel?: string;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
};

export function PlayroomAvatar({
  avatarId,
  size,
  host = false,
  ready = false,
  away = false,
  accessibilityLabel,
  style,
  testID,
}: PlayroomAvatarProps) {
  const badge = size * 0.3;
  const border = Math.max(2, size * 0.035);
  const source = PLAYROOM_AVATARS[avatarId];
  return (
    <View
      style={[{ width: size, height: size }, style]}
      accessible={accessibilityLabel !== undefined}
      accessibilityLabel={accessibilityLabel}
      testID={testID}
    >
      <Image source={source} style={[{ width: size, height: size }, away && styles.away]} resizeMode="contain" accessible={false} />
      {host ? (
        <Animated.View entering={BADGE_POP} style={[styles.badge, badgeBox(badge, border), { backgroundColor: playroomColors.black }]}>
          <Image source={PLAYROOM_ARTWORK.props.crown} style={{ width: badge * 0.66, height: badge * 0.55 }} resizeMode="contain" accessible={false} />
        </Animated.View>
      ) : null}
      {ready ? (
        <Animated.View entering={BADGE_POP} style={[styles.badge, badgeBox(badge, border), { backgroundColor: playroomColors.accent }]}>
          <View
            style={{
              width: badge * 0.26,
              height: badge * 0.46,
              marginTop: -badge * 0.08,
              borderColor: playroomColors.black,
              borderRightWidth: badge * 0.11,
              borderBottomWidth: badge * 0.11,
              transform: [{ rotate: '45deg' }],
            }}
          />
        </Animated.View>
      ) : null}
    </View>
  );
}

function badgeBox(size: number, border: number): ViewStyle {
  return { width: size, height: size, borderRadius: size / 2, borderWidth: border, right: -size * 0.12, bottom: -size * 0.04 };
}

const styles = StyleSheet.create({
  away: {
    opacity: 0.42,
  },
  badge: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: playroomColors.black,
  },
});
