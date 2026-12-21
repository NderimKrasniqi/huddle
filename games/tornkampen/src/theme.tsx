import { GameText, useSystemReducedMotion, type GameTextProps } from '@huddle/ui/game-kit';
import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';
import { Animated, Easing, Image, type ImageSourcePropType } from 'react-native';

export const ink = {
  navy: '#15243E', cream: '#FFF9DC', gold: '#FFCD2D', dark: '#09162A', red: '#B82B2A',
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

export function Reveal({ children, delay = 0 }: PropsWithChildren<{ delay?: number }>) {
  const reduced = useContext(Reduced);
  const [v] = useState(() => new Animated.Value(reduced ? 1 : 0));
  useEffect(() => {
    if (reduced) { v.setValue(1); return; }
    const a = Animated.timing(v, { toValue: 1, duration: 220, delay, easing: Easing.out(Easing.cubic),
      useNativeDriver: true, isInteraction: false });
    a.start();
    return () => a.stop();
  }, [delay, reduced, v]);
  return <Animated.View style={{ opacity: v, transform: [
    { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [28, 0] }) },
  ] }}>{children}</Animated.View>;
}
