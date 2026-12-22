import { useSystemReducedMotion } from '@huddle/ui/game-kit';
import { createContext, memo, useContext, useEffect, useState, type ReactNode } from 'react';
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

export function Entrance({ children = null, delay = 0, lift, style }: {
  children?: ReactNode;
  delay?: number;
  lift?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const value = useEntrance(lift === undefined ? 280 : 275, delay);
  const transform = lift === undefined
    ? [{ scale: value.interpolate({ inputRange: [0, 0.86, 1], outputRange: [0.93, 1.05, 1] }) }]
    : [{ translateY: value.interpolate({ inputRange: [0, 1], outputRange: [lift, 0] }) }];
  return <Animated.View style={[style, { opacity: value, transform }]}>{children}</Animated.View>;
}

export function useLoop(duration: number) {
  const enabled = useContext(MotionEnabled);
  const [value] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!enabled) {
      value.setValue(0);
      return;
    }
    const animation = Animated.loop(Animated.timing(value, {
      toValue: 1, duration, easing: Easing.linear, useNativeDriver: true, isInteraction: false,
    }));
    animation.start();
    return () => animation.stop();
  }, [enabled, duration, value]);
  return value;
}

const HeldScene = memo(function PhaseScene({ children }: { children: ReactNode; hold: boolean }) { return children; },
  (_, next) => next.hold);

export function SceneChange({ scene, children }: { scene: string; children: ReactNode }) {
  const enabled = useContext(MotionEnabled);
  const [current, setCurrent] = useState(scene);
  const [fade] = useState(() => new Animated.Value(1));
  const leaving = enabled && current !== scene;
  useEffect(() => {
    if (!enabled) {
      fade.setValue(1);
      return;
    }
    const change = Animated.timing(fade, {
      toValue: leaving ? 0 : 1, duration: leaving ? 150 : 170, easing: easeOut, useNativeDriver: true,
    });
    change.start(({ finished }) => { if (finished && leaving) setCurrent(scene); });
    return () => change.stop();
  }, [enabled, fade, leaving, scene]);
  return (
    <Animated.View pointerEvents={leaving ? 'none' : 'auto'} style={{ flexGrow: 1, opacity: fade }}>
      <HeldScene hold={leaving}>{children}</HeldScene>
    </Animated.View>
  );
}
