import { AvatarPortrait, GameText } from '@huddle/ui/game-kit';
import { Animated, Easing, Image, StyleSheet, View } from 'react-native';
import { TRIVIA_ART } from './art';
import { Entrance, useEntrance } from './motion';
import { fonts, ink, TableText } from './table';
import type { ScoreRow } from './watching';

const lean = [-6, 3, -2, 4, 0, -3, 6, 2, -4, 1];

export function SeatRow({ rows }: { rows: ScoreRow[] }) {
  const count = rows.length;
  const wide = rows.some(({ nickname }) => nickname.length > (count > 8 ? 7 : count > 6 ? 9 : 12));
  const columns = wide && count > 5 ? Math.ceil(count / 2) : count;
  const width = wide ? Math.min(484, 1742 / columns - 14) : Math.min(count > 6 ? 191 : 236, 1710 / count - 20);
  return (
    <View style={[styles.seats, wide && styles.wideSeats]}>
      {rows.map((row, i) => (
        <View key={row.playerId} accessible accessibilityLabel={row.nickname + ', ' + row.score + ' points'}
          style={[styles.seat, { width }, wide && styles.wide, wide && row.gain > 0 && styles.win, row.away && styles.away]}>
          {!wide && row.gain > 0 && (
            <Entrance lift={34} style={styles.bonus}>
              <TableText size={45} color={ink.gold} weight="black">{'+' + row.gain}</TableText>
            </Entrance>
          )}
          <Character key={row.score} row={row} index={i} size={wide ? 94 : Math.min(162, width * 0.85)} wide={wide} />
          <View style={wide ? styles.wideBoard : styles.board}>
            <View style={wide ? styles.wideName : styles.plate}>
              {!wide && !row.gain && <Image source={TRIVIA_ART.brass} style={styles.brass}
                fadeDuration={0} resizeMode="stretch" accessible={false} />}
              <GameText numberOfLines={wide ? 2 : 1} adjustsFontSizeToFit maxFontSizeMultiplier={1.1} textBreakStrategy="balanced"
                style={[styles.name, wide && styles.longName]}>{row.nickname}</GameText>
            </View>
            <View style={[styles.points, !wide && row.gain > 0 && styles.gold, wide && styles.widePoints]}>
              {row.gain > 0 ? <ScoreRoll row={row} wide={wide} /> : <Total score={row.score} wide={wide} />}
              {wide && row.gain > 0 && (
                <Entrance lift={12}><TableText weight="bold" size={35} color={ink.mint}>{'+' + row.gain}</TableText></Entrance>
              )}
            </View>
          </View>
        </View>
      ))}
    </View>
  );
}

function Character({ row, index, size, wide }: { row: ScoreRow; index: number; size: number; wide: boolean }) {
  const pose = { transform: [{ rotate: (lean[index] ?? 0) + 'deg' }] };
  const face = row.avatar && <AvatarPortrait outlineColor={ink.cream} avatarId={row.avatar} displayName={row.nickname} size={size} style={pose} />;
  return (
    <View style={!wide && styles.character}>
      {row.gain ? <Jump delay={index * 24} height={wide ? 15 : 32}>{face}</Jump> : face}
    </View>
  );
}

function Jump({ delay, height, children }: { delay: number; height: number; children: React.ReactNode }) {
  const value = useEntrance(480, delay, Easing.linear);
  const inputRange = [0, 0.24, 0.45, 0.72, 1];
  return (
    <Animated.View style={{ transform: [
      { translateY: value.interpolate({ inputRange, outputRange: [0, -height * 0.72, -height, -height * 0.65, 0] }) },
      { rotate: value.interpolate({ inputRange, outputRange: ['0deg', '5deg', '8deg', '4deg', '0deg'] }) },
    ] }}>{children}</Animated.View>
  );
}

function Total({ score, wide, won }: { score: number; wide: boolean; won?: boolean }) {
  return (
    <GameText maxFontSizeMultiplier={1.05} numberOfLines={1} adjustsFontSizeToFit
      style={[styles.total, wide ? styles.smallTotal : won && styles.dark]}>
      {score}
    </GameText>
  );
}

function ScoreRoll({ row, wide }: { row: ScoreRow; wide: boolean }) {
  const value = useEntrance(310, 150);
  const height = wide ? 60 : 80;
  const translateY = value.interpolate({ inputRange: [0, 1], outputRange: [0, -height] });
  return (
    <View style={{ overflow: 'hidden', height }}>
      <Animated.View style={{ transform: [{ translateY }] }}>
        <View style={{ height, justifyContent: 'center' }}>
          <Total score={row.score - row.gain} wide={wide} won />
        </View>
        <View style={{ height, justifyContent: 'center' }}>
          <Total score={row.score} wide={wide} won />
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  seats: { position: 'absolute', width: 1760, alignSelf: 'center', bottom: 50,
    flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end', gap: 20 },
  wideSeats: { flexWrap: 'wrap', gap: 14, bottom: 46 },
  seat: { alignItems: 'center' },
  wide: { height: 166, paddingHorizontal: 6, borderRadius: 16, backgroundColor: ink.cabinet,
    borderWidth: 3, borderColor: ink.brass, flexDirection: 'row' },
  win: { backgroundColor: ink.winner, borderColor: ink.light },
  away: { opacity: 0.72 },
  character: { marginBottom: -21 },
  bonus: { position: 'absolute', bottom: '100%', marginBottom: 8 },
  board: { width: '100%', borderRadius: 15, backgroundColor: ink.cabinet, borderWidth: 4, borderColor: ink.brass },
  wideBoard: { flex: 1, gap: 3, paddingHorizontal: 4 },
  plate: { height: 70, marginHorizontal: -8, marginTop: -4, overflow: 'hidden', paddingHorizontal: 7,
    borderTopLeftRadius: 14, borderTopRightRadius: 14, backgroundColor: ink.light, justifyContent: 'center' },
  brass: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  wideName: { height: 85, justifyContent: 'center' },
  name: { fontFamily: fonts.bold, fontSize: 45, letterSpacing: -1, textAlign: 'center', color: ink.deep, includeFontPadding: false },
  longName: { fontSize: 33, color: ink.cream },
  points: { height: 80, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    borderBottomLeftRadius: 11, borderBottomRightRadius: 11, paddingHorizontal: 4 },
  widePoints: { height: 60, gap: 9 },
  gold: { backgroundColor: ink.light },
  total: { fontFamily: fonts.bold, fontSize: 58, color: ink.cream, textAlign: 'center', letterSpacing: -1,
    includeFontPadding: false, fontVariant: ['tabular-nums'] },
  smallTotal: { color: ink.gold, fontSize: 45 },
  dark: { color: ink.deep },
});
