import type { GamePlayer } from '@huddle/domain';
import { nicknameLines } from '@huddle/ui/game-kit';
import { memo } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { Balloon } from './balloon';
import { flight, signed, type Seat, type State } from './state';
import { Arrive, ink, Label, SymbolArt, useFlightLoop, useReduced, useTravel } from './theme';

type Props = {
  player?: GamePlayer; seat: Seat; index: number; count: number; phase: State['phase'];
  showPoints: boolean; nearest: number; farthest: number;
};

function Badge({ seat, size, reveal, delay }: { seat: Seat; size: number; reveal: boolean; delay: number }) {
  const opacity = useTravel(reveal ? 0 : 1, 80, delay);
  if (reveal) {
    return (
      <>
        {seat.guess !== undefined && delay > 0 ? (
          <Animated.View style={{ position: 'absolute', opacity }}>
            <SymbolArt name="check" size={size * 0.43} />
          </Animated.View>
        ) : null}
        <Arrive pop delay={delay} style={styles.center}>
          <Label display size={size * (seat.guess === 100 ? 0.289 : 0.385)}>{seat.guess ?? '–'}</Label>
        </Arrive>
      </>
    );
  }
  return seat.ready
    ? <Arrive pop><SymbolArt name="check" size={size * 0.43} /></Arrive>
    : <Label size={size * 0.18} color={ink.muted}>• • •</Label>;
}

function Trails({ winner, size }: { winner: boolean; size: number }) {
  const progress = useTravel(1, 840, 60, 0);
  const opacity = progress.interpolate({ inputRange: [0, 0.24, 1], outputRange: [0, 1, 0] });
  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [-size * 0.25, size * 0.17] });
  const line = { width: winner ? 6 : 4, borderRadius: 3, backgroundColor: winner ? ink.gold : ink.glow };
  return (
    <Animated.View style={[styles.trails, { opacity, transform: [{ translateY }] }]}>
      <View style={[line, { height: size * 0.51 }]} />
      <View style={[line, { height: size * 0.41 }]} />
    </Animated.View>
  );
}

function pilotName(name: string, tight: boolean) {
  const lines = nicknameLines(name, tight ? 7 : 10);
  const letters = Array.from(name);
  if (lines.length === 1 && letters.length > (tight ? 9 : 13)) {
    const mid = Math.ceil(letters.length / 2);
    return [letters.slice(0, mid).join(''), letters.slice(mid).join('')];
  }
  return lines;
}

export const Pilot = memo(function Pilot({ player, seat, index, count, phase, showPoints, nearest, farthest }: Props) {
  const flying = phase === 'answer';
  const display = phase === 'pins' || phase === 'sweep' || flying;
  const tight = count >= 8;
  const size = Math.min(204, 1670 / count);
  const spacing = Math.min(330, 1786 / count);
  const lines = pilotName(player?.nickname ?? 'Spelare', tight);
  const wideName = lines.length > 1;
  const distance = Math.max(seat.delta ?? 100, 0);
  const spread = farthest > nearest ? Math.sqrt((distance - nearest) / (farthest - nearest)) : 0;
  const floor = 1010 - size * 1.51 - 116;
  const answerY = seat.best ? 525 : 544 + spread * (floor - 544);
  const idleY = 576 + (index % 2 ? -13 : 18) + (seat.ready ? -10 : 25) + (204 - size) * 0.74;
  const y = flying ? answerY : display ? 658 + (204 - size) : idleY;
  const translateY = useTravel(y, flying ? flight.lift : display ? 640 : 580);
  const loop = useFlightLoop(4400 + (index % 3) * 230, !display);
  const win = useTravel(seat.best ? 1 : 0, seat.best ? 1060 : 0);
  const rock = win.interpolate({ inputRange: [0, 0.09, 0.37, 1], outputRange: ['0deg', '-3deg', '2deg', '0deg'] });
  const wave = loop.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, index % 2 ? 8 : -8, 0] });
  const tilt = loop.interpolate({ inputRange: [0, 0.5, 1], outputRange: ['0deg', index % 2 ? '1deg' : '-1deg', '0deg'] });
  const reduced = useReduced();
  const delay = phase === 'pins' && !reduced ? index * flight.stagger : 0;
  const maxWidth = spacing - 6;
  return (
    <Animated.View style={[styles.pilot, { width: spacing, left: 960 + (index - count / 2) * spacing, transform: [{ translateY }] }]}>
      <Animated.View style={{ transform: [{ translateY: wave }, { rotate: seat.best ? rock : tilt }] }}>
        {flying && !reduced ? <Trails winner={!!seat.best} size={size} /> : null}
        <Balloon index={index} size={size} player={player} winner={seat.best}>
          <Badge seat={seat} reveal={display} delay={delay} size={size} />
        </Balloon>
      </Animated.View>
      <View style={[styles.name, { maxWidth, backgroundColor: seat.best ? ink.gold : ink.navy },
        wideName && styles.wideName]}>
        {seat.best && !tight && !wideName ? <SymbolArt name="crown" size={36} /> : null}
        <View style={styles.lines}>
          {lines.map((line, i) => <Label key={i}
            size={Math.min(wideName ? 28 : tight ? 34 : 39, (maxWidth - 27) / (Array.from(line).length * 0.63))}
            minimumFontScale={0.38} maxFontSizeMultiplier={wideName ? 1.1 : 1.2}
            color={seat.best ? ink.navy : ink.cream} style={{ maxWidth: maxWidth - 26, maxHeight: wideName ? 34 : 51 }}>{line}</Label>)}
        </View>
      </View>
      {flying && showPoints && seat.delta !== undefined ? (
        <Arrive delay={480} style={[styles.score, { backgroundColor: seat.best ? ink.navy : ink.cream }]}>
          <Label size={tight ? 34 : 37} color={seat.best ? ink.cream : ink.navy}>{signed(seat.delta)} p</Label>
        </Arrive>
      ) : null}
    </Animated.View>
  );
}, (a, b) => a.phase === b.phase && a.index === b.index && a.count === b.count &&
  a.nearest === b.nearest && a.farthest === b.farthest && a.showPoints === b.showPoints &&
  a.seat.ready === b.seat.ready && a.seat.guess === b.seat.guess && a.seat.delta === b.seat.delta &&
  a.seat.best === b.seat.best && a.player?.nickname === b.player?.nickname && a.player?.avatar === b.player?.avatar);

const styles = StyleSheet.create({
  center: { width: '100%', alignItems: 'center', justifyContent: 'center' },
  trails: { position: 'absolute', top: '70%', left: '11%', right: '11%', flexDirection: 'row', justifyContent: 'space-between' },
  pilot: { position: 'absolute', top: 0, alignItems: 'center' },
  lines: { flexShrink: 1, alignItems: 'center', justifyContent: 'center' },
  name: { marginTop: 6, minHeight: 52, borderRadius: 29, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', paddingHorizontal: 13, gap: 7, zIndex: 1 },
  wideName: { minHeight: 74, paddingVertical: 5, borderRadius: 16 },
  score: { marginTop: -7, minWidth: 111, paddingHorizontal: 10, paddingTop: 8, paddingBottom: 3,
    borderBottomLeftRadius: 18, borderBottomRightRadius: 18 },
});
