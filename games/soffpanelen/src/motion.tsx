import { useSystemReducedMotion } from '@huddle/ui/game-kit';
import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';
import { Animated, Easing, type StyleProp, type ViewStyle } from 'react-native';

export const ease = Easing.bezier(0.23, 1, 0.32, 1);
const glide = Easing.bezier(0.77, 0, 0.175, 1);
const Reduced = createContext(true);

export function Motion({ children }: PropsWithChildren) {
  const reduced = useSystemReducedMotion();
  return <Reduced.Provider value={reduced !== false}>{children}</Reduced.Provider>;
}

export function usePressMotion() {
  const reduced = useContext(Reduced);
  const [value] = useState(() => new Animated.Value(0));
  const move = (pressed: boolean) => {
    Animated.timing(value, {
      toValue: pressed ? 1 : 0, duration: 130, easing: ease, useNativeDriver: true, isInteraction: false,
    }).start();
  };
  return {
    onPressIn: () => move(true), onPressOut: () => move(false),
    style: reduced ? { opacity: value.interpolate({ inputRange: [0, 1], outputRange: [1, 0.8] }) }
      : { transform: [
        { translateY: Animated.multiply(value, 3.5) },
        { scale: value.interpolate({ inputRange: [0, 1], outputRange: [1, 0.97] }) },
      ] },
  };
}

function useProgress(duration: number, delay: number, easing: (v: number) => number, active = true) {
  const [progress] = useState(() => new Animated.Value(active ? 0 : 1));
  useEffect(() => {
    if (!active) {
      progress.setValue(1);
      return;
    }
    progress.setValue(0);
    const animation = Animated.timing(progress, {
      toValue: 1, delay, duration, easing, useNativeDriver: true, isInteraction: false,
    });
    animation.start();
    return () => animation.stop();
  }, [active, duration, easing, delay, progress]);
  return progress;
}

export function Arrive({ children, style, delay = 0, pop, lift = 14 }: PropsWithChildren<{
  style?: StyleProp<ViewStyle>;
  delay?: number;
  pop?: boolean;
  lift?: number;
}>) {
  const reduced = useContext(Reduced);
  const value = useProgress(reduced ? 170 : pop ? 270 : 250, reduced ? 0 : delay, pop ? Easing.linear : ease);
  const transform = reduced ? [] : pop
    ? [{ scale: value.interpolate({ inputRange: [0, 0.32, 0.64, 1], outputRange: [0.91, 1.02, 1.055, 1] }) }]
    : [{ translateY: value.interpolate({ inputRange: [0, 1], outputRange: [lift, 0] }) }];
  return (
    <Animated.View style={[style, { transform, opacity: value.interpolate({
      inputRange: [0, 0.64, 1], outputRange: [reduced ? 0.33 : 0, 1, 1],
    }) }]}>{children}</Animated.View>
  );
}

export function useSeatMotion(distance: number, size: number, moving: boolean) {
  const reduce = useContext(Reduced);
  const active = moving && !reduce && distance !== 0;
  const slide = useProgress(490, 0, glide, active);
  const hop = useProgress(490, 0, Easing.linear, active);
  const arc = [0, 0.17, 0.43, 0.69, 1];
  return {
    move: { transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [-distance, 0] }) }] },
    label: { opacity: hop.interpolate({ inputRange: [0, 0.26, 0.72, 1], outputRange: [1, 0, 0, 1] }) },
    jump: { transform: [
      { translateY: hop.interpolate({ inputRange: arc, outputRange: [0, -size * 0.15, -size * 0.21, -size * 0.15, 0] }) },
      { rotate: hop.interpolate({ inputRange: arc, outputRange: ['0deg', '-4deg', '-5deg', '-2deg', '0deg'] }) },
    ] },
  };
}
