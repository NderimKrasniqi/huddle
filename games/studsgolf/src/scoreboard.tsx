import type { GamePlayer } from '@huddle/domain';
import { AvatarPortrait, nicknameLines } from '@huddle/ui/game-kit';
import { memo, useContext, useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { courses, holeIndex } from './course';
import { place, total, type Seat, type State } from './state';
import { Art, balls, Enter, hues, ink, Label, Reduced, regions } from './theme';

type Props = { state: State; players: readonly GamePlayer[] };

function Cheer({ seat, player }: { seat: Seat; player: GamePlayer }) {
  const reduced = useContext(Reduced);
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!seat.cheer) return;
    v.setValue(0);
    const a = Animated.timing(v, { toValue: 1, duration: 1400, useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [seat.cheer, v, reduced]);
  if (!seat.cheer) return null;
  return <Animated.View style={{ position: 'absolute', top: -95, left: 80,
    opacity: v.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }),
    transform: reduced ? [{ translateY: -46 }] : [{ translateY: Animated.multiply(v, -307) },
      { translateX: v.interpolate({ inputRange: [0, 0.3, 0.7, 1], outputRange: [0, -31, 31, 0] }) },
      { rotate: v.interpolate({ inputRange: [0, 0.3, 0.7, 1], outputRange: ['0deg', '-15deg', '15deg', '0deg'] }) }],
  }}>
    <AvatarPortrait avatarId={player.avatar} displayName={player.nickname} size={88} />
    {seat.applause ? <View style={{ backgroundColor: ink.gold, borderRadius: 16, paddingHorizontal: 10 }}>
      <Label size={29} color={ink.deep}>Snyggt!</Label>
    </View> : <Art source={require('../assets/spark.png')} x={98} y={31} w={38} />}
  </Animated.View>;
}

export const Seats = memo(function Seats({ state, players, sunkMask }: Props & { sunkMask: number }) {
  const theme = regions[courses[holeIndex(state)]!.world];
  const person = (s: Seat) => players.find(p => p.playerId === s.playerId);
  const current = person(state.seats[state.active]!);
  return <View style={[styles.footer, { backgroundColor: theme.base }]}>
    {state.practice ? <View style={styles.lesson}>
      {current && <AvatarPortrait avatarId={current.avatar} displayName={current.nickname} size={74} />}
      <Label size={40}>Övning</Label>
      <Label size={38} style={{ flex: 1 }}>En i taget. Minst antal slag vinner.</Label>
      <Label size={38} color={ink.gold}>{state.seats.filter(s => s.ready).length}/{state.seats.length} redo</Label>
    </View> : state.seats.map((s, i) => {
      const player = person(s);
      const active = state.active === i;
      const name = player?.nickname ?? 'Spelare ' + (i + 1);
      const lines = nicknameLines(name, 10);
      if (lines.length === 1 && name.length > 12) {
        const half = Math.ceil(name.length / 2);
        lines.splice(0, 1, name.slice(0, half), name.slice(half));
      }
      const sunk = !!s.sunk || !!(sunkMask & (1 << i));
      return <View key={s.playerId} style={[styles.seat, active && { backgroundColor: hues[i] }]}>
        {player && <>
          <Cheer seat={s} player={player} />
          <AvatarPortrait avatarId={player.avatar} displayName={name} size={76} />
        </>}
        <View style={{ width: Math.min(1440 / state.seats.length - (sunk ? 224 : 195),
          Math.max(...lines.map(part => part.length)) * 27) }}>
          {lines.map((part, j) => <Label key={j} size={lines.length > 1 ? 30 : 39}
            color={active ? ink.deep : ink.cream}>{part}</Label>)}
        </View>
        <View style={{ width: 36, height: 36 }}><Art x={18} y={18} w={36} source={balls[i]} /></View>
        <Label size={42} color={active ? ink.deep : hues[i]}>{sunk ? '✓ ' : ''}{s.shots}</Label>
      </View>;
    })}
  </View>;
});

export function Scorecard({ state, players }: Props) {
  const sorted = state.seats.map(s => ({
    ...s, player: players.find(p => p.playerId === s.playerId), rank: place(state.seats, s),
  })).sort((a, b) => a.rank - b.rank);
  const title = state.phase === 'podium' ? 'Efter hål ' + (state.round + 1) + ' av ' + state.rounds
    : sorted[1]?.rank === 1 ? 'Delad seger!' : (sorted[0]?.player?.nickname ?? 'Spelaren') + ' vinner!';
  const par = courses[holeIndex(state)]!.par;
  return <View style={styles.results} testID="studsgolf-scores">
    <View style={[StyleSheet.absoluteFill, { backgroundColor: ink.deep, opacity: 0.5 }]} />
    <Enter>
      <View style={styles.card}>
        <Label script size={76} color={ink.pine} style={styles.title}>{title}</Label>
        {sorted.map((s, i) => {
          const strokes = s.scores[state.round]!;
          const diff = strokes - par;
          return <Enter key={s.playerId} delay={80 + 60 * i}>
            <View style={styles.row}>
              <Label color={ink.pine} align="left" style={{ width: 79 }} size={44}>{s.rank}</Label>
              <View style={{ width: 106 }}>
                {s.player && <AvatarPortrait avatarId={s.player.avatar} displayName={s.player.nickname} size={71} />}
              </View>
              <Label align="left" color={ink.pine} size={44} style={{ flex: 1 }}>{s.player?.nickname ?? 'Spelare'}</Label>
              <Label size={36} color={ink.rim} style={{ width: 180 }}>{state.round ? strokes + ' på hålet'
                : diff === 0 ? 'Par' : (diff > 0 ? '+' : '') + diff}</Label>
              <Label color={ink.pine} align="right" size={47} style={{ width: 211 }}>{total(s)} slag</Label>
            </View>
          </Enter>;
        })}
        {sorted.some(s => !s.sunk) && <Label size={28} color={ink.rim}>Ej i mål efter {state.limit} slag · +1 straffslag</Label>}
      </View>
    </Enter>
  </View>;
}

const styles = StyleSheet.create({
  footer: { position: 'absolute', top: 690, height: 120, width: 1440, flexDirection: 'row', alignItems: 'center' },
  seat: { flex: 1, height: 120, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 11 },
  lesson: { flex: 1, flexDirection: 'row', paddingHorizontal: 55, alignItems: 'center', gap: 15 },
  results: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  title: { width: 920, paddingVertical: 8 },
  card: { paddingHorizontal: 41, paddingTop: 16, paddingBottom: 27, borderRadius: 28,
    borderBottomWidth: 9, borderBottomColor: ink.deep, backgroundColor: ink.cream },
  row: { flexDirection: 'row', width: 920, height: 98, alignItems: 'center', borderTopWidth: 2, borderColor: ink.rail },
});
