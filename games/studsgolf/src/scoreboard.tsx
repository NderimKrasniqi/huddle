import type { GamePlayer } from '@huddle/domain';
import { AvatarPortrait, nicknameLines } from '@huddle/ui/game-kit';
import { memo, useContext, useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { courses, holeIndex, shotName } from './course';
import { place, total, type Seat, type State } from './state';
import { Art, balls, Enter, hues, ink, Label, Reduced, regions } from './theme';

type Props = { state: State; players: readonly GamePlayer[] };

function Cheer({ seat, player }: { seat: Seat; player: GamePlayer }) {
  const reduced = useContext(Reduced);
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!seat.cheer || reduced) return;
    v.setValue(0);
    const a = Animated.timing(v, { toValue: 1, duration: 1400, useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [seat.cheer, v, reduced]);
  if (!seat.cheer || reduced) return null;
  return <Animated.View style={{ position: 'absolute', top: -95, left: 80,
    opacity: v.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }),
    transform: [{ translateY: Animated.multiply(v, -307) },
      { translateX: v.interpolate({ inputRange: [0, 0.3, 0.7, 1], outputRange: [0, -31, 31, 0] }) },
      { rotate: v.interpolate({ inputRange: [0, 0.3, 0.7, 1], outputRange: ['0deg', '-15deg', '15deg', '0deg'] }) }],
  }}>
    <AvatarPortrait avatarId={player.avatar} displayName={player.nickname} size={88} />
    <Art source={require('../assets/spark.png')} x={98} y={31} w={38} />
  </Animated.View>;
}

export const Seats = memo(function Seats({ state, players, sunkMask }: Props & { sunkMask: number }) {
  const course = courses[holeIndex(state)]!;
  const theme = regions[course.world];
  return <View style={[styles.footer, { backgroundColor: theme.base, borderTopColor: theme.trim }]}>
    {state.seats.map((s, i) => {
      const player = players.find(p => p.playerId === s.playerId);
      const name = player?.nickname ?? 'Spelare ' + (i + 1);
      const lines = nicknameLines(name, 12);
      if (lines.length === 1 && name.length > 14) {
        const half = Math.ceil(name.length / 2);
        lines.splice(0, 1, name.slice(0, half), name.slice(half));
      }
      const sunk = s.sunk || (sunkMask & (1 << i));
      const strokes = s.sunk || state.turn;
      const result = strokes === 1 ? 'I ett!' : shotName(course, strokes).replace('!', '');
      const status = sunk ? result + ' · ' + strokes
        : state.phase === 'roll' || state.phase === 'stop' ? state.turn + ' slag'
          : s.ready ? 'Redo' : 'Siktar';
      return <View key={s.playerId} style={[styles.seat, { borderLeftWidth: i ? 2 : 0, borderColor: theme.trim }]}>
        {player && <>
          <Cheer seat={s} player={player} />
          <AvatarPortrait avatarId={player.avatar} displayName={player.nickname} size={76} />
        </>}
        <View style={{ width: 185 }}>
          {lines.map((part, j) => <Label key={j} size={lines.length === 1 ? 40 : 25}
            style={lines.length === 1 ? undefined : { lineHeight: 28 }} align="left">{part}</Label>)}
          <Label size={lines.length === 1 ? 28 : 23} color={hues[i]} align="left">{status}</Label>
        </View>
        <View style={{ width: 52, height: 52 }}><Art x={26} y={26} w={52} source={balls[i]} /></View>
      </View>;
    })}
  </View>;
});

export function Scorecard({ state, players }: Props) {
  const sorted = state.seats.map(s => ({
    ...s, player: players.find(p => p.playerId === s.playerId), rank: place(state.seats, s),
  })).sort((a, b) => a.rank - b.rank);
  const title = state.phase === 'podium' ? 'Ställning efter hål ' + (state.round + 1)
    : sorted[1]?.rank === 1 ? 'Delad seger!' : (sorted[0]?.player?.nickname ?? 'Spelaren') + ' vinner!';
  const theme = regions[courses[holeIndex(state)]!.world];
  return <View style={styles.results} testID="studsgolf-scores">
    <View style={[StyleSheet.absoluteFill, { backgroundColor: theme.base, opacity: 0.85 }]} />
    <Enter>
      <Label script size={86} style={styles.title}>{title}</Label>
      <View style={styles.card}>
        <View style={[styles.row, { height: 65 }]}>
          <View style={{ width: 170 }} />
          <Label size={30} align="left" color={ink.pine} style={styles.name}>Spelare</Label>
          <Label size={30} color={ink.pine} style={styles.cell}>Hål {state.round + 1}</Label>
          <Label size={30} color={ink.pine} style={styles.total}>Totalt</Label>
        </View>
        {sorted.map((s, i) => <Enter key={s.playerId} delay={70 + 55 * i}>
          <View style={[styles.row, { borderTopWidth: 2, borderColor: ink.rail }]}>
            <Label color={ink.pine} style={{ width: 64 }} size={47}>{s.rank}</Label>
            <View style={{ width: 106 }}>
              {s.player && <AvatarPortrait avatarId={s.player.avatar} displayName={s.player.nickname} size={71} />}
            </View>
            <Label align="left" color={ink.pine} size={46} style={styles.name}>{s.player?.nickname ?? 'Spelare'}</Label>
            <Label size={44} color={ink.pine} style={styles.cell}>{s.scores[state.round]}</Label>
            <Label color={ink.clay} size={47} style={styles.total}>{total(s)}</Label>
          </View>
        </Enter>)}
      </View>
      <Label size={35} style={{ marginTop: 16 }}>{sorted.some(s => !s.sunk)
        ? 'Miss efter ' + state.limit + ' slag ger ett straffslag' : (state.round + 1) + (state.round ? ' spelade hål' : ' spelat hål') + ' · Färst slag vinner'}</Label>
    </Enter>
  </View>;
}

const styles = StyleSheet.create({
  footer: { position: 'absolute', top: 696, height: 114, width: 1440, flexDirection: 'row', backgroundColor: ink.pine,
    alignItems: 'center', borderTopWidth: 6, borderTopColor: ink.felt },
  seat: { flex: 1, height: 78, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, borderColor: ink.rim },
  results: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  title: { width: 1250, transform: [{ rotate: '-3deg' }], textShadowColor: ink.deep,
    textShadowRadius: 2, textShadowOffset: { width: 4, height: 7 }, marginBottom: 18 },
  card: { paddingHorizontal: 36, paddingTop: 12, paddingBottom: 23, borderRadius: 24,
    borderBottomWidth: 7, borderBottomColor: ink.honey, backgroundColor: ink.cream },
  row: { flexDirection: 'row', width: 1016, height: 94, alignItems: 'center' },
  name: { flex: 1, marginRight: 13 },
  cell: { width: 236 },
  total: { width: 213 },
});
