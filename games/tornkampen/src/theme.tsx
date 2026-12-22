import { GameText, useSystemReducedMotion, type GameTextProps } from '@huddle/ui/game-kit';
import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';
import { Animated, Easing, Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';

export const ink = {
  navy: '#15243E', cream: '#FFF9DC', gold: '#FFCD2D', dark: '#09162A', red: '#B82B2A',
  low: '#101E34', shell: '#101F36', button: '#2C4360', sep: '#384A61', paper: '#FFFFFF',
  mint: '#73FFAD', salmon: '#FF997D', muted: '#CEE4ED', steel: '#394E67',
};
export const hues = ['#FFCC2D', '#FF83AE', '#38DBC7', '#B494FF', '#FC8757', '#6BCFFF'];

export function Label({ size, color = ink.cream, display, style, ...rest }: GameTextProps & {
  size: number; color?: string; display?: boolean;
}) {
  return <GameText numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} align="center"
    maxFontSizeMultiplier={1.1} style={[{ color, fontSize: size, includeFontPadding: false,
      fontFamily: display ? 'BricolageGrotesque_800ExtraBold' : 'DMSans_900Black',
      letterSpacing: -size * (display ? 0.035 : 0.018), fontVariant: ['tabular-nums'] }, style]} {...rest} />;
}

export function Art({ source, x, y, w, h = w, angle = 0, opacity = 1 }: {
  source: ImageSourcePropType; x: number; y: number; w: number; h?: number; angle?: number; opacity?: number;
}) {
  return <Image source={source} resizeMode="stretch" fadeDuration={0} accessible={false}
    style={{ position: 'absolute', width: w, height: h, left: 0, top: 0, opacity,
      transform: [{ translateX: x - w / 2 }, { translateY: y - h / 2 }, { rotate: angle + 'rad' }] }} />;
}

export const Reduced = createContext(true);

export function Motion({ children }: PropsWithChildren) {
  const reduced = useSystemReducedMotion();
  return <Reduced.Provider value={reduced !== false}>{children}</Reduced.Provider>;
}

export function Reveal({ children, delay = 0, fill }: PropsWithChildren<{ delay?: number; fill?: boolean }>) {
  const reduced = useContext(Reduced);
  const [v] = useState(() => new Animated.Value(reduced ? 1 : 0));
  useEffect(() => {
    if (reduced) { v.setValue(1); return; }
    const a = Animated.timing(v, { toValue: 1, duration: 220, delay, easing: Easing.bezier(0.23, 1, 0.32, 1),
      useNativeDriver: true, isInteraction: false });
    a.start();
    return () => a.stop();
  }, [delay, reduced, v]);
  return <Animated.View style={{ flex: fill ? 1 : undefined, opacity: v, transform: [
    { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) },
  ] }}>{children}</Animated.View>;
}

export function Shutter() {
  return <View style={{ flex: 1, backgroundColor: ink.gold, justifyContent: 'space-between' }}>
    <Image source={require('../assets/shutter.jpg')} resizeMode="stretch" style={{ ...StyleSheet.absoluteFill, width: '100%', height: '100%' }} />
    {[0, 1].map(i => <Image key={i} source={require('../assets/slats.png')} resizeMode="stretch"
      style={{ width: '100%', height: '6.3%', borderColor: ink.low, borderTopWidth: 3, borderBottomWidth: 3 }} />)}
  </View>;
}
