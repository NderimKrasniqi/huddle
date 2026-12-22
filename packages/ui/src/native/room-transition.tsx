import { playroomColors } from '@huddle/design-tokens';
import { createContext, useContext, memo, useLayoutEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSystemReducedMotion } from './motion-preference';

const Leaving = createContext(false);
export function useReturningToRoom() {
  return useContext(Leaving);
}

const Scene = memo(function RoomScene({ children }: { children: ReactNode; frozen: boolean }) { return children; },
  (_, next) => next.frozen);

const sweep = Easing.bezier(0.77, 0, 0.175, 1);

export function RoomTransition({ children, playing, tv = false, effect }: {
  children: ReactNode;
  playing: boolean;
  tv?: boolean;
  effect?: 'iris' | { shutter: () => ReactNode; horizontal?: boolean; duration?: number };
}) {
  const { width, height } = useWindowDimensions();
  const reduced = useSystemReducedMotion();
  const [shown, setShown] = useState(playing);
  const Shutter = typeof effect === 'object' ? effect.shutter : undefined;
  const horizontal = typeof effect === 'object' && effect.horizontal;
  const duration = typeof effect === 'object' ? effect.duration : undefined;
  const outgoing = (reduced === false || !!Shutter) && shown !== playing;
  const [radius] = useState(() => new Animated.Value(playing ? 1 : 0));
  const [edge] = useState(() => new Animated.Value(playing ? 1 : 0));
  const [cover] = useState(() => new Animated.Value(playing ? 1 : 0));
  // Fabric needs the opacity attached until the native-driven view unmounts.
  const [visibility] = useState(() => cover.interpolate({
    inputRange: [0.49, 0.51], outputRange: [0, 1], extrapolate: 'clamp',
  }));

  useLayoutEffect(() => {
    const target = playing ? 1 : 0;
    if (!outgoing) {
      radius.setValue(target);
      edge.setValue(target);
      cover.setValue(target);
      if (shown !== playing) {
        const frame = requestAnimationFrame(() => setShown(playing));
        return () => cancelAnimationFrame(frame);
      }
      return;
    }
    const circle = (value: Animated.Value, delay: number) => Animated.timing(value, {
      toValue: target, duration: 580, easing: sweep, delay, useNativeDriver: false,
    });
    const slide = (toValue: number) => Animated.timing(cover, {
      toValue, duration: duration ? reduced ? 110 : duration : horizontal ? reduced ? 115 : 330 : reduced ? 135 : 350,
      easing: duration ? toValue === 0.5 ? Easing.bezier(0.65, 0, 0.32, 1) : Easing.bezier(0.23, 1, 0.32, 1)
        : horizontal ? Easing.bezier(0.69, 0, 0.2, 1) : sweep, useNativeDriver: true,
    });
    const transition = Shutter ? Animated.sequence([slide(0.5), slide(target)])
      : Animated.parallel([circle(radius, playing ? 85 : 0), circle(edge, playing ? 0 : 85)]);
    transition.start(({ finished }) => { if (finished) setShown(playing); });
    return () => transition.stop();
  }, [cover, duration, edge, horizontal, outgoing, playing, radius, reduced, shown, Shutter]);

  const x = width * (tv ? 0.07 : 0.5);
  const y = height * (tv ? 0.94 : 0.4);
  const extent = Math.ceil(Math.hypot(width - x, Math.max(height - y, y)));
  const at = (value: Animated.Value, start: number, end: number) =>
    value.interpolate({ inputRange: [0, 1], outputRange: [start, end] });
  const circle = (value: Animated.Value) => ({
    left: at(value, x, x - extent), top: at(value, y, y - extent),
    width: at(value, 0, extent * 2), height: at(value, 0, extent * 2), borderRadius: extent,
  });

  return (
    <View style={styles.viewport} pointerEvents={outgoing ? 'none' : 'auto'}>
      <View style={StyleSheet.absoluteFill} accessibilityElementsHidden={playing} importantForAccessibility={playing ? 'no-hide-descendants' : 'auto'}>
        {(!playing || outgoing) && <Scene frozen={playing}>{children}</Scene>}
      </View>
      {outgoing && !Shutter && <Animated.View style={[styles.edge, circle(edge)]} />}
      {(playing || outgoing) && (
        <Animated.View style={[styles.clip, outgoing && !Shutter ? circle(radius) : StyleSheet.absoluteFill,
          Shutter && { opacity: visibility }]}
          accessibilityElementsHidden={!playing} importantForAccessibility={playing ? 'auto' : 'no-hide-descendants'}>
          <Animated.View style={outgoing && !Shutter ? { position: 'absolute', width, height,
            left: at(radius, -x, extent - x), top: at(radius, -y, extent - y) } : styles.viewport}>
            <Leaving.Provider value={!playing}><Scene frozen={!playing}>{children}</Scene></Leaving.Provider>
          </Animated.View>
        </Animated.View>
      )}
      {outgoing && Shutter && <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill,
        reduced ? { opacity: cover.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 1, 0] }) }
          : { transform: [horizontal ? { translateX: at(cover, -width * 1.7, width * 1.7) }
            : { translateY: at(cover, -height, height) }] }]}>
        <Shutter />
      </Animated.View>}
    </View>
  );
}

const styles = StyleSheet.create({
  viewport: { flex: 1, overflow: 'hidden' },
  clip: { position: 'absolute', overflow: 'hidden' },
  edge: { position: 'absolute', backgroundColor: playroomColors.accent },
});
