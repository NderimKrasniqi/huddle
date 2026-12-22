import { GameText, useSystemReducedMotion, type GameTextProps } from '@huddle/ui/game-kit';
import { createContext, memo, useContext, useEffect, useLayoutEffect, useState, type PropsWithChildren } from 'react';
import { Animated, Easing, Image, StyleSheet, useWindowDimensions, View, type ImageSourcePropType } from 'react-native';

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
  require('../assets/flag-18.png'), require('../assets/flag-19.png'), require('../assets/flag-20.png'),
];
export const holes = [
  require('../assets/hole-0.jpg'), require('../assets/hole-1.jpg'), require('../assets/hole-2.jpg'),
  require('../assets/hole-3.jpg'), require('../assets/hole-4.jpg'), require('../assets/hole-5.jpg'),
  require('../assets/hole-6.jpg'), require('../assets/hole-7.jpg'), require('../assets/hole-8.jpg'),
  require('../assets/hole-9.jpg'), require('../assets/hole-10.jpg'), require('../assets/hole-11.jpg'),
  require('../assets/hole-12.jpg'), require('../assets/hole-13.jpg'), require('../assets/hole-14.jpg'),
  require('../assets/hole-15.jpg'), require('../assets/hole-16.jpg'), require('../assets/hole-17.jpg'),
  require('../assets/hole-18.jpg'), require('../assets/hole-19.jpg'), require('../assets/hole-20.jpg'),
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
  { logo: require('../assets/wordmark.png'), base: '#063E36', trim: ink.rim, light: ink.mint, title: require('../assets/world-0.jpg'),
    felt: require('../assets/felt.jpg'), dial: require('../assets/dial.png') },
  { logo: require('../assets/wordmark-1.png'), base: '#552330', trim: '#843533', light: '#FFC58D', title: require('../assets/world-1.jpg'),
    felt: require('../assets/felt-1.jpg'), dial: require('../assets/dial-1.png') },
  { logo: require('../assets/wordmark-2.png'), base: '#182C5B', trim: '#343D84', light: '#9BE6FA', title: require('../assets/world-2.jpg'),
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

function Pennant() {
  const { width, height } = useWindowDimensions();
  const phone = height > width;
  const reduced = useSystemReducedMotion();
  const [spin] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduced !== false) return;
    const turn = Animated.timing(spin, { toValue: 1, duration: 704, easing: Easing.inOut(Easing.quad), useNativeDriver: true });
    turn.start();
    return () => turn.stop();
  }, [reduced, spin]);
  const size = Math.min(width, height * 1.8);
  const extra = width * (phone ? 0.27 : 0.125);
  const icon = size * (phone ? 0.27 : 0.14);
  const ball = size * (phone ? 0.15 : 0.076);
  return <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
    <View style={[StyleSheet.absoluteFill, { left: -extra, right: -extra, backgroundColor: ink.cream,
      borderLeftWidth: size * 0.026, borderRightWidth: size * 0.026, borderColor: ink.gold, transform: [{ skewX: '-10deg' }] }]}>
      <View style={{ flex: 1, backgroundColor: '#075344', marginHorizontal: size * 0.04 }} />
    </View>
    <Image source={require('../assets/badge.png')} style={{ width: icon, height: icon * 0.92 }} />
    <Label script size={size * (phone ? 0.175 : 0.135)}>Studsgolf</Label>
    <Animated.Image source={balls[0]} style={{ width: ball, height: ball, position: 'absolute', top: phone ? '66%' : '76%',
      transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['-185deg', '185deg'] }) }] }} />
  </View>;
}

export function Shutter() {
  return <Pennant />;
}

const Scene = memo(function Scene({ children }: PropsWithChildren<{ frozen: boolean }>) {
  return children;
}, (_, next) => next.frozen);

export function HoleTransition({ scene, children }: PropsWithChildren<{ scene: string }>) {
  const reduced = useContext(Reduced);
  const { width } = useWindowDimensions();
  const [shown, show] = useState(scene);
  const [revealing, reveal] = useState(false);
  const moving = scene !== shown || revealing;
  const [v] = useState(() => new Animated.Value(0));
  useLayoutEffect(() => {
    if (!moving) return;
    const cover = shown !== scene;
    if (cover) v.setValue(0);
    const slide = Animated.timing(v, { toValue: cover ? 0.5 : 1, useNativeDriver: true,
      duration: reduced ? 115 : 330, easing: Easing.bezier(0.69, 0, 0.2, 1) });
    slide.start(({ finished }) => {
      if (!finished) return;
      reveal(cover);
      if (cover) show(scene);
    });
    return () => slide.stop();
  }, [moving, scene, shown, reduced, v]);
  return <View style={{ flex: 1, overflow: 'hidden' }} pointerEvents={moving ? 'none' : 'auto'}>
    <Scene frozen={scene !== shown}>{children}</Scene>
    {moving && <Animated.View style={[StyleSheet.absoluteFill, reduced
      ? { opacity: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 1, 0] }) }
      : { transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [-1.7 * width, 1.7 * width] }) }] }]}>
      <Pennant />
    </Animated.View>}
  </View>;
}
