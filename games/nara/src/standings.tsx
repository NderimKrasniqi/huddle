import type { TvGameScreenProps } from '@huddle/domain';
import { AvatarPortrait, nicknameLines } from '@huddle/ui/game-kit';
import { StyleSheet, View } from 'react-native';

import { points, ranking, type State } from './state';
import { Arrive, ink, Label, SymbolArt } from './theme';

type Props = TvGameScreenProps<State>;

export function closest({ state, players }: Props) {
  const best = state.seats.filter(seat => seat.best);
  if (!best.length) return 'Ingen hann svara';
  const exact = best[0]!.delta === -10;
  if (state.round === 0 && state.points === 'round') {
    return (exact ? 'Mitt i prick! −10 p' : best[0]!.delta + ' från rätt svar') + ' · Lägst poäng vinner';
  }
  if (state.seats.length === 1) return exact ? 'Mitt i prick!' : best[0]!.delta + ' från rätt svar!';
  const names = best.map(seat => players.find(p => p.playerId === seat.playerId)?.nickname ?? 'Spelare').join(' och ');
  const subject = best.length > 2 || names.length > 30 ? best.length + ' spelare' : names;
  return subject + (exact ? ' prickade rätt!' : best.length === 1 ? ' kom närmast!' : ' var närmast!');
}

export function Board({ state, players }: Props) {
  const list = ranking(state.seats);
  const winners = list.filter(player => player.rank === 1);
  const done = state.phase === 'finished';
  const leader = players.find(p => p.playerId === winners[0]!.playerId)?.nickname ?? 'Spelare';
  const title = list.length === 1 ? 'Ditt resultat' : winners.length > 1 ? done ? 'Delad seger!' : 'Delad ledning!'
    : leader + (done ? ' vinner!' : ' leder!');
  const split = list.length <= 5 ? list.length : Math.ceil(list.length / 2);
  return (
    <Arrive style={styles.board}>
      <View style={styles.title}>
        <SymbolArt name="crown" size={106} />
        <Label display size={Math.min(104, 2390 / title.length)} style={styles.name} testID="nara-board">{title}</Label>
      </View>
      <View style={styles.columns}>
        {[list.slice(0, split), list.slice(split)].filter(group => group.length > 0).map((group, i) => (
          <View key={i} style={[styles.column, { width: list.length <= 5 ? 900 : 755 }]}>
            {group.map(({ playerId, score, rank }) => {
              const player = players.find(p => p.playerId === playerId);
              const color = rank === 1 ? ink.navy : ink.cream;
              const lines = nicknameLines(player?.nickname ?? 'Spelare', list.length > 5 ? 12 : 16);
              const longest = Math.max(...lines.map(line => Array.from(line).length));
              const size = Math.min(lines.length > 1 ? 39 : 47, (list.length > 5 ? 530 : 757) / longest);
              return (
                <View key={playerId} style={[styles.row, rank === 1 && styles.first]}>
                  <Label size={47} color={color} style={styles.rank}>{rank}</Label>
                  <AvatarPortrait avatarId={player?.avatar ?? 'puppy'} size={88} displayName={player?.nickname} />
                  <Label size={size} color={color} align="left" style={styles.person} numberOfLines={2}
                    minimumFontScale={0.45}>{lines.join('\n')}</Label>
                  <Label size={48} color={color} align="right">{points(score)} p</Label>
                </View>
              );
            })}
          </View>
        ))}
      </View>
      <View style={styles.caption}><Label size={39}>Lägst poäng vinner</Label></View>
    </Arrive>
  );
}

const styles = StyleSheet.create({
  board: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: 28 },
  title: { flexDirection: 'row', gap: 22, maxWidth: 1640, alignItems: 'center', height: 128 },
  name: { flexShrink: 1 },
  columns: { flexDirection: 'row', gap: 36 },
  column: { gap: 7 },
  row: { flexDirection: 'row', height: 118, alignItems: 'center', gap: 20, paddingHorizontal: 26,
    backgroundColor: ink.navy, borderRadius: 20 },
  rank: { width: 65 },
  first: { backgroundColor: ink.gold },
  person: { flex: 1 },
  caption: { backgroundColor: ink.cream, paddingVertical: 10, paddingHorizontal: 28, borderRadius: 36 },
});
