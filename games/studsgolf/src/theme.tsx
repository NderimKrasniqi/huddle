import { GameText, useSystemReducedMotion, type GameTextProps } from '@huddle/ui/game-kit';
import { createContext, memo, useContext, useEffect, useState, type PropsWithChildren } from 'react';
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
export const flags = [
  require('../assets/flag-0.png'), require('../assets/flag-1.png'), require('../assets/flag-2.png'),
  require('../assets/flag-3.png'), require('../assets/flag-4.png'), require('../assets/flag-5.png'),
  require('../assets/flag-6.png'), require('../assets/flag-7.png'), require('../assets/flag-8.png'),
  require('../assets/flag-9.png'), require('../assets/flag-10.png'), require('../assets/flag-11.png'),
  require('../assets/flag-12.png'), require('../assets/flag-13.png'), require('../assets/flag-14.png'),
  require('../assets/flag-15.png'), require('../assets/flag-16.png'), require('../assets/flag-17.png'),
];
export const holes = [
  require('../assets/hole-0.jpg'), require('../assets/hole-1.jpg'), require('../assets/hole-2.jpg'),
  require('../assets/hole-3.jpg'), require('../assets/hole-4.jpg'), require('../assets/hole-5.jpg'),
  require('../assets/hole-6.jpg'), require('../assets/hole-7.jpg'), require('../assets/hole-8.jpg'),
  require('../assets/hole-9.jpg'), require('../assets/hole-10.jpg'), require('../assets/hole-11.jpg'),
  require('../assets/hole-12.jpg'), require('../assets/hole-13.jpg'), require('../assets/hole-14.jpg'),
  require('../assets/hole-15.jpg'), require('../assets/hole-16.jpg'), require('../assets/hole-17.jpg'),
];
export const teams: Record<number, ImageSourcePropType> = {
  3: require('../assets/tee-3.png'),
  5: require('../assets/tee-5.png'),
  6: require('../assets/tee-6.png'),
  7: require('../assets/tee-7.png'),
  9: require('../assets/tee-9.png'),
  10: require('../assets/tee-10.png'),
  11: require('../assets/tee-11.png'),
  12: require('../assets/tee-12.png'),
  13: require('../assets/tee-13.png'),
  14: require('../assets/tee-14.png'),
  15: require('../assets/tee-15.png'),
};
export const gates = [
  require('../assets/gate-0.png'), require('../assets/gate-1.png'), require('../assets/gate-2.png'),
];
export const regions = [
  { base: ink.pine, trim: ink.rim, light: ink.mint, title: require('../assets/world-0.jpg'),
    felt: require('../assets/felt.jpg'), dial: require('../assets/dial.png') },
  { base: '#492038', trim: '#843533', light: '#FFC58D', title: require('../assets/world-1.jpg'),
    felt: require('../assets/felt-1.jpg'), dial: require('../assets/dial-1.png') },
  { base: '#1D2353', trim: '#343D84', light: '#9BE6FA', title: require('../assets/world-2.jpg'),
    felt: require('../assets/felt-2.jpg'), dial: require('../assets/dial-2.png') },
] as const;

export function Label({ size, color = ink.cream, script, style, ...rest }: GameTextProps & {
  size: number; color?: string; script?: boolean;
}) {
  return <GameText numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.53} align="center"
    maxFontSizeMultiplier={1.1} style={[{ color, fontSize: size, includeFontPadding: false,
      fontFamily: script ? 'Shrikhand_400Regular' : 'DMSans_900Black',
      letterSpacing: -size * 0.028, fontVariant: ['tabular-nums'] }, style]} {...rest} />;
}

export const Art = memo(function Art({ source, x, y, w, h = w, angle = 0, opacity = 1, mirror = false }: {
  source: ImageSourcePropType; x: number; y: number; w: number; h?: number; angle?: number; opacity?: number; mirror?: boolean;
}) {
  return <Image source={source} resizeMode="stretch" fadeDuration={0} accessible={false}
    style={{ position: 'absolute', width: w, height: h, left: x - w / 2, top: y - h / 2,
      opacity, transform: [{ rotate: angle + 'rad' }, { scaleX: mirror ? -1 : 1 }] }} />;
});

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

export function Wipe({ width, closing = false, waiting }: { width: number; closing?: boolean; waiting?: string }) {
  const reduced = useContext(Reduced);
  const [v] = useState(() => new Animated.Value(closing ? -1.32 : 0));
  useEffect(() => {
    if (reduced || waiting) return;
    const a = Animated.timing(v, { toValue: closing ? 0 : 1.32, duration: 150,
      delay: closing ? 800 : 0, easing: Easing.bezier(0.77, 0, 0.175, 1), useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [closing, reduced, v, waiting]);
  if (reduced && !waiting) return null;
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, {
    left: -width * 0.11, right: -width * 0.11, backgroundColor: ink.orange, justifyContent: 'center',
    transform: [{ translateX: Animated.multiply(v, width) }, { skewX: '-5deg' }],
  }]}>
    <View style={{ flex: 1, marginHorizontal: width * 0.065, borderColor: ink.honey,
      borderLeftWidth: width * 0.04, borderRightWidth: width * 0.04, backgroundColor: ink.cream, justifyContent: 'center' }}>
      {waiting && <Label color={ink.pine} script size={width * 0.06}>{waiting}</Label>}
    </View>
  </Animated.View>;
}
