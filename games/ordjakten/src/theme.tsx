import { GameText, useSystemReducedMotion, type GameTextProps } from '@huddle/ui/game-kit';
import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';
import { Animated, Easing, Image, StyleSheet, View, type ImageSourcePropType, type StyleProp, type ViewStyle } from 'react-native';

export const ink = {
  navy: '#071E42', hud: '#092657', dark: '#041733', blue: '#113B78', edge: '#21518A', pale: '#FFF9E4',
  sun: '#FFDA3E', lime: '#DFFF42', mint: '#77FBD1', muted: '#A6DFF8', red: '#FF967B',
  gold: '#FFBC23', bevel: '#B6BCAE', orange: '#DF801B', wave: '#88FFF1', sea: '#08C4DA', white: '#FFFFFF',
};

export function Label({ size, color = ink.white, style, ...props }: GameTextProps & { size: number; color?: string }) {
  return <GameText align="center" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.55}
    style={[{ color, fontSize: size, fontFamily: 'DMSans_900Black', includeFontPadding: false,
      letterSpacing: -size * 0.032, fontVariant: ['tabular-nums'] }, style]} {...props} />;
}

export function timeLabel(seconds: number) {
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}

export function Layer({ source }: { source: ImageSourcePropType }) {
  return <Image source={source} resizeMode="stretch" fadeDuration={0} accessible={false}
    style={[StyleSheet.absoluteFill, { width: '100%', height: '100%' }]} />;
}

const Reduced = createContext(true);
const ease = Easing.bezier(0.23, 1, 0.32, 1);
export function Motion({ children }: PropsWithChildren) {
  const reduced = useSystemReducedMotion();
  return <Reduced.Provider value={reduced !== false}>{children}</Reduced.Provider>;
}

export function useMove(target: number, duration: number, start = target, delay = 0) {
  const reduced = useContext(Reduced);
  const [v] = useState(() => new Animated.Value(reduced ? target : start));
  useEffect(() => {
    if (reduced) { v.setValue(target); return; }
    const a = Animated.timing(v, { toValue: target, duration, easing: ease, delay, isInteraction: false, useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [v, target, duration, reduced, delay]);
  return v;
}

export function useLoop(duration: number) {
  const reduced = useContext(Reduced);
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    v.setValue(0);
    if (reduced) return;
    const a = Animated.loop(Animated.timing(v, {
      toValue: 1, duration, easing: Easing.linear, isInteraction: false, useNativeDriver: true,
    }));
    a.start();
    return () => a.stop();
  }, [duration, v, reduced]);
  return v;
}

export function Enter({ children, style, delay = 0, distance = 14 }: PropsWithChildren<{
  style?: StyleProp<ViewStyle>; delay?: number; distance?: number;
}>) {
  const progress = useMove(1, distance > 100 ? 580 : 260, 0, delay);
  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] });
  return <Animated.View style={[style, { opacity: progress, transform: [{ translateY }] }]}>{children}</Animated.View>;
}

export function Wave({ height, closing }: { height: number; closing: boolean }) {
  const reduced = useContext(Reduced);
  const progress = useMove(closing ? 0 : -1.2, 270, closing ? 1.2 : 0, closing ? 1330 : 0);
  if (reduced) return null;
  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [0, height] });
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: ink.wave, transform: [{ translateY }] }]}>
      <View style={{ position: 'absolute', top: -height * 0.09, height: height * 0.1, width: '100%' }}>
        <Layer source={require('../assets/wave.png')} />
      </View>
    </Animated.View>
  );
}
