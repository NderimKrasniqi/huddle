import { useSystemReducedMotion } from '@huddle/ui/game-kit';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, type StyleProp, type ViewStyle } from 'react-native';

export const easeOut = Easing.bezier(0.23, 1, 0.32, 1);
export const MotionEnabled = createContext(false);

export function Motion({ children }: { children: ReactNode }) {
  const reduced = useSystemReducedMotion();
  return reduced === undefined ? null : (
    <MotionEnabled.Provider value={!reduced}>{children}</MotionEnabled.Provider>
  );
}

export function useEntrance(duration: number, delay = 0, easing = easeOut) {
  const enabled = useContext(MotionEnabled);
  const [value] = useState(() => new Animated.Value(enabled ? 0 : 1));
  useEffect(() => {
    if (!enabled) {
      value.setValue(1);
      return;
    }
    const animation = Animated.timing(value, {
      toValue: 1, duration, easing, delay, useNativeDriver: true, isInteraction: false,
    });
    animation.start();
    return () => animation.stop();
  }, [enabled, duration, delay, easing, value]);
  return value;
}

export function Entrance({ children, delay = 0, lift, style }: {
  children: ReactNode;
  delay?: number;
  lift?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const value = useEntrance(lift === undefined ? 280 : 240, delay);
  const transform = lift === undefined
    ? [{ scale: value.interpolate({ inputRange: [0, 1], outputRange: [0.91, 1] }) }]
    : [{ translateY: value.interpolate({ inputRange: [0, 1], outputRange: [lift, 0] }) }];
  return <Animated.View style={[style, { opacity: value, transform }]}>{children}</Animated.View>;
}
