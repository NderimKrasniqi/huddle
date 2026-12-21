import { GameText, useSystemReducedMotion, type GameTextProps } from '@huddle/ui/game-kit';
import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';
import { Animated, Easing, Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';

export const ink = {
  pine: '#083B34', deep: '#042F27', felt: '#0B563E', rim: '#356962', cream: '#FFF6D8', mint: '#D9F9D5',
  gold: '#FFE040', honey: '#FFE59B', orange: '#FF7C42', clay: '#AB451F', rail: '#B4DBB3', foam: '#BFFFFF',
};
export const hues = ['#FFDE35', '#FF729D', '#5CCFFF', '#C695FF'];
export const balls = [
  require('../assets/ball-0.png'), require('../assets/ball-1.png'),
  require('../assets/ball-2.png'), require('../assets/ball-3.png'),
];
export const tips = [
  require('../assets/tip-0.png'), require('../assets/tip-1.png'),
  require('../assets/tip-2.png'), require('../assets/tip-3.png'),
];
export const flags = [require('../assets/flag-0.png'), require('../assets/flag-1.png'), require('../assets/flag-2.png')];
export const holes = [require('../assets/hole-0.jpg'), require('../assets/hole-1.jpg'), require('../assets/hole-2.jpg')];

export function Label({ size, color = ink.cream, script, style, ...rest }: GameTextProps & {
  size: number; color?: string; script?: boolean;
}) {
  return <GameText numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.53} align="center"
    maxFontSizeMultiplier={1.1} style={[{ color, fontSize: size, includeFontPadding: false,
      fontFamily: script ? 'Shrikhand_400Regular' : 'DMSans_900Black',
      letterSpacing: -size * 0.028, fontVariant: ['tabular-nums'] }, style]} {...rest} />;
}

export function Art({ source, x, y, w, h = w, angle = 0, opacity = 1 }: {
  source: ImageSourcePropType; x: number; y: number; w: number; h?: number; angle?: number; opacity?: number;
}) {
  return <Image source={source} resizeMode="stretch" fadeDuration={0} accessible={false}
    style={{ position: 'absolute', width: w, height: h, left: x - w / 2, top: y - h / 2,
      opacity, transform: [{ rotate: angle + 'rad' }] }} />;
}

export const Reduced = createContext(true);

export function Motion({ children }: PropsWithChildren) {
  const reduced = useSystemReducedMotion();
  return <Reduced.Provider value={reduced !== false}>{children}</Reduced.Provider>;
}

export function Enter({ children, delay = 0 }: PropsWithChildren<{ delay?: number }>) {
  const reduced = useContext(Reduced);
  const [v] = useState(() => new Animated.Value(reduced ? 1 : 0));
  useEffect(() => {
    if (reduced) { v.setValue(1); return; }
    const a = Animated.timing(v, { toValue: 1, duration: 280, delay, easing: Easing.out(Easing.cubic),
      useNativeDriver: true, isInteraction: false });
    a.start();
    return () => a.stop();
  }, [delay, reduced, v]);
  return <Animated.View style={{ alignItems: 'center', opacity: v, transform: [
    { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) },
    { scale: v.interpolate({ inputRange: [0, 0.72, 1], outputRange: [0.96, 1.008, 1] }) },
  ] }}>{children}</Animated.View>;
}

export function Wipe({ width, closing = false }: { width: number; closing?: boolean }) {
  const reduced = useContext(Reduced);
  const [v] = useState(() => new Animated.Value(closing ? -1.32 : 0));
  useEffect(() => {
    if (reduced) return;
    const a = Animated.timing(v, { toValue: closing ? 0 : 1.32, duration: 270,
      delay: closing ? 680 : 40, easing: Easing.inOut(Easing.cubic), useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [closing, reduced, v]);
  if (reduced) return null;
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, {
    left: -width * 0.11, right: -width * 0.11, backgroundColor: ink.orange, justifyContent: 'center',
    transform: [{ translateX: Animated.multiply(v, width) }, { skewX: '-5deg' }],
  }]}>
    <View style={{ flex: 1, marginHorizontal: width * 0.065, borderColor: ink.honey,
      borderLeftWidth: width * 0.04, borderRightWidth: width * 0.04, backgroundColor: ink.cream }} />
  </Animated.View>;
}
