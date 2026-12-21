import type { TvGameScreenProps } from '@huddle/domain';
import { nicknameLines, useCountdownSeconds, useStageScale } from '@huddle/ui/game-kit';
import { Image, StyleSheet, View } from 'react-native';

import { Boat, laneColor } from './boat';
import { hasResults, type Seat, type State } from './state';
import { Enter, ink, Label, Layer, Motion, timeLabel, Wave } from './theme';
import { Podium } from './tv-standings';

type Props = TvGameScreenProps<State>;

function Header({ state, seconds }: { state: State; seconds: number }) {
  const spotlight = state.spotlight?.word;
  const tile = Math.min(72, 620 / (spotlight?.length ?? 1));
  const stripe = require('../assets/stripe.png');
  return (
    <View style={styles.header}>
      <Layer source={require('../assets/header.png')} />
      <Image source={require('../assets/wordmark.png')} accessibilityLabel="Ordjakten" style={styles.logo} fadeDuration={0} />
      <View style={styles.center}>
        <Image source={stripe} style={styles.stripe} />
        {spotlight ? <View style={styles.tiles}>
          {[...spotlight].map((letter, i) => <Enter key={i} delay={50 * i} style={[styles.tile, { width: tile - 5 }]}>
            <Label color={ink.navy} size={tile * 0.83}>{letter}</Label>
          </Enter>)}
        </View> : <Label size={98} color={seconds <= 5 && seconds > 0 ? ink.red : ink.pale}>{timeLabel(seconds)}</Label>}
        <Image source={stripe} style={[styles.stripe, { transform: [{ scaleX: -1 }] }]} />
      </View>
      <View style={styles.round}>
        <Image source={require('../assets/flag.png')} style={{ width: 61, height: 61 }} />
        <Label size={50}>Runda</Label><Label size={50} color={ink.sun}>{state.round + 1}/{state.rounds}</Label>
      </View>
    </View>
  );
}

function position(state: State, seat: Seat, seconds: number) {
  if (state.phase === 'ready') return 374;
  if (state.phase === 'race') {
    const low = Math.min(...state.seats.map(s => s.base));
    const distance = Math.max(...state.seats.map(s => s.base)) - low + state.seconds * 0.45;
    const ratio = (seat.score - low) / distance;
    return 374 + 74 * (1 - seconds / state.seconds) + (ratio < 1 ? 264 * ratio : 264 + 48 * (1 - Math.exp(3 * (1 - ratio))));
  }
  const scores = state.seats.map(s => s.score);
  const high = Math.max(...scores);
  return (state.phase === 'finish' ? 816 : 757) - 226 * (high - seat.score) / Math.max(22, high - Math.min(...scores));
}

function Stand({ name, index, seat, leader }: { name: string; index: number; seat: Seat; leader: boolean }) {
  const color = laneColor(index);
  const lines = nicknameLines(name, 10);
  if (lines.length === 1 && name.length > 13) {
    const half = Math.ceil(name.length / 2);
    lines.splice(0, 1, name.slice(0, half), name.slice(half));
  }
  return (
    <View style={[styles.stand, leader && { backgroundColor: ink.blue }]}>
      <View style={[styles.livery, { backgroundColor: color }]} />
      <View style={styles.name}>
        {lines.map((line, i) => <Label key={i} size={lines.length === 1 ? 40 : 25}
          style={{ width: '100%', lineHeight: lines.length === 1 ? 51 : 28 }}>{line}</Label>)}
      </View>
      <Label size={58} color={color} style={{ maxWidth: '98%' }}>{seat.score}</Label>
    </View>
  );
}

function Course({ state, players, clockRemainingMs }: Props) {
  const { phase, seats, match, round } = state;
  const ready = phase === 'ready';
  const remaining = useCountdownSeconds(ready || phase === 'race' ? clockRemainingMs : undefined,
    ready ? 3 : phase === 'race' ? state.seconds : 0, [match, round, phase].join(':'));
  const seconds = ready ? state.seconds : remaining;
  const high = Math.max(...seats.map(s => s.score));
  const lanes = seats.map(s => players.find(p => p.playerId === s.playerId));
  const width = Math.min(1814, seats.length * 425 + 190);
  const best = players.find(p => p.playerId === state.spotlight?.playerId);
  const ribbon = phase === 'tally' ? 'Unika ord ger dubbla poäng!' :
    phase === 'bonus' ? best ? 'Bara ' + best.nickname + ' hittade det!' : 'Inga unika ord den här rundan' :
    phase === 'finish' ? round === state.rounds - 1 ? 'I mål!' : 'Rundan är klar!' : undefined;
  return (
    <>
      {[false, true].map(right => <View key={String(right)} style={[styles.edge, right && styles.right]}>
        <Layer source={require('../assets/curb.png')} />
      </View>)}
      <View style={styles.checker}><Layer source={require('../assets/finish.png')} /></View>
      <View style={[styles.track, { width }]}>
        {seats.map((seat, i) => {
          const leader = !ready && high > 0 && seat.score === high;
          return (
            <View style={styles.lane} key={seat.playerId}>
              {i ? <View style={styles.rope}><Layer source={require('../assets/rope.png')} /></View> : null}
              <Boat score={seat.score} player={lanes[i]} index={i} leader={leader} boost={phase === 'bonus'}
                position={position(state, seat, seconds)} />
            </View>
          );
        })}
      </View>
      <View style={styles.footer}>
        <View style={[styles.stands, { width }]}>
          {seats.map((s, i) => <Stand key={s.playerId} index={i} seat={s} name={lanes[i]?.nickname ?? '–'}
            leader={s.score === high && high > 0 && !ready} />)}
        </View>
      </View>
      <Header state={state} seconds={seconds} />
      {ribbon ? <Enter style={styles.ribbon}>
        <Label color={ink.navy} size={45}>{ribbon}</Label>
      </Enter> : null}
      {ready || (phase === 'race' && remaining === state.seconds) ? (
        <View style={styles.countdown}>
          <Enter key={remaining}>
            <Label size={ready ? 280 : 182} color={ink.sun} style={styles.go}>{ready ? Math.max(1, remaining) : 'KÖR!'}</Label>
          </Enter>
        </View>
      ) : null}
    </>
  );
}

function Stage(props: Props) {
  const { state, players } = props;
  const scale = useStageScale();
  const result = hasResults(state);
  return (
    <View style={styles.viewport} testID="ordjakten-tv">
      <View style={[styles.stage, { transform: [{ scale }] }]} testID={'ordjakten-tv-' + state.phase}>
        <Layer source={require('../assets/sea.jpg')} />
        {result ? <Podium state={state} players={players} /> :
          <Course {...props} key={state.match + ':' + state.round} />}
        {result || state.phase === 'finish' || state.phase === 'ready' ?
          <Wave key={state.phase} height={1080} closing={state.phase === 'finish'} /> : null}
      </View>
    </View>
  );
}

export function TvScreen(props: Props) {
  return <Motion><Stage {...props} /></Motion>;
}

const styles = StyleSheet.create({
  viewport: { flex: 1, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: ink.navy },
  stage: { flexShrink: 0, width: 1920, height: 1080, overflow: 'hidden', alignItems: 'center' },
  header: { position: 'absolute', top: 0, width: '100%', height: 156, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', paddingHorizontal: 62, borderBottomWidth: 7, borderColor: ink.dark },
  logo: { width: 444, height: 86, transform: [{ rotate: '-3deg' }] },
  center: { position: 'absolute', left: 522, width: 876, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 35 },
  stripe: { width: 75, height: 40 },
  tiles: { flexDirection: 'row', gap: 5 },
  tile: { backgroundColor: ink.pale, borderRadius: 10, borderBottomWidth: 5, borderColor: ink.bevel, height: 85, justifyContent: 'center' },
  round: { flexDirection: 'row', gap: 16, alignItems: 'center' },
  edge: { position: 'absolute', top: 156, left: 0, height: 751, width: 53 },
  right: { left: 1867, transform: [{ scaleX: -1 }] },
  checker: { position: 'absolute', top: 861, height: 49, width: 1920 },
  track: { height: 910, flexDirection: 'row' },
  lane: { flex: 1, alignItems: 'center' },
  rope: { position: 'absolute', left: -10, width: 20, top: 156, height: 706 },
  footer: { width: 1920, height: 170, backgroundColor: ink.hud, borderTopWidth: 5, borderColor: ink.dark, alignItems: 'center' },
  stands: { flex: 1, flexDirection: 'row' },
  stand: { flex: 1, alignItems: 'center', paddingTop: 16, borderEndWidth: 2, borderColor: ink.edge },
  name: { width: '95%', height: 57, justifyContent: 'center' },
  livery: { position: 'absolute', top: 0, width: '72%', height: 8, maxWidth: 190, borderBottomLeftRadius: 8, borderBottomRightRadius: 8 },
  ribbon: { position: 'absolute', top: 155, backgroundColor: ink.sun, paddingHorizontal: 42, paddingVertical: 11,
    borderBottomWidth: 6, borderColor: ink.navy, borderBottomLeftRadius: 26, borderBottomRightRadius: 26, maxWidth: 1550 },
  countdown: { position: 'absolute', top: 156, bottom: 170, width: '100%', backgroundColor: 'rgba(2,19,56,0.19)',
    alignItems: 'center', justifyContent: 'center' },
  go: { transform: [{ rotate: '-5deg' }], textShadowColor: ink.dark, textShadowOffset: { width: 3, height: 10 }, textShadowRadius: 2 },
});
