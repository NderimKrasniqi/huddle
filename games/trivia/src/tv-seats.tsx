import { AvatarPortrait, GameText, nicknameLines } from '@huddle/ui/game-kit';
import { Animated, StyleSheet, View } from 'react-native';
import { Entrance, useEntrance } from './motion';
import { fonts, ink, TableText } from './table';
import type { ScoreRow } from './watching';

export function SeatRow({ rows }: { rows: ScoreRow[] }) {
  const crowded = rows.length > 8;
  const width = Math.min(277, 1740 / rows.length);
  return (
    <View style={styles.cast}>
      {rows.map((row, index) => (
        <Entrance key={row.playerId} delay={445 + 36 * index} lift={34} style={{ width, alignItems: 'center' }}>
          <Mug row={row} index={index} size={crowded ? 126 : 143} />
          <View style={styles.label}>
            <GameText align="center" numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.48}
              maxFontSizeMultiplier={1.08} style={[styles.name, { fontSize: crowded ? 38 : 43 }]}>
              {nicknameLines(row.nickname, crowded ? 7 : 9).join('\n')}
            </GameText>
          </View>
          <View style={{ height: 58 }}>
            {row.gain > 0 && <Entrance delay={720 + index * 54} lift={18}>
              <TableText weight="black" size={46} color={ink.gold}>{'+' + row.gain}</TableText>
            </Entrance>}
          </View>
        </Entrance>
      ))}
    </View>
  );
}

function Mug({ row, index, size }: { row: ScoreRow; index: number; size: number }) {
  const hop = useEntrance(345, 760 + index * 54);
  const inputRange = [0, 0.65, 1];
  const translateY = hop.interpolate({ inputRange, outputRange: [0, -18, 0] });
  const rotate = hop.interpolate({ inputRange, outputRange: ['0deg', '-5deg', '0deg'] });
  return (
    <Animated.View style={row.gain > 0 ? { transform: [{ translateY }, { rotate }] } : { opacity: 0.8 }}>
      {row.avatar && <AvatarPortrait avatarId={row.avatar} outlineColor={ink.cream} size={size} displayName={row.nickname} />}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cast: { position: 'absolute', bottom: 84, width: '100%', flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end' },
  label: { height: 66, justifyContent: 'center', width: '95%' },
  name: { fontFamily: fonts.bold, color: ink.cream, includeFontPadding: false, letterSpacing: -0.8, maxHeight: 66 },
});
