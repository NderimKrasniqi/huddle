import type { GamePlayer } from '@huddle/domain';
import { AvatarPortrait } from '@huddle/ui/game-kit';
import { Animated, StyleSheet, View } from 'react-native';

import { Arrive, useSeatMotion } from './motion';
import { ranking, type Option, type Seat, type State } from './state';
import { ink, Label, Prop, tones } from './theme';

type Props = {
  state: State;
  players: readonly GamePlayer[];
};

export function Sofa({ state, players, shown, options }: Props & { shown: Seat[]; options: Option[] }) {
  const count = state.seats.length;
  const gap = Math.min(14.25, (count === 10 ? 76 : 74) / count) * 19.2;
  const size = count >= 9 ? 144 : count === 8 ? 172 : 183;
  const result = state.phase === 'result';
  const grouped = result
    ? [...state.seats].sort((a, b) => (a.choice ?? 4) - (b.choice ?? 4))
    : state.seats;
  return state.seats.map((seat, index) => {
    const pos = grouped.indexOf(seat);
    const player = players.find(p => p.playerId === seat.playerId);
    if (!player) return null;
    const guess = state.phase === 'guesses';
    const revealed = result || shown.includes(seat);
    const choice = revealed ? seat.choice : undefined;
    const bubble = guess ? seat.guess ?? '–' : revealed ? '–' : state.phase === 'reveal' ? '?' : undefined;
    return (
      <Guest key={seat.playerId + (result ? '-grouped' : '')} player={player} seat={seat}
        size={size} gap={gap} center={960 + (pos - (count - 1) / 2) * gap}
        result={result} distance={(pos - index) * gap}
        bubble={bubble} choice={choice} option={choice === undefined ? undefined : options[choice]} />
    );
  });
}

function wrapNickname(name: string): string {
  const middle = name.length / 2;
  let split = -1;
  for (let i = 1; i < name.length - 1; i++) {
    if (name[i] === ' ' && Math.abs(i - middle) < Math.abs(split - middle)) split = i;
  }
  return split < 0 ? name : name.slice(0, split).trimEnd() + '\n' + name.slice(split + 1).trimStart();
}

function Guest({ seat, player, size, gap, center, result, distance, bubble, choice, option }: {
  seat: Seat; player: GamePlayer; size: number; gap: number; center: number; result: boolean; distance: number;
  bubble?: string | number; choice?: number; option?: Option;
}) {
  const motion = useSeatMotion(distance, size, result);
  const tone = choice === undefined ? undefined : tones[choice];
  const face = tone?.face ?? ink.cream;
  const width = Math.min(gap - 9, 133);
  const wrapName = player.nickname.length > (gap < 170 ? 6 : gap < 220 ? 9 : 12);
  return (
    <Animated.View style={[styles.seat, { width: gap, left: center - gap / 2 }, motion.move]}>
      {bubble !== undefined ? (
        <Animated.View style={[styles.bubble, motion.label]}>
          <Arrive key={choice ?? bubble} pop style={[styles.balloon, { width, backgroundColor: face, borderBottomColor: tone?.edge ?? ink.honey }]}>
            <View style={[styles.tip, { backgroundColor: face }]} />
            {option ? <Prop name={option[0]} size={104} /> : <Label face="title" size={80}>{bubble}</Label>}
          </Arrive>
        </Animated.View>
      ) : null}
      <View style={[styles.shadow, { width: size * 0.78 }]} />
      <Animated.View style={[styles.portrait, { width: size, height: size }, motion.jump]}>
        <AvatarPortrait avatarId={player.avatar} size={size} displayName={player.nickname} disabled={player.away} />
        {seat.ready ? <Arrive pop style={styles.ready}><Prop name="check" size={36} /></Arrive> : null}
        {result && seat.gain === 2 ? (
          <Arrive delay={430} pop style={styles.star}><Prop name="star" size={64} /></Arrive>
        ) : null}
      </Animated.View>
      <Animated.View style={[styles.name, motion.label, { maxWidth: gap - 7, paddingHorizontal: gap < 170 ? 7 : 12 }]}>
        <Label color={ink.chalk} size={wrapName ? 34 : gap < 170 ? 44 : 49} numberOfLines={wrapName ? 2 : 1}
          minimumFontScale={0.5} maxFontSizeMultiplier={1.1}>
          {wrapName ? wrapNickname(player.nickname) : player.nickname}
        </Label>
      </Animated.View>
    </Animated.View>
  );
}

export function Board({ state, players }: Props) {
  const final = state.phase === 'finished';
  const rows = ranking(state.seats);
  const split = Math.ceil(rows.length / 2);
  const name = players.find(player => player.playerId === rows[0]?.playerId)?.nickname ?? 'Spelaren';
  const title = rows[1]?.rank === 1 ? (final ? 'Delad seger!' : 'Delad ledning!') : name + (final ? ' vinner!' : ' leder!');
  return (
    <View style={styles.board} testID="soffpanelen-board">
      <Arrive pop style={styles.heading}>
        {final ? <Prop name="crown" size={108} /> : null}
        <Label face="title" size={102} style={styles.shrink}>{title}</Label>
      </Arrive>
      <View style={styles.columns}>
        {[rows.slice(0, split), rows.slice(split)].map((column, i) => (
          <View key={i} style={styles.sheet}>
            {column.map(({ playerId, rank, score, gain }, j) => {
              const player = players.find(p => p.playerId === playerId);
              return (
                <Arrive key={playerId} delay={j * 40} style={[styles.row, rank === 1 && styles.first]}>
                  <Label size={47} style={styles.rank}>{rank}</Label>
                  {player ? <AvatarPortrait avatarId={player.avatar} size={64} /> : null}
                  <Label size={47} align="left" style={styles.nickname}>{player?.nickname ?? 'Lämnat'}</Label>
                  {!final ? <Label color={ink.cocoa} size={40}>+{gain}</Label> : null}
                  <View style={styles.points}><Label size={47} color={ink.chalk}>{score} p</Label></View>
                </Arrive>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  seat: { position: 'absolute', top: 0, bottom: 0, alignItems: 'center' },
  bubble: { position: 'absolute', bottom: 372 },
  balloon: { height: 119, borderRadius: 45, borderBottomWidth: 5, justifyContent: 'center', alignItems: 'center' },
  tip: { position: 'absolute', width: 27, height: 27, bottom: -11, transform: [{ rotate: '45deg' }] },
  portrait: { position: 'absolute', bottom: 191, alignItems: 'center', justifyContent: 'center' },
  shadow: { position: 'absolute', height: 24, bottom: 186, backgroundColor: 'rgba(77,8,42,0.28)', borderRadius: 60 },
  ready: { position: 'absolute', right: -3, top: 1, height: 52, width: 52, borderRadius: 26,
    borderWidth: 4, borderColor: ink.plum, backgroundColor: ink.mint, alignItems: 'center', justifyContent: 'center' },
  star: { position: 'absolute', right: -7, top: -8 },
  name: { position: 'absolute', top: 889, borderRadius: 19, backgroundColor: ink.name, height: 86, justifyContent: 'center' },
  board: { position: 'absolute', top: 151, left: 200, right: 200 },
  columns: { flexDirection: 'row', gap: 30, alignItems: 'flex-start' },
  sheet: { flex: 1, backgroundColor: ink.chalk, borderRadius: 30, overflow: 'hidden' },
  heading: { flexDirection: 'row', height: 132, justifyContent: 'center', alignItems: 'center', gap: 20 },
  shrink: { flexShrink: 1 },
  row: { flexDirection: 'row', height: 77, gap: 14, paddingLeft: 19, alignItems: 'center', borderTopWidth: 1, borderTopColor: 'rgba(87,35,62,0.12)' },
  first: { backgroundColor: ink.gold },
  nickname: { flex: 1 },
  rank: { width: 60, fontVariant: ['tabular-nums'] },
  points: { width: 157, height: '100%', backgroundColor: ink.score, justifyContent: 'center' },
});
