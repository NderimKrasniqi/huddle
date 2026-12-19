import { COUNTDOWN_MS } from '@huddle/domain';
import { playroomColors, playroomEasing, playroomMotion, playroomTv } from '@huddle/design-tokens';
import { PlayroomAvatar, PlayroomHeading, PlayroomText, PlayroomTvStage } from '@huddle/ui/native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, Keyframe, ReduceMotion } from 'react-native-reanimated';
import type { TvGamePlayer } from './game-flow-model';

const TICK = new Keyframe({
  0: { opacity: 0, transform: [{ scale: 0.9 }] },
  100: { opacity: 1, transform: [{ scale: 1 }], easing: Easing.bezier(...playroomEasing.out) },
})
  .duration(playroomMotion.transition)
  .reduceMotion(ReduceMotion.System);

const RING = 600;

export function TvCountdownScreen({
  gameTitle,
  players = [],
  countdownEndsAt,
  reduceMotion = false,
}: {
  readonly gameTitle: string;
  readonly players?: readonly TvGamePlayer[];
  readonly countdownEndsAt: number;
  readonly reduceMotion?: boolean;
}) {
  const title = gameTitle;
  const seconds = useSecondsLeft(countdownEndsAt);

  return (
    <View
      style={styles.viewport}
      pointerEvents="none"
      focusable={false}
      accessible
      accessibilityLabel={seconds > 0 ? `${title} starts in ${seconds}` : `${title} is starting`}
      testID="tv-game-countdown"
    >
      <PlayroomTvStage>
        <View style={styles.column} pointerEvents="none" focusable={false}>
          <PlayroomHeading type={playroomTv.type.heading}>{`${title} starts in`}</PlayroomHeading>
          <View style={styles.ring}>
            <Animated.View key={seconds} entering={reduceMotion ? undefined : TICK}>
              <PlayroomText color="accent" style={seconds > 0 ? playroomTv.type.countdown : styles.go} accessibilityElementsHidden>
                {seconds > 0 ? String(seconds) : 'Go!'}
              </PlayroomText>
            </Animated.View>
          </View>
          <View style={styles.roster}>
            {players.map((player) =>
              player.avatarId ? (
                <PlayroomAvatar key={player.id} avatarId={player.avatarId} size={playroomTv.avatar.mini} away={player.away} />
              ) : null,
            )}
          </View>
          <PlayroomText style={playroomTv.type.body}>
            Anyone can stop the countdown from their phone.
          </PlayroomText>
        </View>
      </PlayroomTvStage>
    </View>
  );
}

function useSecondsLeft(endsAt: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(timer);
  }, [endsAt]);
  const left = Math.ceil((endsAt - now) / playroomMotion.tick);
  return Math.min(Math.max(left, 0), Math.ceil(COUNTDOWN_MS / playroomMotion.tick));
}

const styles = StyleSheet.create({
  viewport: {
    flex: 1,
    backgroundColor: playroomColors.canvas,
  },
  column: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    paddingTop: playroomTv.safeY - 10,
    gap: 22,
  },
  ring: {
    width: RING,
    height: RING,
    alignItems: 'center',
    justifyContent: 'center',
  },
  go: {
    ...playroomTv.type.go,
    color: playroomColors.accent,
  },
  roster: {
    flexDirection: 'row',
    gap: 22,
    marginTop: 18,
  },
});
