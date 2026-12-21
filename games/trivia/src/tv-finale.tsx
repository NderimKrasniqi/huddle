import { AvatarPortrait, GameText } from '@huddle/ui/game-kit';
import { Animated, StyleSheet, View } from 'react-native';
import { Entrance, useEntrance } from './motion';
import { fonts, Icon, ink } from './table';
import { victoryHeadline, type FinalStanding } from './watching';

export function Finale({ rows }: { rows: FinalStanding[] }) {
  const split = rows.length > 5 ? Math.ceil(rows.length / 2) : rows.length;
  const columns = rows.length > 5 ? [rows.slice(0, split), rows.slice(split)] : [rows];
  const celebrate = rows.length > 1 && (rows[0]?.score ?? 0) > 0;
  const title = victoryHeadline(rows);
  return (
    <View style={styles.finale} testID="trivia-tv-finished">
      {celebrate && <Confetti />}
      <Entrance>
        <View style={styles.headline}>
          {celebrate && <Icon name="crown" size={124} />}
          <GameText numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.05} align="center"
            style={[styles.title, title.length > 14 && styles.longTitle]}>{title}</GameText>
        </View>
      </Entrance>
      <View style={styles.columns}>
        {columns.map((column, i) => (
          <View key={i} style={[styles.board, columns.length === 1 && styles.single]}>
            <View style={styles.header}>
              <GameText maxFontSizeMultiplier={1.1} style={[styles.label, styles.rankColumn]}>RANK</GameText>
              <GameText maxFontSizeMultiplier={1.1} style={[styles.label, styles.playerColumn]}>PLAYER</GameText>
              <GameText maxFontSizeMultiplier={1.1} style={[styles.label, styles.scoreColumn]}>POINTS</GameText>
            </View>
            {column.map((row, j) => (
              <ScoreLine key={row.playerId} row={row} index={i * split + j} compact={split === 5} />
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

function ScoreLine({ row, index, compact }: { row: FinalStanding; index: number; compact: boolean }) {
  const { rank, nickname, avatar, score } = row;
  const first = rank === 1 && score > 0;
  return (
    <Entrance lift={28} delay={index * 48}>
      <View accessible accessibilityLabel={'Rank ' + rank + ', ' + nickname + ', ' + score + ' points'}
        style={[styles.row, compact && styles.compact, first && styles.winner]}>
        <View style={styles.rankColumn}>
          <View style={[styles.medal, first && styles.firstMedal]}>
            <GameText numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.05}
              style={[styles.rank, first && styles.firstRank]}>{rank}</GameText>
          </View>
        </View>
        {avatar && <AvatarPortrait outlineColor={ink.cream} avatarId={avatar} size={104} displayName={nickname} />}
        <GameText numberOfLines={2} adjustsFontSizeToFit maxFontSizeMultiplier={1.1} textBreakStrategy="balanced"
          style={[styles.name, nickname.length > 12 && styles.longName, first && styles.dark]}>
          {nickname}
        </GameText>
        <View style={[styles.scoreColumn, styles.points, first && styles.firstPoints]}>
          <GameText numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.1}
            style={[styles.total, first && styles.dark]}>{score}</GameText>
        </View>
      </View>
    </Entrance>
  );
}

const colors = [ink.rose, ink.gold, ink.aqua, ink.lilac];

function Confetti() {
  const progress = useEntrance(1050);
  return (
    <View style={StyleSheet.absoluteFill} accessible={false}>
      {Array.from({ length: 32 }, (_, i) => {
        const inputRange = [i % 5 * 0.05, 0.78 + i % 5 * 0.05];
        const inset = i < 12 ? 60 + i * 83 % 232 : 65 + i * 53 % 92;
        const left = i % 2 ? inset : 1905 - inset;
        const top = i < 12 ? 18 + i * 67 % 155 : 207 + (i - 12) * 42;
        const translateY = progress.interpolate({ inputRange, outputRange: [-300, 0], extrapolate: 'clamp' });
        const rotate = progress.interpolate({ inputRange, outputRange: ['-160deg', (i * 29 % 160) + 'deg'], extrapolate: 'clamp' });
        return <Animated.View key={i} style={[styles.fleck, { top, left, backgroundColor: colors[i % 4],
          transform: [{ translateY }, { rotate }] }]} />;
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  finale: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 23, paddingBottom: 18 },
  headline: { flexDirection: 'row', alignItems: 'center', gap: 20, maxWidth: 1400, transform: [{ rotate: '-2deg' }] },
  title: { fontSize: 130, color: ink.gold, fontFamily: fonts.show, flexShrink: 1, paddingHorizontal: 12, letterSpacing: -2,
    includeFontPadding: false, textShadowColor: ink.brass, textShadowOffset: { width: 0, height: 7 }, textShadowRadius: 1 },
  longTitle: { fontSize: 108 },
  columns: { flexDirection: 'row', gap: 46, alignItems: 'flex-start' },
  board: { width: 746, backgroundColor: ink.deep, borderWidth: 4, borderColor: ink.brass, borderRadius: 26, overflow: 'hidden' },
  single: { width: 930 },
  header: { flexDirection: 'row', alignItems: 'center', height: 70, backgroundColor: ink.cabinet },
  label: { fontFamily: fonts.black, fontSize: 28, letterSpacing: 2, color: ink.gold, textAlign: 'center' },
  rankColumn: { width: 128, alignItems: 'center' },
  playerColumn: { flex: 1, textAlign: 'left', paddingLeft: 35 },
  scoreColumn: { width: 184 },
  row: { height: 150, flexDirection: 'row', alignItems: 'center', borderTopWidth: 2, borderColor: 'rgba(255,244,212,0.2)' },
  compact: { height: 134 },
  winner: { backgroundColor: ink.gold },
  medal: { width: 82, height: 82, borderRadius: 41, backgroundColor: ink.gold, justifyContent: 'center' },
  firstMedal: { backgroundColor: ink.stage },
  rank: { fontFamily: fonts.black, fontSize: 53, color: ink.stage, textAlign: 'center', includeFontPadding: false },
  firstRank: { color: ink.gold },
  name: { fontSize: 51, color: ink.cream, fontFamily: fonts.bold, letterSpacing: -1, flex: 1, marginHorizontal: 12,
    includeFontPadding: false },
  longName: { fontSize: 42 },
  points: { alignSelf: 'stretch', justifyContent: 'center', backgroundColor: ink.stage, paddingHorizontal: 16 },
  firstPoints: { backgroundColor: ink.light },
  total: { fontSize: 58, color: ink.cream, fontFamily: fonts.black, letterSpacing: -1, textAlign: 'right',
    fontVariant: ['tabular-nums'], includeFontPadding: false },
  dark: { color: ink.stage },
  fleck: { width: 15, height: 31, position: 'absolute' },
});
