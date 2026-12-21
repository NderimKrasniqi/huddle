import { playroomColors, playroomEasing, playroomMotion, playroomPhone, playroomTv } from '@huddle/design-tokens';
import { useEffect, useState, type ReactNode } from 'react';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { cubicBezier, Easing, FadeIn, Keyframe, ReduceMotion, useReducedMotion } from 'react-native-reanimated';

import { useSystemReducedMotion } from './motion-preference';
import { PLAYROOM_ARTWORK } from './playroom-artwork';
import { PlayroomAvatar } from './playroom-avatar';
import { PlayroomBurst, PlayroomText } from './playroom-text';

const friends = [
  { id: 'green-alien', x: -0.29, lift: 0.10, tilt: '-18deg', size: 0.32 },
  { id: 'pink-bunny', x: 0.29, lift: 0.13, tilt: '15deg', size: 0.32 },
  { id: 'fox', x: 0, lift: 0.18, tilt: '-4deg', size: 0.4 },
] as const;
const stagger = 55;
const tvIntroMs = 2000;
const out = Easing.bezier(...playroomEasing.out);
const pop = friends.map((_, i) => new Keyframe({
  0: { opacity: 0, transform: [{ translateY: '68%' }, { scale: 0.9 }] },
  100: { opacity: 1, transform: [{ translateY: '0%' }, { scale: 1 }], easing: out },
}).duration(playroomMotion.entrance).delay(stagger * i).reduceMotion(ReduceMotion.System));
const reveal = new Keyframe({
  0: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
  100: { opacity: 0, transform: [{ translateY: -32 }, { scale: 1.08 }], easing: out },
}).duration(playroomMotion.entrance).reduceMotion(ReduceMotion.System);
const wave = {
  '0%': { transform: [{ translateY: '0%' }] },
  '12%': { transform: [{ translateY: '-10%' }] },
  '25%': { transform: [{ translateY: '0%' }] },
  '100%': { transform: [{ translateY: '0%' }] },
} as const;

type LaunchProps = {
  readonly tv?: boolean;
  readonly ready: boolean;
  readonly restored?: boolean;
  readonly status: string;
  readonly onPresent?: () => void;
  readonly children?: ReactNode;
};

export function PlayroomLaunch({ tv = false, ready, restored = false, status, onPresent, children }: LaunchProps) {
  const { width, height } = useWindowDimensions();
  const initialReduce = useReducedMotion();
  const reduce = useSystemReducedMotion() ?? initialReduce;
  const [presented, setPresented] = useState(false);
  const [arrived, setArrived] = useState(false);
  const [showStatus, setShowStatus] = useState(false);
  const intro = !arrived && !reduce && !restored;
  const waiting = !ready || (tv && intro);
  const size = tv ? Math.min(width * 0.45, height * 0.86) : Math.min(width * 0.71, height * 0.73, 380);

  useEffect(() => {
    if (!presented) return;
    onPresent?.();
  }, [onPresent, presented]);

  useEffect(() => {
    if (!presented || arrived) return;
    const duration = tv ? tvIntroMs : playroomMotion.entrance + stagger * (friends.length - 1);
    const finish = setTimeout(() => setArrived(true), reduce || restored ? 0 : duration);
    return () => clearTimeout(finish);
  }, [arrived, presented, reduce, restored, tv]);

  useEffect(() => {
    if (!presented || !waiting) return;
    const timer = setTimeout(() => setShowStatus(true), playroomMotion.highlight);
    return () => clearTimeout(timer);
  }, [presented, waiting]);

  const moving = presented && !reduce;
  return (
    <View style={styles.root}>
      {children}
      {(!ready || !presented || intro) && (
        <Animated.View
          pointerEvents="none"
          accessible={waiting}
          accessibilityLabel={status}
          accessibilityLiveRegion="polite"
          testID="huddle-launch"
          exiting={reduce || restored ? undefined : reveal}
          style={styles.screen}
        >
          {presented && (
            <Animated.Image
              source={tv ? PLAYROOM_ARTWORK.brand.poster : PLAYROOM_ARTWORK.brand.phone}
              entering={moving ? FadeIn.duration(playroomMotion.entrance) : undefined}
              style={styles.print}
              accessible={false}
            />
          )}
          <View style={[styles.group, { width: size, height: size * 0.26 }]}>
            {presented && friends.map((friend, i) => (
              <View key={friend.id} style={[styles.friend, {
                transform: [{ translateX: friend.x * size }, { translateY: -friend.lift * size }, { rotate: friend.tilt }],
              }]}>
                <Animated.View entering={moving ? pop[i] : undefined}>
                  <Animated.View style={moving && waiting ? {
                    animationName: wave,
                    animationDuration: 1500,
                    animationDelay: 500 + i * 120,
                    animationIterationCount: 'infinite',
                    animationTimingFunction: 'ease-in-out',
                  } : undefined}>
                    <PlayroomAvatar avatarId={friend.id} size={size * friend.size} />
                  </Animated.View>
                </Animated.View>
              </View>
            ))}
            <Animated.View style={{
              transform: [{ translateY: presented ? size * 0.1 : 0 }, { scale: presented ? 1 : 148 / size }, { rotate: '-3deg' }],
              transitionProperty: 'transform',
              transitionDuration: moving ? playroomMotion.entrance : 0,
              transitionTimingFunction: cubicBezier(...playroomEasing.out),
            }}>
              <Image
                onLoadEnd={() => setPresented(true)}
                source={PLAYROOM_ARTWORK.brand.wordmark}
                resizeMode="contain"
                style={{ width: size, height: size * 0.27 }}
                accessible={false}
              />
            </Animated.View>
            {presented && (
              <Animated.View entering={moving ? FadeIn.delay(160).duration(140) : undefined} style={[styles.bursts, { width: size * 1.23, top: size * 0.15 }]}>
                <PlayroomBurst side="left" size={size * 0.13} />
                <PlayroomBurst side="right" size={size * 0.13} />
              </Animated.View>
            )}
          </View>
          {waiting && showStatus && (
            <Animated.View entering={moving ? FadeIn.duration(150) : undefined} style={[styles.caption, { top: height / 2 + size * 0.36 }]}>
              <PlayroomText style={[tv ? playroomTv.type.label : playroomPhone.type.label, styles.center]}>{status}</PlayroomText>
            </Animated.View>
          )}
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: playroomColors.blue },
  screen: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', backgroundColor: playroomColors.blue, overflow: 'hidden' },
  print: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  group: { alignItems: 'center', justifyContent: 'center' },
  friend: { position: 'absolute' },
  bursts: { position: 'absolute', flexDirection: 'row', justifyContent: 'space-between' },
  caption: { position: 'absolute', paddingHorizontal: 24 },
  center: { textAlign: 'center' },
});
