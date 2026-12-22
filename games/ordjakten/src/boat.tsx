import type { GamePlayer } from '@huddle/domain';
import { AvatarPortrait } from '@huddle/ui/game-kit';
import { useEffect, useRef, useState } from 'react';
import { Animated, Image, StyleSheet, View } from 'react-native';

import { ink, Label, Layer, useLoop, useMove } from './theme';

const bows = [
  require('../assets/bow-0.png'), require('../assets/bow-1.png'), require('../assets/bow-2.png'),
  require('../assets/bow-3.png'), require('../assets/bow-4.png'), require('../assets/bow-5.png'),
  require('../assets/bow-6.png'), require('../assets/bow-7.png'), require('../assets/bow-8.png'),
];
const colors = ['#FF96C6', '#FFDB47', '#4BF9E4', ink.lime, '#FFF5D5', '#FFAE72', '#58E1FF', '#C9ABFF', '#FF9587'];
const livery = [0, 1, 2, 3, 4, 5, 6, 1, 7, 8];
export const laneColor = (index: number) => colors[livery[index]!]!;

function Surge({ gain }: { gain: number }) {
  const v = useMove(1, 270, 0);
  const opacity = v;
  const translateY = v.interpolate({ inputRange: [0, 1], outputRange: [12, -9] });
  return (
    <Animated.View style={[styles.gain, { transform: [{ translateY }], opacity }]}>
      <Label size={41} color={ink.navy}>+{gain}</Label>
    </Animated.View>
  );
}

export function Boat({ player, index, score, position, leader, boost }: {
  player?: GamePlayer; index: number; score: number; position: number; leader: boolean; boost: boolean;
}) {
  const y = useMove(position, boost ? 1050 : 680);
  const bob = useLoop(3050 + index * 146);
  const trail = useLoop(1370 + index * 19);
  const [gain, setGain] = useState(0);
  const last = useRef(score);
  useEffect(() => {
    const delta = score - last.current;
    last.current = score;
    if (delta <= 0) return;
    setGain(delta);
    const timer = setTimeout(() => setGain(0), boost ? 2200 : 1150);
    return () => clearTimeout(timer);
  }, [score, boost]);
  const rotate = bob.interpolate({ inputRange: [0, 0.5, 1], outputRange: ['-2deg', '2deg', '-2deg'] });
  const lift = bob.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -6, 0] });
  const wake = trail.interpolate({ inputRange: [0, 1], outputRange: [0, -264] });
  const thrust = useMove(gain ? 1 : 0, gain ? 460 : 100);
  const spray = thrust.interpolate({ inputRange: [0, 0.45, 1], outputRange: [1, 1.22, 1] });
  const kick = thrust.interpolate({ inputRange: [0, 0.45, 1], outputRange: [0, -15, 0] });
  return (
    <Animated.View style={[styles.boat, { transform: [{ translateY: y }] }]}>
      <View style={styles.wake}>
        <Animated.Image source={require('../assets/wake.png')} fadeDuration={0} resizeMode="stretch"
          style={{ width: 138, height: 792, opacity: 0.64, transform: [{ translateY: wake }] }} />
      </View>
      <Animated.View style={[styles.hull, { transform: [{ translateY: lift }, { rotate }] }]}>
        <Animated.View style={[styles.spray, { transform: [{ scale: spray }] }]}>
          <Layer source={require('../assets/foam.png')} />
        </Animated.View>
        <Animated.View style={{ transform: [{ translateY: kick }] }}>
          {player ? <AvatarPortrait avatarId={player.avatar} displayName={player.nickname} size={160} /> : null}
        </Animated.View>
        <Image source={bows[livery[index]!]} style={styles.bow} fadeDuration={0} />
      </Animated.View>
      {gain ? <Surge key={score} gain={gain} /> : leader ?
        <Image source={require('../assets/crown.png')} fadeDuration={0} style={styles.crown} /> : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  boat: { position: 'absolute', top: 0, width: 180, alignItems: 'center' },
  wake: { position: 'absolute', width: 138, bottom: 0, height: 526, overflow: 'hidden' },
  hull: { position: 'absolute', top: -114, width: 180, height: 214, alignItems: 'center' },
  spray: { position: 'absolute', width: 194, height: 227, bottom: -6 },
  bow: { position: 'absolute', bottom: 0, width: 146, height: 91 },
  crown: { position: 'absolute', bottom: 109, width: 68, height: 48, transform: [{ rotate: '-9deg' }] },
  gain: { position: 'absolute', bottom: 109, borderWidth: 4, borderColor: ink.dark, backgroundColor: ink.sun,
    borderRadius: 16, paddingHorizontal: 13 },
});
