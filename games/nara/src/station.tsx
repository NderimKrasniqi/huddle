import type { GamePlayer } from '@huddle/domain';
import { AvatarPortrait, nicknameLines } from '@huddle/ui/game-kit';
import { Animated, StyleSheet, View } from 'react-native';

import type { Seat, State } from './state';
import { Arrive, ink, Label, SymbolArt, useReduced, useTravel } from './theme';

function NumberTile({ guess, delay }: { guess?: number; delay: number }) {
  const turn = useTravel(1, 290, delay, 0);
  const rotateX = turn.interpolate({ inputRange: [0, 1], outputRange: ['-80deg', '0deg'] });
  return <Animated.View style={[styles.tile, { backgroundColor: ink.cream, opacity: turn,
    transform: [{ perspective: 320 }, { rotateX }] }]}>
    <Label display size={guess === 100 ? 73 : 87}>{guess ?? '–'}</Label>
  </Animated.View>;
}

export function Station({ player, seat, phase, index, slots, showPoints }: {
  player?: GamePlayer; seat: Seat; phase: State['phase']; index: number; slots: number; showPoints: boolean;
}) {
  const width = Math.min(270, (1820 - 14 * (slots - 1)) / slots);
  const size = Math.min(width * 0.88, 164);
  const reveal = ['pins', 'sweep', 'sun', 'answer', 'next'].includes(phase);
  const scored = phase === 'answer' || phase === 'next';
  const lines = nicknameLines(player?.nickname ?? 'Spelare', slots > 7 ? 9 : 13);
  const lift = useTravel(seat.ready ? 1 : 0, seat.ready ? 420 : 0);
  const bounce = lift.interpolate({ inputRange: [0, 0.38, 0.75, 1], outputRange: [0, -22, 3, 0] });
  const won = useTravel(seat.best ? 1 : 0, 240);
  const scale = won.interpolate({ inputRange: [0, 1], outputRange: [1, 1.1] });
  const reduced = useReduced();
  const delay = phase === 'pins' && !reduced ? index * 63 : 0;
  const exact = seat.delta === -10;
  const color = exact ? ink.sealed : seat.best ? ink.gold : ink.navy;
  return (
    <View style={[styles.station, { width }]}>
      <Animated.View style={{ transform: [{ translateY: bounce }, { scale }] }}>
        {seat.best ? <View style={styles.crown}><SymbolArt name="crown" size={54} /></View> : null}
        <AvatarPortrait avatarId={player?.avatar ?? 'star'} displayName={player?.nickname} size={size} />
      </Animated.View>
      <View style={[styles.box, { backgroundColor: color }]}>
        <View style={[styles.tile, { position: 'relative', backgroundColor: seat.best ? color : reveal || seat.ready ? ink.sealed : ink.tile }]}>
          {reveal && phase !== 'pins' ? (
            <View style={[styles.tile, { backgroundColor: seat.best ? color : ink.cream }]}>
              <Label display size={seat.guess === 100 ? 73 : 87}>{seat.guess ?? '–'}</Label>
            </View>
          ) : <>
            {seat.ready || (reveal && seat.guess !== undefined) ? <SymbolArt name="check" size={68} /> :
              <View style={styles.dots}>{[1, 0.7, 0.42].map(opacity => <View key={opacity} style={[styles.dot, { opacity }]} />)}</View>}
            {reveal ? <NumberTile guess={seat.guess} delay={delay} /> : null}
          </>}
        </View>
        <View style={styles.name}>
          {lines.map((line, i) => <Label key={i} size={lines.length > 1 ? 27 : 39} minimumFontScale={0.38}
            color={seat.best ? ink.navy : ink.cream} maxFontSizeMultiplier={1.04}
            style={{ width: width - 18, maxHeight: lines.length > 1 ? 32 : 53 }}>{line}</Label>)}
        </View>
      </View>
      {scored && showPoints ? <Arrive pop style={[styles.award, { backgroundColor: exact ? ink.sealed : ink.cream }]}>
        <Label size={exact ? 44 : 36} style={{ maxWidth: width - 18 }}>
          {exact ? '−10 p' : seat.guess === undefined ? '+100 p' : seat.delta + ' steg'}
        </Label>
      </Arrive> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  station: { alignItems: 'center' },
  crown: { position: 'absolute', top: -50, alignSelf: 'center' },
  box: { width: '100%', padding: 7, borderRadius: 19, marginTop: -4, borderBottomWidth: 5, borderColor: ink.question },
  tile: { width: '100%', height: 106, borderRadius: 12, justifyContent: 'center', alignItems: 'center', position: 'absolute' },
  name: { alignItems: 'center', justifyContent: 'center', height: 65 },
  dots: { flexDirection: 'row', gap: 7 },
  dot: { width: 14, height: 14, borderRadius: 7, backgroundColor: ink.cream },
  award: { position: 'absolute', top: '100%', minWidth: '80%', maxWidth: '100%', height: 60, justifyContent: 'center',
    borderBottomLeftRadius: 15, borderBottomRightRadius: 15, paddingHorizontal: 8 },
});
