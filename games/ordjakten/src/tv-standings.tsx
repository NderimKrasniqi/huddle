import type { GamePlayer } from '@huddle/domain';
import { AvatarPortrait } from '@huddle/ui/game-kit';
import { Image, StyleSheet, View } from 'react-native';

import { place, type State } from './state';
import { Enter, ink, Label } from './theme';

export function Podium({ state, players }: { state: State; players: readonly GamePlayer[] }) {
  const sorted = state.seats.map(s => ({
    ...s, player: players.find(p => p.playerId === s.playerId), rank: place(state.seats, s),
  })).sort((a, b) => b.score - a.score);
  const title = state.phase === 'podium' ? 'Efter runda ' + (state.round + 1)
    : sorted[1]?.rank === 1 ? 'Delad seger!' : (sorted[0]?.player?.nickname ?? 'Spelaren') + ' vinner!';
  const rows = sorted.length > 5 ? Math.ceil(sorted.length / 2) : sorted.length;
  const columns = sorted.length > 5 ? [sorted.slice(0, rows), sorted.slice(rows)] : [sorted];
  return <View style={styles.all}>
    <Enter style={styles.title}>
      <Image source={require('../assets/crown.png')} style={styles.crown} fadeDuration={0} />
      <Label size={100} style={styles.winner}>{title}</Label>
    </Enter>
    <View style={styles.table}>
      {columns.map((column, i) => <View key={i} style={[styles.column, { width: columns.length === 2 ? 835 : 1040 }]}>
        {column.map(({ playerId, rank, score, player }, j) => {
          const first = rank === 1;
          const color = first ? ink.navy : ink.white;
          return <Enter key={playerId} delay={(i * rows + j) * 37} style={[styles.row, first && styles.first]}>
            <Label size={48} color={color} style={styles.rank}>{rank}</Label>
            {player && <AvatarPortrait avatarId={player.avatar} size={104} displayName={player.nickname} />}
            <Label size={48} color={color} style={styles.name} align="left">{player?.nickname ?? '–'}</Label>
            <Label size={50} color={first ? ink.navy : ink.sun}>{score} p</Label>
          </Enter>;
        })}
      </View>)}
    </View>
    <Label size={41}>Högst poäng vinner</Label>
  </View>;
}

const styles = StyleSheet.create({
  all: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 37 },
  title: { flexDirection: 'row', alignItems: 'center', gap: 36 },
  winner: { maxWidth: 1540 },
  crown: { width: 108, height: 77 },
  table: { flexDirection: 'row', gap: 36 },
  column: { gap: 12 },
  row: { height: 118, borderRadius: 20, backgroundColor: ink.blue, flexDirection: 'row', alignItems: 'center', gap: 24,
    paddingRight: 30, paddingLeft: 21 },
  first: { backgroundColor: ink.sun },
  rank: { width: 72 },
  name: { flex: 1 },
});
