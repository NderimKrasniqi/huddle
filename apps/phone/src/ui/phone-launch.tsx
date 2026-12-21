import { playroomColors, playroomEasing, playroomMotion, playroomPhone } from '@huddle/design-tokens';
import { PLAYROOM_ARTWORK, PLAYROOM_AVATARS, PlayroomText, useSystemReducedMotion } from '@huddle/ui/native';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Image, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { cubicBezier, FadeOut, useReducedMotion } from 'react-native-reanimated';

const Landing = createContext<((center: number) => void) | undefined>(undefined);
const friends = [
  { id: 'green-alien', size: 98, tilt: '-14deg' },
  { id: 'fox', size: 128, tilt: '0deg' },
  { id: 'pink-bunny', size: 98, tilt: '12deg' },
] as const;
const hop = {
  '0%': { transform: [{ translateY: 0 }] },
  '40%': { transform: [{ translateY: -10 }] },
  '100%': { transform: [{ translateY: 0 }] },
} as const;
const ease = cubicBezier(...playroomEasing.out);
const fade = FadeOut.duration(playroomMotion.transition);

export function PhoneWelcomeArt({ moving = false, onLoad }: { moving?: boolean; onLoad?: () => void }) {
  const report = useContext(Landing);
  const art = useRef<View>(null);
  return (
    <View ref={art} style={styles.art} onLayout={report ? () => {
      art.current?.measureInWindow((_x, y, _width, height) => report(y + height / 2));
    } : undefined}>
      <Image source={PLAYROOM_ARTWORK.brand.wordmark} onLoadEnd={onLoad} resizeMode="contain" style={styles.mark}
        accessible accessibilityLabel="Huddle" testID={onLoad ? undefined : 'huddle-heartbeat-mark'} />
      <View style={styles.characters}>
        {friends.map(({ id, size, tilt }, index) => (
          <Animated.View key={id} style={[index > 0 && styles.overlap, moving ? {
            animationName: hop,
            animationDuration: playroomMotion.entrance,
            animationDelay: index * 55,
            animationTimingFunction: 'ease-in-out',
          } : undefined]}>
            <Image source={PLAYROOM_AVATARS[id]} onLoadEnd={onLoad} resizeMode="contain" accessible={false}
              style={{ width: size, height: size, transform: [{ rotate: tilt }] }} />
          </Animated.View>
        ))}
      </View>
    </View>
  );
}

type Props = {
  readonly fontsLoaded?: boolean;
  readonly ready: boolean;
  readonly status: string;
  readonly onPresent?: () => void;
  readonly children?: ReactNode;
};

export function PhoneLaunch({ fontsLoaded = true, ready, status, onPresent, children }: Props) {
  const { height } = useWindowDimensions();
  const initialReduce = useReducedMotion();
  const reduced = useSystemReducedMotion() ?? initialReduce;
  const [images, setImages] = useState(0);
  const [center, setCenter] = useState<number>();
  const [settle, setSettle] = useState(false);
  const [done, setDone] = useState(false);
  const [showStatus, setShowStatus] = useState(false);
  const loaded = fontsLoaded && images >= friends.length + 1;
  const nativeHops = Platform.OS === 'ios' && onPresent !== undefined;

  useEffect(() => {
    if (!loaded) return;
    onPresent?.();
    const timer = setTimeout(() => setSettle(true), playroomMotion.entrance);
    return () => clearTimeout(timer);
  }, [loaded, onPresent]);

  useEffect(() => {
    if (ready) return;
    const timer = setTimeout(() => setShowStatus(true), playroomMotion.highlight);
    return () => clearTimeout(timer);
  }, [ready]);

  const leaving = ready && loaded && (settle || reduced || (nativeHops && center !== undefined));
  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => setDone(true), reduced || center === undefined ? 0 : playroomMotion.entrance);
    return () => clearTimeout(timer);
  }, [center, leaving, reduced]);

  return (
    <View style={styles.root}>
      <Landing.Provider value={done ? undefined : setCenter}>{children}</Landing.Provider>
      {!done && (
        <Animated.View style={styles.cover} exiting={fade} testID="huddle-launch" pointerEvents="none"
          accessible={!ready} accessibilityLabel={status} accessibilityLiveRegion="polite">
          <Animated.Image source={PLAYROOM_ARTWORK.brand.phone} resizeMode="cover" accessible={false}
            style={[styles.print, { opacity: loaded ? 1 : 0, transitionProperty: 'opacity', transitionDuration: playroomMotion.transition }]} />
          <Animated.View style={{
            transform: [
              { translateY: leaving && !reduced && center !== undefined ? center - height / 2 : 0 },
              { scale: Platform.OS === 'android' && !loaded && !reduced ? 0.5 : 1 },
            ],
            transitionProperty: 'transform',
            transitionDuration: reduced ? 0 : playroomMotion.entrance,
            transitionTimingFunction: ease,
          }}>
            <PhoneWelcomeArt moving={loaded && !reduced && !nativeHops} onLoad={() => setImages(n => n + 1)} />
          </Animated.View>
          {fontsLoaded && !ready && showStatus && (
            <PlayroomText style={[playroomPhone.type.label, styles.status, { top: height / 2 + 140 }]}>{status}</PlayroomText>
          )}
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: playroomColors.blue },
  cover: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', backgroundColor: playroomColors.blue, overflow: 'hidden' },
  print: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  art: { alignItems: 'center', gap: 20 },
  mark: { width: 68 * 1374 / 368, height: 68, transform: [{ rotate: '-3deg' }] },
  characters: { flexDirection: 'row', alignItems: 'flex-end' },
  overlap: { marginLeft: -10 },
  status: { position: 'absolute', textAlign: 'center', paddingHorizontal: 24 },
});
