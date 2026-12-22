import { AvatarPortrait, GameText } from '@huddle/ui/game-kit';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { Entrance, useEntrance } from './motion';
import { fonts, Icon, ink, TableText } from './table';
import { victoryHeadline, type FinalStanding } from './watching';

export function Finale({ rows }: { rows: FinalStanding[] }) {
  const split = rows.length > 5 ? Math.ceil(rows.length / 2) : rows.length;
  const columns = rows.length > 5 ? [rows.slice(0, split), rows.slice(split)] : [rows];
  const celebrate = rows.length > 1 && (rows[0]?.score ?? 0) > 0;
  return (
    <View style={styles.finale} testID="trivia-tv-finished">
      <Entrance style={styles.headline}>
        <Icon name="wing" size={92} color={ink.gold} mirror />
        <GameText style={styles.title} maxFontSizeMultiplier={1} numberOfLines={1} adjustsFontSizeToFit>
          {victoryHeadline(rows)}
        </GameText>
        <Icon name="wing" size={92} color={ink.gold} />
      </Entrance>
      <View style={styles.board}>
        {columns.map((column, i) => (
          <View key={i} style={{ width: columns.length > 1 ? 770 : 1050 }}>
            {column.map(({ playerId, rank, nickname, score, avatar }, j) => {
              const winner = rank === 1 && celebrate;
              const color = winner ? ink.gold : ink.cream;
              return (
                <Entrance key={playerId} lift={24} delay={110 + (i * split + j) * 36}>
                  <View style={[styles.row, j > 0 && styles.divider, { height: split === 5 ? 135 : 156 }]}
                    accessible accessibilityLabel={'Rank ' + rank + ', ' + nickname + ', ' + score + ' points'}>
                    <View style={styles.rank}>
                      {winner ? <Icon name="crown" size={61} color={ink.gold} /> :
                        <TableText size={53} weight="bold" color={ink.pale}>{rank}</TableText>}
                    </View>
                    {avatar && <AvatarPortrait avatarId={avatar} size={101} outlineColor={ink.cream} />}
                    <GameText numberOfLines={2} adjustsFontSizeToFit maxFontSizeMultiplier={1.08}
                      style={[styles.name, { color }, nickname.length > 11 && styles.longName]}>{nickname}</GameText>
                    <GameText style={[styles.total, { color }]} maxFontSizeMultiplier={1.06}>{score}</GameText>
                  </View>
                </Entrance>
              );
            })}
          </View>
        ))}
      </View>
      {celebrate && <Confetti />}
    </View>
  );
}

const colors = [ink.red, ink.gold, ink.mint, ink.cream];

function Confetti() {
  const progress = useEntrance(3300, 0, Easing.linear);
  return (
    <View style={StyleSheet.absoluteFill} accessible={false}>
      {Array.from({ length: 42 }, (_, i) => {
        const start = (i * 47 % 36) / 100;
        const inputRange = [start, start + 0.6];
        const translateY = progress.interpolate({ inputRange, outputRange: [-50, 1160], extrapolate: 'clamp' });
        const translateX = progress.interpolate({ inputRange, outputRange: [0, 62] });
        const rotate = progress.interpolate({ inputRange, outputRange: ['0deg', '525deg'] });
        return <Animated.View key={i} style={[styles.fleck, { left: i * 61 % 101 * 19, backgroundColor: colors[i % 4],
          transform: [{ translateY }, { translateX }, { rotate }] }]} />;
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  finale: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: 65, paddingBottom: 92 },
  headline: { flexDirection: 'row', alignItems: 'center', gap: 22, maxWidth: 1490 },
  title: { fontSize: 143, color: ink.gold, fontFamily: fonts.show, flexShrink: 1, paddingHorizontal: 12, letterSpacing: -2 },
  board: { flexDirection: 'row', justifyContent: 'center', gap: 108 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 25 },
  divider: { borderTopWidth: 2, borderColor: 'rgba(255,244,212,0.22)' },
  rank: { width: 70, alignItems: 'center' },
  name: { fontFamily: fonts.bold, fontSize: 56, flex: 1, includeFontPadding: false, letterSpacing: -1 },
  longName: { fontSize: 46, lineHeight: 52 },
  total: { fontFamily: fonts.black, fontSize: 64, fontVariant: ['tabular-nums'], letterSpacing: -1 },
  fleck: { width: 12, height: 24, position: 'absolute' },
});
