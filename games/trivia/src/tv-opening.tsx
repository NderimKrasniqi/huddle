import { AvatarPortrait, GameText } from '@huddle/ui/game-kit';
import { useContext, useEffect, useState } from 'react';
import { Animated, Image, StyleSheet, View } from 'react-native';
import { TRIVIA_ART } from './art';
import { Entrance, MotionEnabled, useEntrance, useLoop } from './motion';
import { fonts, Icon, ink, TableText, Wordmark } from './table';
import type { TriviaState } from './types';
import type { ScoreRow } from './watching';

export function Practice({ state }: { state: TriviaState }) {
  const tried = !!state.participationCount;
  const waiting = state.ready.length;
  const instruction = state.scoring === 'speed' ? '100 points for a correct answer. Up to 100 more for speed.' : 'Every correct answer earns 100 points.';
  return (
    <View testID="trivia-tv-practice" style={StyleSheet.absoluteFill}>
      <View style={styles.header}>
        <Wordmark size={100} />
        <TableText size={50} color={ink.pale}>Practice</TableText>
      </View>
      <Entrance lift={62} delay={260} style={styles.example}>
        <Planet />
        <Entrance key={String(tried)} lift={22} style={styles.copy}>
          <GameText style={tried ? styles.saturn : styles.title} maxFontSizeMultiplier={1}>{
            tried ? 'Saturn' : 'Which planet is this?'
          }</GameText>
          <GameText numberOfLines={1} adjustsFontSizeToFit style={styles.hint}>
            {tried ? instruction : <>Tap <GameText style={styles.gold}>Saturn</GameText> on your phone.</>}
          </GameText>
        </Entrance>
      </Entrance>
      <View style={styles.footer}>
        <TableText size={49} color={ink.gold}>{tried ? 'Most points wins' : 'No points this time'}</TableText>
        {waiting > 0 && <TableText size={46} color={ink.pale}>{waiting + ' of ' + state.standings.length + ' ready'}</TableText>}
      </View>
    </View>
  );
}

function Planet() {
  const float = useLoop(5200);
  const blink = useLoop(5000);
  const glint = useLoop(5600);
  const translateY = float.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, -6, -12, -6, 0] });
  const scaleY = blink.interpolate({ inputRange: [0, 0.58, 0.6, 0.62, 1], outputRange: [1, 1, 0.08, 1, 1] });
  const opacity = glint.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.65, 1, 0.65] });
  const scale = glint.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.92, 1.08, 0.92] });
  return (
    <View style={styles.planet}>
      <Animated.Image source={TRIVIA_ART.glint} fadeDuration={0} style={[styles.layer, { opacity, transform: [{ scale }] }]} />
      <Animated.View style={[styles.layer, { transform: [{ translateY }] }]}>
        <Image source={TRIVIA_ART.planet} fadeDuration={0} style={styles.layer} />
        <Animated.Image source={TRIVIA_ART.blink} fadeDuration={0}
          style={[styles.layer, { transform: [{ translateY: -27 }, { scaleY }, { translateY: 27 }] }]} />
      </Animated.View>
    </View>
  );
}

export function Ready({ rows, count }: { rows: ScoreRow[]; count?: number }) {
  const motion = useContext(MotionEnabled);
  const [leaving] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!motion || count !== 1) return;
    const drop = Animated.timing(leaving, { toValue: 1, duration: 440, delay: 500, useNativeDriver: true });
    drop.start();
    return () => drop.stop();
  }, [count, leaving, motion]);
  const size = Math.min(225, 1750 / rows.length - 26);
  return (
    <View style={StyleSheet.absoluteFill} testID="trivia-tv-ready">
      {count === undefined ? (
        <Entrance style={styles.ready}>
          <Wordmark size={243} />
          <TableText size={65}>Everyone’s ready!</TableText>
        </Entrance>
      ) : <NumberTick key={count} count={count} />}
      <View style={styles.cast}>
        {rows.map((row, i) => {
          const inputRange = [i * 0.05, i * 0.05 + 0.5];
          const opacity = leaving.interpolate({ inputRange, outputRange: [1, 0], extrapolate: 'clamp' });
          const translateY = leaving.interpolate({ inputRange, outputRange: [0, size * 0.6], extrapolate: 'clamp' });
          return (
            <Entrance key={row.playerId} lift={24} delay={75 + i * 36}>
              <Animated.View style={{ width: size, height: size, opacity, transform: [{ translateY }] }}>
                {row.avatar && <AvatarPortrait avatarId={row.avatar} displayName={row.nickname} size={size} />}
                <View style={[styles.badge, { width: size * 0.35, height: size * 0.35 }]}>
                  <Icon name="check" size={size * 0.24} color={ink.deep} />
                </View>
              </Animated.View>
            </Entrance>
          );
        })}
      </View>
    </View>
  );
}

function NumberTick({ count }: { count: number }) {
  const value = useEntrance(280, count === 3 ? 115 : 0);
  const rays = useEntrance(380, count === 3 ? 115 : 0);
  const scale = value.interpolate({ inputRange: [0, 0.9, 1], outputRange: [1.34, 0.98, 1] });
  const rotate = rays.interpolate({ inputRange: [0, 1], outputRange: ['-10deg', '0deg'] });
  return (
    <View style={styles.count} testID="trivia-tv-countdown">
      <Animated.Image source={TRIVIA_ART.rays} fadeDuration={0} style={[styles.rays, { opacity: rays, transform: [{ rotate }] }]} />
      <Animated.View style={{ opacity: value, transform: [{ scale }] }}>
        <GameText maxFontSizeMultiplier={1} style={styles.numeral}>{count}</GameText>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { position: 'absolute', top: 0, height: 170, left: 130, right: 130,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  example: { position: 'absolute', top: 85, left: 170, right: 170, alignItems: 'center' },
  planet: { width: 580, height: 399 },
  layer: { position: 'absolute', width: '100%', height: '100%' },
  copy: { alignItems: 'center', gap: 18, width: '100%' },
  title: { color: ink.cream, fontFamily: fonts.display, fontSize: 112, letterSpacing: -4 },
  saturn: { color: ink.gold, fontFamily: fonts.show, fontSize: 123 },
  hint: { fontFamily: fonts.label, color: ink.pale, fontSize: 54, paddingHorizontal: 10 },
  gold: { color: ink.gold, fontFamily: fonts.bold },
  footer: { position: 'absolute', bottom: 86, width: '100%', flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 70 },
  ready: { alignItems: 'center', position: 'absolute', top: 175, width: '100%', gap: 21 },
  cast: { position: 'absolute', top: 672, height: 225, width: '100%', flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 27 },
  badge: { position: 'absolute', bottom: 0, right: -3, alignItems: 'center', justifyContent: 'center',
    borderRadius: 60, backgroundColor: ink.mint, borderWidth: 4, borderColor: ink.deep },
  count: { height: 723, alignItems: 'center', justifyContent: 'center' },
  rays: { position: 'absolute', width: 840, height: 702 },
  numeral: { fontFamily: fonts.show, fontSize: 453, color: ink.gold, paddingHorizontal: 50, includeFontPadding: false,
    textShadowColor: ink.brass, textShadowOffset: { width: 0, height: 11 }, textShadowRadius: 1 },
});
