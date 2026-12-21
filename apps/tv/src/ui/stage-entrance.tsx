import { playroomEasing, playroomMotion } from '@huddle/design-tokens';
import type { PropsWithChildren } from 'react';
import { Platform, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { cubicBezier, Easing, Keyframe, ReduceMotion, useReducedMotion } from 'react-native-reanimated';

function entrance(duration: number, scale: number, x = 0, y = 0) {
  const from = { opacity: 0, transform: [{ translateX: x }, { translateY: y }, { scale }] };
  const to = { opacity: 1, transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }] };
  return {
    native: new Keyframe({ 0: from, 100: { ...to, easing: Easing.bezier(...playroomEasing.out) } })
      .duration(duration).reduceMotion(ReduceMotion.System),
    web: {
      animationName: { '0%': from, '100%': to },
      animationDuration: duration,
      animationTimingFunction: cubicBezier(...playroomEasing.out),
    },
  };
}

const motions = {
  unfold: entrance(playroomMotion.entrance, 0.96, 0, 28),
  tuck: entrance(playroomMotion.transition, 1.04, -36),
  join: entrance(playroomMotion.entrance, 0.94, 0, 22),
  tick: entrance(playroomMotion.transition, 0.9),
};

type Props = PropsWithChildren<{
  motion?: keyof typeof motions;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}>;

export function StageEntrance({ motion, style, testID, children }: Props) {
  const reduced = useReducedMotion();
  const effect = motion && motions[motion];
  // Web layout animations write scaled screen bounds back into the 1920×1080 stage.
  const web = Platform.OS === 'web';
  return (
    <Animated.View testID={testID} entering={web ? undefined : effect?.native}
      style={[style, web && !reduced ? effect?.web : undefined]}>
      {children}
    </Animated.View>
  );
}
