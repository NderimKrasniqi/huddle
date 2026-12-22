import { GameText, useSystemReducedMotion, type GameTextProps } from '@huddle/ui/game-kit';
import { createContext, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import { Animated, Easing, Image, StyleSheet, View, useWindowDimensions, type ImageSourcePropType, type StyleProp, type ViewStyle } from 'react-native';

export const ink = {
  navy: '#112B50', question: '#10294D', cream: '#FFFAF0', gold: '#FFDD46', amber: '#DD8228',
  sealed: '#72F4D0', tile: '#2C5079', bevel: '#D6CFBA', sky: '#99E3FE', muted: '#345277', stripe: '#236698', deep: '#13375C', glow: '#FFF9CB',
  yellow: '#FFEF85', orange: '#D29132', red: '#FC5B45', blue: '#097CC3', mint: '#208864', pink: '#FC72A6',
};

const fonts = { display: 'BricolageGrotesque_800ExtraBold', body: 'DMSans_900Black' };

export function Label({ size, color = ink.navy, display, style, ...props }: GameTextProps & {
  size: number; color?: string; display?: boolean;
}) {
  return (
    <GameText numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.62} align="center"
      style={[{ color, fontSize: size, fontFamily: display ? fonts.display : fonts.body,
        includeFontPadding: false, letterSpacing: -0.027 * size }, style]} {...props} />
  );
}

const Reduced = createContext(true);
const ease = Easing.bezier(0.23, 1, 0.32, 1);
export function useReduced() {
  return useContext(Reduced);
}

export function Motion({ children }: PropsWithChildren) {
  const reduced = useSystemReducedMotion();
  return <Reduced.Provider value={reduced !== false}>{children}</Reduced.Provider>;
}

export function useTravel(target: number, duration: number, delay = 0, initial = target) {
  const reduced = useReduced();
  const [value] = useState(() => new Animated.Value(initial));
  useEffect(() => {
    if (reduced || !duration) {
      value.setValue(target);
      return;
    }
    const animation = Animated.timing(value, {
      toValue: target, duration, delay, easing: ease, useNativeDriver: true, isInteraction: false,
    });
    animation.start();
    return () => animation.stop();
  }, [target, duration, delay, reduced, value]);
  const still = reduced ? target : undefined;
  return useMemo(() => still === undefined ? value : new Animated.Value(still), [still, value]);
}

export function useFlightLoop(duration: number, active = true) {
  const reduced = useReduced();
  const [progress] = useState(() => new Animated.Value(0));
  useEffect(() => {
    progress.setValue(0);
    if (reduced || !active) return;
    const animation = Animated.loop(Animated.timing(progress, {
      toValue: 1, duration, easing: Easing.linear, useNativeDriver: true, isInteraction: false,
    }));
    animation.start();
    return () => animation.stop();
  }, [active, duration, progress, reduced]);
  return progress;
}

export function Arrive({ children, style, delay = 0, pop }: PropsWithChildren<{
  style?: StyleProp<ViewStyle>; delay?: number; pop?: boolean;
}>) {
  const progress = useTravel(1, pop ? 320 : 240, delay, 0);
  const transform = pop ? [{ scale: progress.interpolate({ inputRange: [0, 0.65, 1], outputRange: [0.91, 0.99, 1] }) }]
    : [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }];
  return <Animated.View style={[style, { transform, opacity: progress }]}>{children}</Animated.View>;
}

const symbols = {
  lock: require('../assets/lock.png'), check: require('../assets/check.png'), crown: require('../assets/crown.png'),
  arrow: require('../assets/arrow.png'), reset: require('../assets/reset.png'),
};

export function SymbolArt({ name, size, tint }: { name: keyof typeof symbols; size: number; tint?: string }) {
  return <Image source={symbols[name]} style={{ width: size, height: size, tintColor: tint }}
    fadeDuration={0} accessible={false} />;
}

export function Layer({ source }: { source: ImageSourcePropType }) {
  return <Image source={source} style={styles.art} resizeMode="stretch" fadeDuration={0} accessible={false} />;
}

export function Sky() {
  const drift = useFlightLoop(72000);
  const translateX = drift.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 46, 0] });
  return (
    <View pointerEvents="none" style={styles.sky}>
      <Image source={require('../assets/sky.jpg')} style={styles.art} resizeMode="cover" accessible={false} fadeDuration={0} />
      <Animated.View style={[StyleSheet.absoluteFill, { left: -46, transform: [{ translateX }] }]}>
        <Image source={require('../assets/clouds.png')} style={styles.art} resizeMode="cover" accessible={false} fadeDuration={0} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  sky: { ...StyleSheet.absoluteFill, overflow: 'hidden', backgroundColor: ink.sky },
  art: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
});

export function Shutter() {
  const { width, height } = useWindowDimensions();
  const size = width * (width > height ? 0.34 : 0.74);
  return <View style={{ flex: 1, backgroundColor: ink.deep, alignItems: 'center', justifyContent: 'center' }}>
    <Image source={require('../assets/wordmark.png')} style={{ width: size, height: size / 2 }} resizeMode="contain" fadeDuration={0} />
  </View>;
}
