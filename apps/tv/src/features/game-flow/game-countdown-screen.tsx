import { playroomColors, playroomEasing, playroomMotion, playroomTv } from '@huddle/design-tokens';
import { PlayroomWordmark, PlayroomText, PlayroomTvStage, useCountdownUntil } from '@huddle/ui/native';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, Keyframe, ReduceMotion } from 'react-native-reanimated';

import { useTvReducedMotion } from '../../ui';

const TICK = new Keyframe({
  0: { opacity: 0, transform: [{ scale: 0.9 }] },
  100: { opacity: 1, transform: [{ scale: 1 }], easing: Easing.bezier(...playroomEasing.out) },
})
  .duration(playroomMotion.transition)
  .reduceMotion(ReduceMotion.System);

export function TvCountdownScreen({
  gameTitle,
  countdownEndsAt,
}: {
  readonly gameTitle: string;
  readonly countdownEndsAt: number;
}) {
  const reduceMotion = useTvReducedMotion();
  const seconds = useCountdownUntil(countdownEndsAt);

  return (
    <View
      style={styles.viewport}
      pointerEvents="none"
      focusable={false}
      accessible
      accessibilityLabel={seconds > 0 ? `${gameTitle} starts in ${seconds}` : `${gameTitle} is starting`}
      testID="tv-game-countdown"
    >
      <PlayroomTvStage wordmark={false}>
        <View style={styles.column}>
          <PlayroomWordmark height={105} />
          <Animated.View key={seconds} entering={reduceMotion ? undefined : TICK}>
            <PlayroomText maxFontSizeMultiplier={1} color="accent" style={styles.digits}>{seconds || 'Go!'}</PlayroomText>
          </Animated.View>
          <PlayroomText style={playroomTv.type.title}>{gameTitle}</PlayroomText>
        </View>
      </PlayroomTvStage>
    </View>
  );
}

const styles = StyleSheet.create({
  viewport: {
    flex: 1,
    backgroundColor: playroomColors.canvas,
  },
  column: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
  },
  digits: { ...playroomTv.type.countdown, fontSize: 480, lineHeight: 512 },
});
