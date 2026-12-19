import { playroomEasing, playroomMotion, playroomTv } from '@huddle/design-tokens';
import {
  PLAYROOM_AVATARS,
  PlayroomText,
  PlayroomTvStage,
  PlayroomWordmark,
} from '@huddle/ui/native';
import { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, { Easing, Keyframe, ReduceMotion } from 'react-native-reanimated';

import type { TvAnimatedBootPhase } from './boot-state';
import { tvBootAnimationCopy } from './boot-state';
import { TvRestoreIndicator } from './tv-restore-indicator';
import { useTvReducedMotion } from '../../ui';

type TvCreatingRoomScreenProps = {
  readonly phase: TvAnimatedBootPhase;
};

// tvOS can paint a late image from an unmounted view into a reused one, so a fast boot loads no art.
const ART_DELAY_MS = 500;
const WORDMARK_HEIGHT = 132;

const SPLASH_ENTER = new Keyframe({
  0: { opacity: 0, transform: [{ translateY: playroomMotion.entranceTravel }, { scale: 0.98 }] },
  100: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }], easing: Easing.bezier(...playroomEasing.out) },
})
  .duration(playroomMotion.entrance)
  .reduceMotion(ReduceMotion.System);

const COPY_ENTER = new Keyframe({
  0: { opacity: 0, transform: [{ translateY: playroomMotion.entranceTravel }] },
  100: { opacity: 1, transform: [{ translateY: 0 }], easing: Easing.bezier(...playroomEasing.out) },
})
  .duration(playroomMotion.entrance)
  .delay(playroomMotion.entrance)
  .reduceMotion(ReduceMotion.System);

export function TvCreatingRoomScreen({
  phase,
}: TvCreatingRoomScreenProps) {
  const reduceMotion = useTvReducedMotion();
  const copy = tvBootAnimationCopy(phase);
  const [showArt, setShowArt] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setShowArt(true), ART_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <View
      style={styles.viewport}
      pointerEvents="none"
      focusable={false}
      accessible
      accessibilityRole="text"
      accessibilityLabel={`${copy.title}. ${copy.subtitle}`}
      testID="tv-boot-animated"
    >
      <PlayroomTvStage wordmark={false} testID="tv-boot-stage">
        <View style={styles.content} pointerEvents="none" focusable={false}>
          {showArt ? (
            <>
              <Animated.View entering={reduceMotion ? undefined : SPLASH_ENTER}>
                <Image source={PLAYROOM_AVATARS.fox} style={styles.splash} resizeMode="contain" accessible={false} />
              </Animated.View>
              <PlayroomWordmark height={WORDMARK_HEIGHT} style={styles.wordmark} />
            </>
          ) : (
            <>
              <View style={styles.splash} />
              <View style={[styles.wordmark, { height: WORDMARK_HEIGHT }]} />
            </>
          )}
          <Animated.View entering={reduceMotion ? undefined : COPY_ENTER} style={styles.copy}>
            <PlayroomText color="ink" style={playroomTv.type.heading}>{copy.title}</PlayroomText>
            <PlayroomText color="muted" style={playroomTv.type.body}>{copy.subtitle}</PlayroomText>
            <TvRestoreIndicator stage="restoring" size={72} reduceMotion={reduceMotion} />
          </Animated.View>
        </View>
      </PlayroomTvStage>
    </View>
  );
}

const styles = StyleSheet.create({
  viewport: {
    flex: 1,
  },
  content: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: playroomTv.safeY,
  },
  splash: {
    width: 500,
    height: 500,
  },
  wordmark: {
    marginTop: 6,
  },
  copy: {
    alignItems: 'center',
    gap: 10,
    marginTop: 18,
  },
});
